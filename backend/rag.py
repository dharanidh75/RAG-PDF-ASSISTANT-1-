import os
import re
from typing import List, Dict, Any, Optional
from concurrent.futures import ThreadPoolExecutor

os.environ["LANGCHAIN_ANONYMIZED_TELEMETRY"] = "false"
os.environ["CHROMA_TELEMETRY"] = "false"

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import SentenceTransformerEmbeddings as HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_community.retrievers import BM25Retriever
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.documents import Document

DB_DIR = "./chroma_db"

# State variables
vectordb: Optional[Chroma] = None
bm25_retriever: Optional[BM25Retriever] = None
embeddings_model = None
active_document_name: Optional[str] = None
active_chunks_count: int = 0
active_pages_count: int = 0
contextual_enabled: bool = True

def get_embeddings():
    global embeddings_model
    if embeddings_model is None:
        embeddings_model = HuggingFaceEmbeddings(
            model_name="all-MiniLM-L6-v2"
        )
    return embeddings_model

def get_llm():
    return ChatGroq(
        model="llama-3.1-8b-instant",
        temperature=0.1
    )

# -------------------------------------------------------------
# 1. BETTER CHUNKING STRATEGY
# -------------------------------------------------------------
def load_and_chunk_pdf(path: str) -> List[Document]:
    """
    Structure-aware chunking:
    - Retains page boundaries and paragraph structure
    - Breaks on semantic markers (double newline, section headers, sentences)
    - Enriches chunk metadata with file name, page numbers, and chunk IDs
    """
    global active_pages_count
    loader = PyPDFLoader(path)
    pages = loader.load()
    active_pages_count = len(pages)
    filename = os.path.basename(path)

    # Clean text slightly (remove null bytes and excessive whitespace)
    for p in pages:
        p.page_content = re.sub(r'[\x00\r]', '', p.page_content)
        p.page_content = re.sub(r'[ \t]+', ' ', p.page_content)

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=750,
        chunk_overlap=150,
        separators=["\n\n\n", "\n\n", "\n", ". ", "? ", "! ", "; ", " ", ""]
    )

    raw_chunks = splitter.split_documents(pages)
    enriched_chunks: List[Document] = []

    for idx, chunk in enumerate(raw_chunks):
        page_num = chunk.metadata.get("page", 0)
        chunk.metadata["filename"] = filename
        chunk.metadata["chunk_index"] = idx
        chunk.metadata["chunk_id"] = f"{filename}_p{page_num}_c{idx}"
        chunk.metadata["original_content"] = chunk.page_content
        enriched_chunks.append(chunk)

    return enriched_chunks

# -------------------------------------------------------------
# 2. ANTHROPIC CONTEXTUAL RETRIEVAL
# -------------------------------------------------------------
def generate_chunk_situational_context(doc_summary: str, chunk_text: str, llm: ChatGroq) -> str:
    """
    Anthropic Contextual Retrieval:
    Uses an LLM prompt to prepend document-level situational context to each chunk,
    drastically reducing retrieval failure from isolated or ambiguous sentences.
    """
    prompt = f"""<document>
{doc_summary}
</document>

Here is the chunk we want to situate within the overall document:
<chunk>
{chunk_text}
</chunk>

Please provide a succinct 1-2 sentence context to situate this chunk within the overall document for improving search retrieval. Answer ONLY with the succinct context sentence, nothing else."""

    try:
        response = llm.invoke(prompt)
        return response.content.strip()
    except Exception:
        # Fallback gracefully if rate-limited or offline
        return ""

def apply_anthropic_contextual_retrieval(chunks: List[Document], pages_text: str) -> List[Document]:
    """
    Applies Anthropic-style contextual augmentation across all chunks concurrently.
    """
    llm = get_llm()
    # Build a concise document overview from the first few pages
    doc_overview = pages_text[:5000]

    def process_chunk(chunk: Document) -> Document:
        context = generate_chunk_situational_context(doc_overview, chunk.page_content, llm)
        if context:
            chunk.metadata["situational_context"] = context
            # Prepend context as pioneered by Anthropic
            chunk.page_content = f"[{context}]\n\n{chunk.page_content}"
        return chunk

    # Run in parallel to minimize ingestion latency
    with ThreadPoolExecutor(max_workers=4) as executor:
        contextualized_chunks = list(executor.map(process_chunk, chunks))

    return contextualized_chunks

# -------------------------------------------------------------
# 3. HYBRID SEARCH ENGINE (Dense Vector + BM25 Lexical)
# -------------------------------------------------------------
def build_hybrid_retriever(chunks: List[Document]):
    """
    Initializes both Chroma dense vector storage and BM25 sparse keyword retriever.
    """
    global vectordb, bm25_retriever
    embeddings = get_embeddings()

    # Initialize Chroma Vector Store
    if not os.path.exists(DB_DIR):
        vectordb = Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            persist_directory=DB_DIR
        )
    else:
        vectordb = Chroma(
            persist_directory=DB_DIR,
            embedding_function=embeddings
        )
        vectordb.add_documents(chunks)

    # Initialize BM25 Sparse Keyword Retriever
    bm25_retriever = BM25Retriever.from_documents(chunks)
    bm25_retriever.k = 6

