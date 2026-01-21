# RAG-PDF-ASSISTANT

A Retrieval-Augmented Generation (RAG) system for PDFs using:

- LangChain
- Chroma Vector DB
- Groq LLM (cloud)
- Sentence Transformers embeddings

## Features

- Load and chunk PDFs
- Embed chunks using CPU-friendly embeddings
- Store in Chroma DB for retrieval
- Answer questions from PDFs via Groq LLM
- Terminal chat interface

## Setup

1. Clone the repo:

 bash
git clone https://github.com/yourusername/rag-pdf-assistant.git
cd rag-pdf-assistant

2. Create virtual environment and install dependencies:

python3 -m venv env
source env/bin/activate
pip install -r requirements.txt

3. Set Groq API key:

export GROQ_API_KEY="YOUR_KEY_HERE"

4. Run the assistant:

python3 rag.py




FOLDER STRUCTURE:
rag-pdf-assistant/
├─ rag.py
├─ config.py
├─ data/
└─ chroma_db/
