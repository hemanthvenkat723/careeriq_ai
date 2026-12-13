# CareerIQ AI

**An Intelligent AI-Powered Student Career Guidance and Employability Platform**

CareerIQ AI is a full-stack student employability platform built with **React + Vite + Tailwind CSS**, **Python + FastAPI**, **Scikit-learn / NLP**, optional **LLM integration**, and **SQLite**. Every module communicates directly with the FastAPI backend and persists real student data in SQLite without fabricated AI results.

---

## Implemented Platform Modules

1. **Secure Authentication & Student Profile**
   - Argon2 password hashing (`pwdlib`), HS256 JWT sessions (`PyJWT`), and academic/career profile persistence.
2. **AI Resume Analyzer**
   - Uploads `.pdf`, `.docx`, `.txt`, and `.md` files (or pasted text), extracts skills and sections, scores contact/structure/skills/impact/readability, computes target-role TF-IDF alignment, and optionally enriches coaching via an LLM.
3. **Career Recommendation Engine**
   - Ranks career paths using Scikit-learn `TfidfVectorizer` + `cosine_similarity`, core/supporting skill coverage, and student interests across 8 industry role benchmarks.
4. **Skill Gap Analyzer**
   - Benchmarks consolidated student skills (profile + latest resume) against target roles, classifying acquired vs missing `High`-priority core and `Medium`-priority supporting skills.
5. **Personalized Learning Roadmap Generator**
   - Generates 4, 6, 8, or 12-week roadmaps prioritized around missing skills with deliverables, study resources, and interactive SQLite-persisted milestone tracking.
6. **AI Interview Preparation Assistant**
   - Generates role-specific technical and behavioral (STAR) mock interviews and evaluates answers via concept coverage, TF-IDF semantic similarity, reasoning depth cues, and optional LLM rubric scoring.
7. **Unified Student Dashboard**
   - Aggregates profile completion, resume score, top career match, skill gap readiness, roadmap progress, interview average, and prioritized next actions into a single live Employability Index.

---

## Project Structure

```text
CareerIQ-AI/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/  # auth, profile, resume, career, skills, roadmap, interview, dashboard, health
│   │   ├── core/              # Settings (pydantic-settings), SQLite engine, Argon2 + JWT security
│   │   ├── models/            # SQLAlchemy ORM models (User, StudentProfile, ResumeAnalysis, etc.)
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── services/          # NLP/ML, Scikit-learn, LLM client, and business logic
│   │   └── main.py            # FastAPI app factory & middleware
│   ├── tests/                 # Automated pytest suite
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/        # Reusable UI primitives & AppShell navigation
│   │   ├── context/           # AuthContext session management
│   │   ├── pages/             # Dashboard, Profile, Resume, Career, SkillGap, Roadmap, Interview, Health
│   │   ├── services/          # Centralized apiClient + module service wrappers
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Local Setup & Run Instructions

### Prerequisites
- Python 3.11+ (tested on Python 3.12)
- Node.js 20+ and npm (tested on Node v24.19 / npm 11.17)

### 1. Backend (FastAPI + SQLite)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Interactive Swagger API docs: `http://127.0.0.1:8000/docs`
- Health check endpoint: `http://127.0.0.1:8000/api/v1/health`

### 2. Frontend (React + Vite + Tailwind CSS)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

- Open `http://127.0.0.1:5173` in your browser.

### 3. Automated Tests & Production Build

```powershell
# Backend tests
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend production bundle
cd ..\frontend
npm run build
```

---

## Environment Variables (`backend/.env`)

| Variable | Purpose | Default |
|---|---|---|
| `APP_ENV` | `development` or `production` | `development` |
| `SECRET_KEY` | JWT signing key (required in `production`) | Ephemeral in dev if unset |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime in minutes | `60` |
| `DATABASE_URL` | SQLAlchemy SQLite connection URI | `sqlite:///./data/careeriq.db` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `LLM_BASE_URL` | OpenAI-compatible API base URL | `https://api.openai.com/v1` |
| `LLM_API_KEY` | Optional API key (local NLP/ML fallback runs when empty) | `""` |
| `LLM_MODEL` | Model name when `LLM_API_KEY` is configured | `gpt-4o-mini` |
