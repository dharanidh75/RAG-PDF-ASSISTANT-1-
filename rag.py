import os

os.environ["LANGCHAIN_ANONYMIZED_TELEMETRY"] = "false"
os.environ["CHROMA_TELEMETRY"] = "false"

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import SentenceTransformerEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_groq import ChatGroq
from langchain.prompts import ChatPromptTemplate
from langchain.schema.runnable import RunnablePassthrough
from langchain.schema.output_parser import StrOutputParser


PDF_PATH = "/home/jd/rag/dsa.pdf"
DB_DIR = "./chroma_db"


def load_and_chunk_pdf(path):
    loader = PyPDFLoader(path)
    docs = loader.load()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200
    )

    return splitter.split_documents(docs)


def get_vector_db(chunks):
    embeddings = SentenceTransformerEmbeddings(
        model_name="all-MiniLM-L6-v2"
    )


    if not os.path.exists(DB_DIR):
        return Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            persist_directory=DB_DIR
        )

    return Chroma(
        persist_directory=DB_DIR,
        embedding_function=embeddings
    )


def build_chain(vectordb):
    retriever = vectordb.as_retriever(search_kwargs={"k": 3})

    llm = ChatGroq(
        model="llama-3.1-8b-instant",
        temperature=0
    )

    prompt = ChatPromptTemplate.from_template("""
Use the context to answer the question.

Context:
{context}

Question:
{question}

Answer:
""")

    return (
        {
            "context": retriever,
            "question": RunnablePassthrough()
        }
        | prompt
        | llm
        | StrOutputParser()
    )


def main():
    print("Loading PDF...")
    chunks = load_and_chunk_pdf(PDF_PATH)

    print("Setting up vector DB...")
    vectordb = get_vector_db(chunks)

    print("Building RAG chain...")
    rag = build_chain(vectordb)

    print("\nReady. Ask something (type 'exit' to quit)\n")

    while True:
        q = input("You: ")
        if q.lower() == "exit":
            break

        ans = rag.invoke(q)
        print("\n", ans, "\n")


if __name__ == "__main__":
    main()
