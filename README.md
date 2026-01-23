
### RAG PDF Assistant

A **Retrieval-Augmented Generation (RAG)** system for PDFs with a **web interface**. Users can upload PDFs and ask questions, powered by **LangChain, Chroma Vector DB, and Groq LLM**, with a React frontend for interactive chatting.

---

## Features

- Upload PDFs via web interface  
- Automatically chunk and embed PDFs using **Sentence Transformers**  
- Store embeddings in **Chroma Vector DB** for retrieval  
- Ask questions and get answers via **Groq LLM**  
- Interactive chat interface built with **React + Vite**  
- FastAPI backend serving REST API endpoints  
- Supports multiple PDFs and incremental ingestion  

---

## Tech Stack

**Backend:**

- Python 3.10+  
- FastAPI  
- LangChain  
- Chroma DB  
- Groq LLM (cloud)  
- Sentence Transformers embeddings  
- Uvicorn (ASGI server)  
- Python Dotenv for environment variables  

**Frontend:**

- React (JavaScript)  
- Vite + SWC  
- Simple Chat UI for questions  
- Upload PDF functionality  

---

<pre> ```plaintext rag-pdf-assistant/ ├─ main.py # FastAPI backend entrypoint ├─ rag.py # Core RAG logic (ingest + answer) ├─ config.py # Environment/configuration ├─ uploads/ # Uploaded PDFs (auto-created) ├─ chroma_db/ # Chroma vector database files ├─ frontend/ # React frontend │ ├─ index.html │ ├─ package.json │ ├─ vite.config.js │ └─ src/ │ ├─ api/rag.js # API helper functions │ ├─ App.jsx # Main app shell │ ├─ main.jsx # React entrypoint │ └─ components/Chat.jsx # Chat component └─ data/ # Optional PDF storage ``` </pre>

## Folder Structure

<pre>rag-pdf-assistant/
├─ main.py # FastAPI backend entrypoint
├─ rag.py # Core RAG logic (ingest + answer)
├─ config.py # Environment/configuration
├─ uploads/ # Uploaded PDFs (auto-created)
├─ chroma_db/ # Chroma vector database files
├─ frontend/ # React frontend
│ ├─ index.html
│ ├─ package.json
│ ├─ vite.config.js
│ └─ src/
│ ├─ api/rag.js # API helper functions
│ ├─ App.jsx # Main app shell
│ ├─ main.jsx # React entrypoint
│ └─ components/Chat.jsx # Chat component
└─ data/ # Optional PDF storage <pre>

---

## Setup

### 1️⃣ Clone the repo

```bash
git clone https://github.com/yourusername/rag-pdf-assistant.git
cd rag-pdf-assistant
```

2️⃣ Backend Setup

Create and activate a Python virtual environment:

python3 -m venv env
source env/bin/activate  # Linux/Mac
# .\env\Scripts\activate  # Windows


Install backend dependencies:

pip install -r requirements.txt


Set your Groq API key:

export GROQ_API_KEY="YOUR_KEY_HERE"  # Linux/Mac
# set GROQ_API_KEY=YOUR_KEY_HERE    # Windows

Run the backend:

uvicorn main:app --reload


FastAPI will run at: http://127.0.0.1:8000
You can test endpoints at: http://127.0.0.1:8000/docs

3️⃣ Frontend Setup

Open a new terminal and run:

cd frontend
npm install
npm run dev


Open your browser at:

http://localhost:5173


Upload PDFs

Ask questions via chat UI

Usage
1. Start backend:

uvicorn main:app --reload


2. Start frontend:

cd frontend
npm run dev


3. Open http://localhost:5173

4. Upload PDFs and start asking questions

Requirements

Python 3.10+

Node.js 20+

NPM/Yarn

Groq API key

Notes

Uploaded PDFs are stored in uploads/

Chroma vector DB is stored in chroma_db/

Frontend communicates with backend via http://localhost:8000 (CORS enabled)

---

### ✅ Done
