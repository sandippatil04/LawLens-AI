# ⚖️ LawLens AI – Agentic AI-Powered Legal Assistant

**Making Indian legal assistance more accessible through AI, RAG, and intelligent agents.**

LawLens AI is an AI-powered legal assistance platform designed to help users understand legal information, analyze legal documents, and connect with lawyers through natural-language interactions.

The platform combines **Retrieval-Augmented Generation (RAG)** with **Agentic AI** to provide context-grounded legal responses and automate workflows such as lawyer discovery and consultation booking.

---

## 🚀 Key Features

### 1. AI-Powered Legal Assistant
- Ask questions related to Indian law using natural language.
- Get context-grounded responses using Retrieval-Augmented Generation (RAG).
- Retrieve relevant information from the legal knowledge base.
- Maintain conversational context for follow-up questions.

### 2. Retrieval-Augmented Generation (RAG)
- Processes and retrieves relevant legal information from the knowledge base.
- Uses embeddings and vector similarity search to find relevant document chunks.
- Provides retrieved context to the language model for generating informed responses.
- Uses ChromaDB for vector storage and retrieval.

### 3. Agentic AI – Lawyer Discovery & Booking Agent
- Understands user requests through natural-language conversations.
- Identifies relevant lawyer search requirements, such as location and specialization.
- Dynamically searches verified lawyers using database-backed tools.
- Retrieves lawyer details based on user requirements.
- Manages multi-turn conversations and booking workflows.
- Requires user confirmation before creating a booking.

### 4. Legal Document Assistance
- Supports legal document analysis.
- Helps users generate legal documents using AI.

### 5. Lawyer Discovery
- Search for lawyers based on relevant practice areas and locations.
- View available lawyer information and details.
- Connect the discovery workflow with consultation booking.

### 6. Voice-Based Interaction
- Supports voice interaction through the application interface.
- Enables users to interact with the assistant using spoken input.
- Supports the configured multilingual voice workflow.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS |
| Backend | Python, FastAPI |
| AI / LLM | Google Gemini API |
| Agentic AI | LangGraph |
| RAG | LangChain, Embeddings, Retrieval-Augmented Generation |
| Vector Database | ChromaDB |
| Database | MySQL |
| Authentication | JWT |
| Voice Integration | Sarvam AI (configured voice workflow) |
| Version Control | Git, GitHub |

---

## 🏗️ System Architecture

LawLens AI is organized into separate application components:

```text
                    ┌──────────────────────┐
                    │      Frontend        │
                    │   React + Tailwind   │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    FastAPI Backend   │
                    │ Authentication, APIs│
                    └──────────┬───────────┘
                               │
                 ┌─────────────┴─────────────┐
                 │                           │
                 ▼                           ▼
       ┌───────────────────┐       ┌────────────────────┐
       │   RAG Pipeline    │       │  LangGraph Agent   │
       │                   │       │                    │
       │ Embeddings        │       │ Intent Understanding│
       │ Retrieval         │       │ Tool Execution      │
       │ Context Building  │       │ Lawyer Discovery    │
       │                   │       │ Booking Workflow    │
       └─────────┬─────────┘       └──────────┬─────────┘
                 │                            │
                 ▼                            ▼
       ┌───────────────────┐       ┌────────────────────┐
       │     ChromaDB      │       │       MySQL        │
       │  Vector Storage   │       │ Lawyers, Bookings  │
       │                   │       │ Users and Data     │
       └───────────────────┘       └────────────────────┘
                 │                            │
                 └─────────────┬──────────────┘
                               ▼
                    ┌──────────────────────┐
                    │     Gemini API       │
                    │   AI Responses       │
                    └──────────────────────┘
```

*Conceptual architecture. Actual request flow and component connections depend on the implemented application.*

---

## 📂 Project Structure

The project is maintained as separate frontend, backend, and RAG components.

```text
LawLens-AI/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   ├── routes/
│   │   ├── models/
│   │   └── ...
│   ├── requirements.txt
│   └── ...
│
├── rag_pipeline/
│   ├── ingestion/
│   ├── retrieval/
│   ├── chroma_db/
│   ├── ...
│
├── README.md
└── .gitignore
```

*The structure above is illustrative. Adjust folder and file names to match the actual repository.*

---

## ⚙️ Getting Started

Follow these steps to run the project locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Python 3.10+
- MySQL
- Git

You will also need the API credentials required by your configured AI and voice services.

### 1. Clone the Repository

```bash
git clone https://github.com/sandippatil04/LawLens-AI
cd LawLens-AI
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Activate it:

**Windows**
```bash
venv\Scripts\activate
```

**Linux / macOS**
```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your backend environment variables using your project's required `.env` settings.

Start the FastAPI application using the actual entry point configured in your backend:

```bash
uvicorn app.main:app --reload
```

### 3. Configure the RAG Pipeline

