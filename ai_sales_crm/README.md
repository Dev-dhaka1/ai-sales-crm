# 🤖 AI Sales Automation CRM

A production-ready AI-powered Sales CRM built for agencies and B2B businesses.
Automates lead research, qualification, and personalized outreach using GPT-4.

---

## ✨ Features

- 📊 **Dashboard** — Real-time analytics and pipeline overview
- 👥 **Lead Management** — Import via CSV, manual add, CRUD operations
- 🔬 **AI Research** — Auto-researches each lead's company and pain points
- 🎯 **AI Qualification** — Scores leads 0-100 using BANT framework
- ✉️ **AI Outreach** — Generates cold emails, follow-ups, LinkedIn messages
- 📅 **Calendar** — Book and track appointments with leads
- 📈 **Analytics** — Full pipeline funnel and conversion metrics
- ⚙️ **Settings** — AI tone, language, qualification threshold control
- 🔐 **Auth** — JWT authentication, register, login, forgot password

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, React, Tailwind CSS |
| Backend | FastAPI, Python 3.12 |
| Database | PostgreSQL (via Docker) |
| AI | OpenAI GPT-4o-mini |
| Auth | JWT tokens |
| Email | Resend API |

---

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Docker Desktop
- OpenAI API key
- Resend API key

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/ai-sales-crm.git
cd ai-sales-crm
```

### 2. Backend setup
```bash
# Create virtual environment
uv venv
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # Mac/Linux

# Install dependencies
uv pip install fastapi uvicorn sqlalchemy asyncpg pydantic pydantic-settings PyJWT httpx python-multipart openai resend "pydantic[email]"

# Copy env file and fill in your values
cp ai_sales_crm/backend/ai_sales_crm/.env.example ai_sales_crm/backend/ai_sales_crm/.env
```

### 3. Start database
```bash
cd ai_sales_crm
docker-compose up db -d
```

### 4. Start backend
```bash
cd ai_sales_crm/backend
uvicorn ai_sales_crm.main:app --reload --port 8000
```

### 5. Frontend setup
```bash
cd ai_sales_crm/frontend
npm install
cp .env.example .env.local
npm run dev
```

### 6. Open browser
http://localhost:3000 

---

## 📁 Project Structure
ai_sales_crm/
├── backend/
│   └── ai_sales_crm/
│       ├── api/          # FastAPI route handlers
│       ├── auth/         # JWT + password hashing
│       ├── config/       # Settings and configuration
│       ├── database/     # Models, schemas, DB connection
│       └── services/     # Business logic + AI service
├── frontend/
│   └── src/
│       ├── app/          # Next.js 14 App Router pages
│       ├── components/   # Reusable React components
│       ├── context/      # Auth context
│       └── services/     # API client
└── docker-compose.yml

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | Random string for JWT signing |
| `OPENAI_API_KEY` | From platform.openai.com |
| `RESEND_API_KEY` | From resend.com |

---

## 📄 License

MIT License — free to use and modify.