def hybrid_retrieve(query: str, top_k: int = 4) -> List[Dict[str, Any]]:
    """
    Performs Reciprocal Rank Fusion (RRF) between:
    1. Chroma Dense Vector Search
    2. BM25 Lexical Keyword Search
    """
    global vectordb, bm25_retriever
    if vectordb is None:
        return []

    # 1. Retrieve Dense Candidates (score: distance)
    dense_results = vectordb.similarity_search_with_relevance_scores(query, k=6)
    
    # 2. Retrieve Sparse Candidates (BM25)
    sparse_results = []
    if bm25_retriever is not None:
        try:
            sparse_results = bm25_retriever.invoke(query)
        except Exception:
            sparse_results = []

    # 3. Reciprocal Rank Fusion (RRF) scoring: RRF(d) = sum(1 / (k + rank))
    RRF_K = 60
    doc_scores: Dict[str, float] = {}
    doc_map: Dict[str, Document] = {}
    doc_origins: Dict[str, List[str]] = {}

    for rank, (doc, score) in enumerate(dense_results):
        cid = doc.metadata.get("chunk_id", str(hash(doc.page_content)))
        doc_scores[cid] = doc_scores.get(cid, 0.0) + (1.0 / (RRF_K + rank + 1))
        doc_map[cid] = doc
        doc_origins.setdefault(cid, []).append("Dense (Vector)")

    for rank, doc in enumerate(sparse_results):
        cid = doc.metadata.get("chunk_id", str(hash(doc.page_content)))
        doc_scores[cid] = doc_scores.get(cid, 0.0) + (1.0 / (RRF_K + rank + 1))
        doc_map[cid] = doc
        doc_origins.setdefault(cid, []).append("BM25 (Keyword)")

    # Sort candidates by combined RRF score
    sorted_cids = sorted(doc_scores.keys(), key=lambda c: doc_scores[c], reverse=True)[:top_k]

    final_results = []
    for cid in sorted_cids:
        doc = doc_map[cid]
        final_results.append({
            "page": doc.metadata.get("page"),
            "filename": doc.metadata.get("filename", active_document_name),
            "chunk_id": cid,
            "context": doc.metadata.get("situational_context", ""),
            "content": doc.metadata.get("original_content", doc.page_content),
            "full_retrieval_text": doc.page_content,
            "rrf_score": round(doc_scores[cid], 4),
            "sources": doc_origins.get(cid, [])
        })

    return final_results

# -------------------------------------------------------------
# 4. INGESTION & QUESTION ANSWERING
# -------------------------------------------------------------
def ingest_pdf(pdf_path: str, enable_contextual: bool = True):
    """
    Main ingestion pipeline:
    1. Chunk PDF with semantic boundaries
    2. Optional: Generate Anthropic Situational Context for every chunk
    3. Index into Chroma DB + BM25 Sparse Index
    """
    global active_document_name, active_chunks_count, contextual_enabled
    active_document_name = os.path.basename(pdf_path)
    contextual_enabled = enable_contextual

    # Step 1: Chunking
    chunks = load_and_chunk_pdf(pdf_path)

    # Step 2: Contextual Retrieval
    if enable_contextual:
        try:
            full_text = " ".join([c.metadata.get("original_content", c.page_content) for c in chunks[:15]])
            chunks = apply_anthropic_contextual_retrieval(chunks, full_text)
        except Exception as e:
            print(f"Notice: Anthropic Contextual Retrieval fallback: {e}")

    # Step 3: Hybrid Indexing
    build_hybrid_retriever(chunks)
    active_chunks_count = len(chunks)

def answer_question(question: str) -> Dict[str, Any]:
    """
    Answers user question using retrieved hybrid chunks and returns grounded citations.
    """
    global vectordb
    if vectordb is None:
        # Check if we can recover from existing DB directory
        if os.path.exists(DB_DIR):
            init_rag_system()
        if vectordb is None:
            return {
                "answer": "Please upload a PDF document first.",
                "sources": []
            }

    # Step 1: Hybrid Retrieve
    retrieved_chunks = hybrid_retrieve(question, top_k=4)
    if not retrieved_chunks:
        return {
            "answer": "No relevant context found in the document to answer your question.",
            "sources": []
        }

    # Step 2: Assemble Context for LLM
    context_str = "\n\n---\n\n".join([
        f"[Source: {rc['filename']} | Page: {rc['page'] + 1 if rc['page'] is not None else 'N/A'}]\n"
        f"{rc['full_retrieval_text']}"
        for rc in retrieved_chunks
    ])

    prompt = ChatPromptTemplate.from_template("""
You are an expert AI document research assistant. Answer the question using ONLY the provided context.
If the context does not contain enough information, state clearly that the document does not contain this information.

Guidelines:
- Ground your answer strictly in the provided context.
- Be concise, direct, and well-structured (use bullet points when summarizing).
- Cite specific facts, numbers, and references from the context.

Context:
{context}

Question:
{question}

Answer:
""")

    llm = get_llm()
    chain = prompt | llm | StrOutputParser()

    answer_text = chain.invoke({
        "context": context_str,
        "question": question
    })

    return {
        "answer": answer_text,
        "sources": retrieved_chunks
    }

def init_rag_system():
    """
    Recovers Chroma vector DB on startup if it already exists.
    """
    global vectordb, active_document_name, active_chunks_count
    if os.path.exists(DB_DIR) and vectordb is None:
        try:
            embeddings = get_embeddings()
            vectordb = Chroma(
                persist_directory=DB_DIR,
                embedding_function=embeddings
            )
            count = vectordb._collection.count()
            if count > 0:
                active_chunks_count = count
                active_document_name = "Indexed Document"
        except Exception as e:
            print(f"Chroma startup recovery info: {e}")