Navigate to the RAG pipeline directory:

```bash
cd rag_pipeline
```

Install its dependencies if it maintains a separate requirements file:

```bash
pip install -r requirements.txt
```

Configure the required:
- Gemini API credentials.
- Embedding model settings.
- ChromaDB persistence directory.
- Legal document and knowledge-base paths.

Run the project's document ingestion process to create or update the vector database.

**Note:** Use the actual ingestion and retrieval scripts provided in the repository. Existing ChromaDB data should be preserved when restarting the application.

### 4. Configure the Frontend

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment variables with your backend API URL.

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

---

## 🔐 Environment Variables

Create environment files locally for the components that require them.

Typical configuration categories include:

| Variable | Purpose |
|---|---|
| Gemini API key | AI model access |
| MySQL host | Database connection |
| MySQL user | Database authentication |
| MySQL password | Database authentication |
| MySQL database | Application database |
| JWT secret | Authentication token signing |
| ChromaDB path | Persistent vector storage |
| Sarvam API key | Configured voice functionality |

Use the exact variable names expected by your source code. Never commit actual API keys, passwords, JWT secrets, or private credentials to GitHub.

---

## 🧠 Agentic AI Workflow

The Lawyer Discovery and Booking Agent uses a LangGraph-based workflow to process natural-language requests.

```text
           User Message
                │
                ▼
       Understand User Intent
                │
                ▼
       Identify Required Action
                │
                ▼
          Execute Tools
                │
        ┌───────┴────────┐
        │                │
        ▼                ▼
   Search Lawyers   Retrieve Details
        │                │
        └───────┬────────┘
                ▼
        Generate Response
                │
                ▼
       User Booking Decision
                │
                ▼
        Confirm Booking?
           /       \
         Yes        No
          │          │
          ▼          ▼
    Create Booking  Continue
          │
          ▼
     Final Response
```

The workflow separates intent understanding, tool execution, and response generation. Booking creation is subject to explicit user confirmation.

---

## 🔍 RAG Workflow

The legal question-answering pipeline follows a Retrieval-Augmented Generation approach.

```text
       Legal Documents
              │
              ▼
      Document Processing
              │
              ▼
       Text Chunking
              │
              ▼
       Generate Embeddings
              │
              ▼
       Store in ChromaDB
              │
              ▼
         User Question
              │
              ▼
      Query Embedding
              │
              ▼
       Vector Retrieval
              │
              ▼
     Relevant Legal Context
              │
              ▼
         Gemini API
              │
              ▼
       Generated Response
```

The RAG pipeline retrieves relevant information from the configured knowledge base before generating a response.

---

## 🛡️ Security & Responsible Use

- Authentication is implemented using JWT.
- Sensitive configuration values should be stored in environment variables.
- Booking workflows require user confirmation.
- Legal responses should be independently verified against applicable laws and authoritative sources.

**Disclaimer:** LawLens AI is an informational legal assistance tool, not a substitute for professional legal advice. Users should consult a qualified legal professional for advice on specific legal matters.

---

## 🚧 Future Improvements

- Expand the legal knowledge base with additional verified legal sources.
- Improve retrieval accuracy and source attribution.
- Enhance multilingual voice-based conversations.
- Improve conversational memory and agent decision-making.
- Extend lawyer discovery and consultation workflows.
- Improve document analysis and generation capabilities.

---

## ⚠️ Legal Disclaimer & Educational Purpose

LawLens AI is an educational and experimental AI project developed to demonstrate the use of Artificial Intelligence, Retrieval-Augmented Generation (RAG), and Agentic AI in the legal information domain.

- **Not Legal Advice:** LawLens AI is not a real legal advisory service, law firm, or substitute for a qualified legal professional. The information generated by the application must not be treated as professional legal advice.
- **Publicly Available Sources:** The legal information used in the RAG knowledge base is collected from publicly available sources. The accuracy, completeness, currency, and applicability of this information are not guaranteed.
- **AI-Generated Responses:** Responses are generated using AI models and retrieved information. They may contain inaccuracies, outdated information, or incomplete interpretations of legal provisions.
- **Independent Verification:** Users should independently verify legal information through official government publications and consult qualified legal professionals before making legal decisions.
- **Demonstration Project:** Lawyer discovery and booking features are implemented for project demonstration and educational purposes. They do not guarantee actual lawyer availability, consultation, or legal representation.

**By using LawLens AI, users acknowledge that it is an educational technology demonstration and that its outputs should not be relied upon for real-world legal decisions.**

## 👨‍💻 Developer

**Sandip Patil**

- GitHub: https://github.com/sandippatil04
- LinkedIn: https://www.linkedin.com/in/sandippatil04/

---

## ⭐ Support

If you find this project interesting, consider giving the repository a star on GitHub.

**LawLens AI — Making legal assistance more accessible with Agentic AI.**
