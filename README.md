# AI-Assisted Product Validation Platform

A full-stack MERN platform that helps entrepreneurs and founders validate product ideas with real consumer feedback, voting, pricing preferences, pre-order interest, and Google Gemini AI insights.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express 5, Mongoose, MongoDB Atlas
- **Authentication:** JWT, bcryptjs, role-based access control (`founder` / `consumer`)
- **AI:** Google Gemini API (`@google/genai` SDK on the backend)

## Project Structure

```text
product-validation-platform/
├── backend/       # Express REST API & MongoDB models
└── frontend/      # React + Vite + Tailwind CSS web app
```

## Getting Started

### Backend

```bash
cd backend
npm install
npm run dev
```

Make sure `backend/.env` contains `PORT`, `MONGO_URI`, `JWT_SECRET`, and `GEMINI_API_KEY` for Phase 7 AI insights. For production, configure `FRONTEND_ORIGIN` on the backend as the frontend's exact HTTPS origin (without a path). The local `http://localhost:5173` origin is allowed by default. Requests carrying any other browser origin are rejected. Gemini requests run only on the backend. Never commit `.env` files to Git.

`backend/.env.example` documents the backend configuration names; copy it to `backend/.env` and fill in the values locally. The frontend `.env.example` is only for `VITE_API_URL`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Development Phases

- [x] Phase 1: Existing project inspection and planning
- [x] Phase 2: Safety setup & frontend foundation (in progress)
- [ ] Phase 3: Backend authentication and role management
- [ ] Phase 4: Product creation, editing and management
- [ ] Phase 5: Consumer browsing, search and filtering
- [ ] Phase 6: Voting and feedback system
- [ ] Phase 7: Google Gemini AI-powered product validation insights
- [ ] Phase 8: Price preference and pre-order interest
- [ ] Phase 9: Founder analytics dashboard
- [ ] Phase 10: Complete testing, security checks and bug fixing
- [ ] Phase 11: GitHub setup and deployment
