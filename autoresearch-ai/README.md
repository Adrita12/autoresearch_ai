# 🔬 AutoResearch AI — Multi-Agent Research Platform

A **production-grade** multi-agent research system that takes any topic and produces comprehensive, fact-checked research reports with insights, trends, and verified sources.

## 🧩 Architecture

```
User → React UI → FastAPI → LangGraph Pipeline
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
              🧠 Planner   🔍 Researcher  📝 Summarizer
                    │            │            │
                    ▼            ▼            ▼
              📊 Insights  ✅ Fact Check  📄 Report Gen
                                 │
                    SSE Stream ◄─┘
                         │
                    React UI (real-time updates)
```

## ⚡ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Agent Orchestration** | LangGraph (StateGraph) |
| **LLM** | Google Gemini 2.0 Flash |
| **Web Search** | DuckDuckGo |
| **Backend** | FastAPI + SSE Streaming |
| **Database** | PostgreSQL + SQLAlchemy |
| **Frontend** | Next.js 16 + React 19 |
| **State Management** | Zustand |
| **Styling** | Tailwind CSS v4 |
| **Animations** | Framer Motion |

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL (running on port 5432)
- Google Cloud service account with Gemini API access

### 1. Database Setup
```bash
# Create the database (via psql or DBeaver)
CREATE DATABASE agent;
```

### 2. Backend
```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

### 4. Open Browser
Navigate to **http://localhost:3000**

## 🤖 Agent Pipeline

| # | Agent | Role |
|---|-------|------|
| 1 | **Planner** | Breaks topic into 4-8 focused sub-questions |
| 2 | **Researcher** | Searches web + scrapes top sources per sub-topic |
| 3 | **Summarizer** | Condenses raw data into clean summaries |
| 4 | **Insight Generator** | Cross-references for trends, risks, opportunities |
| 5 | **Fact Checker** | Validates claims with confidence scores |
| 6 | **Report Generator** | Produces structured Markdown report with citations |

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/research/start` | Start new research session |
| GET | `/api/research/{id}` | Get session + report |
| GET | `/api/research/{id}/stream` | SSE: real-time agent updates |
| GET | `/api/research/history/list` | List past sessions |
| GET | `/api/research/{id}/export/markdown` | Download report as .md |
| GET | `/api/health` | Health check |

## 🎨 UI Features

- **Live Agent Workflow** — Animated pipeline with real-time status
- **Research Explorer** — Expandable sources grouped by sub-topic
- **Report View** — Notion-style rendered markdown with export
- **Debug Panel** — Agent state transitions + event log
- **History** — Browse and reload past research sessions
- **Dark Glassmorphism** — Premium dark theme with gradient accents
