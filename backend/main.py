from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil
import os

from dotenv import load_dotenv
load_dotenv()

import rag

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(title="AURA RAG Assistant", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str

@app.on_event("startup")
def startup_event():
    # Attempt to load persistent Chroma vector store if present
    rag.init_rag_system()

@app.get("/status")
def get_status():
    return {
        "ready": rag.vectordb is not None,
        "active_document": rag.active_document_name,
        "total_chunks": rag.active_chunks_count,
        "pages": rag.active_pages_count,
        "contextual_retrieval": rag.contextual_enabled,
        "search_mode": "Hybrid (Dense Chroma + Lexical BM25)"
    }

@app.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    enable_contextual: bool = Form(True)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    file_path = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        rag.ingest_pdf(file_path, enable_contextual=enable_contextual)
        return {
            "message": f"'{file.filename}' processed and indexed successfully",
            "filename": file.filename,
            "total_chunks": rag.active_chunks_count,
            "pages": rag.active_pages_count,
            "search_mode": "Hybrid (Chroma Dense + BM25 Lexical)",
            "contextual_retrieval": enable_contextual
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")

@app.post("/ask")
def ask(req: QuestionRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        result = rag.answer_question(req.question)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retrieval error: {str(e)}")
