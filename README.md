# Medicure — Local Medical RAG Assistant

A 100% local, zero-cost medical Q&A chatbot built with Retrieval-Augmented Generation (RAG). Answers queries strictly from local medical reference documents using Ollama (Llama 3.2 3B), ChromaDB, Hugging Face embeddings, FastAPI, and React.

## Features
- **Offline Ingestion Pipeline:** Loads `.pdf`/`.txt` documents, chunks them with section-aware overlap (`chunk_size=1000`, `chunk_overlap=200`), embeds locally with `BAAI/bge-small-en-v1.5`, and persists vectors to ChromaDB.
- **Real-Time Token Streaming:** Streams NDJSON events (source citations first, then tokens live) via FastAPI `StreamingResponse` to React.
- **History-Aware Memory:** Uses an LCEL query-condensation step to rewrite follow-up questions into standalone search queries before retrieval.
- **Grounded Responses & Citations:** Enforces `temperature=0`, attaches medical disclaimers, and shows collapsible source snippets.
- **Low-RAM Optimized:** Tuned for 8GB RAM machines (`llama3.2:3b`, `num_ctx=4096`).

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn, LangChain (LCEL), ChromaDB, Ollama (`llama3.2:3b`), Hugging Face (`BAAI/bge-small-en-v1.5`)
- **Frontend:** React (Vite)

## How to Run Locally
1. **Pull the LLM:** `ollama pull llama3.2:3b`
2. **Backend:**
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate
   pip install -r requirements.txt
   python ingest.py
   uvicorn main:app --reload --port 8000