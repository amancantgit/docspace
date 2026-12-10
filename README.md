# DocSpace

A collaborative document editor inspired by Google Docs, featuring rich-text editing, autosave, file import, and per-document sharing with Viewer/Editor permissions enforced on the backend.

## 🚀 Live Demo

**Try DocSpace:** https://docspace-frontend.netlify.app

| Service | Live URL |
|---|---|
| Frontend Application | https://docspace-frontend.netlify.app |
| Backend API | https://docspace-jt7j.onrender.com |
| Backend Health Check | https://docspace-jt7j.onrender.com/api/health |

## Features

- Register / login (JWT authentication, bcrypt-hashed passwords)
- Dashboard: Recent, My Documents, Shared With Me, title search, loading/empty/error states, and delete confirmation
- Rich-text editor (TipTap): bold, italic, underline, H1–H3, text size, paragraphs, bullet/numbered lists, undo/redo
- Autosave (debounced, only sends when content changes), manual save (button / Ctrl+S), saving / saved / error indicators, last-saved time, flush on navigation/refresh
- Import `.txt` / `.md` (validated: extension, MIME, size ≤ 1 MB, UTF-8, non-empty) into a new editable document
- Sharing: owner shares by registered email as **Editor** or **Viewer**, changes permission, revokes access; owner shown on shared documents
- Backend authorization on every document endpoint

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS v4, React Router, TipTap, Axios, Lucide

**Backend:** Node.js, Express, Mongoose, JWT, bcryptjs, Multer, Zod

**Database:** MongoDB Atlas

**Testing:** Vitest, Supertest, React Testing Library

## Project Structure

```text
backend/
  src/
    config/
    models/
    middleware/
    services/
    controllers/
    routes/
    validators/
    utils/
  scripts/seed.js
  tests/

frontend/
  src/
    api/
    context/
    components/
    pages/
    test/
```

## Prerequisites

- Node.js 22.12 or newer (Node 22 LTS recommended; developed on 22.19).
- MongoDB Atlas database (the application uses the `docspace` database).

Check Node.js:

```bash
node -v
```

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/amancantgit/docspace.git
cd docspace
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create your `.env` file using `.env.example`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

Run the optional seed script:

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

Backend runs at `http://localhost:5000`.

Health check: `http://localhost:5000/api/health`

### 3. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

For production builds, configure `VITE_API_URL` with the backend API URL:

```env
VITE_API_URL=https://docspace-jt7j.onrender.com/api
```

## Demo Accounts

The following accounts are created by `npm run seed`:

| Name | Email | Password |
|---|---|---|
| Aman Demo | aman.demo@example.com | `DocSpace#Demo2026` |
| Sarah Demo | sarah.demo@example.com | `DocSpace#Demo2026` |

Suggested walkthrough:

1. Log in as Aman.
2. Create a document.
3. Share it with `sarah.demo@example.com`.
4. Log out and log in as Sarah.
5. Open **Shared With Me** to access the shared document.

The seed script also shares "Welcome to DocSpace" (owner Aman) with Sarah as Viewer.

## Tests

### Backend tests

```bash
cd backend
npm test
```

18 tests using an in-memory MongoDB instance (`mongodb-memory-server`). Tests do not touch MongoDB Atlas.

### Frontend tests

```bash
cd frontend
npm test
```

12 tests using React Testing Library.

### Production build

```bash
cd frontend
npm run build
```

The first backend test run downloads a MongoDB binary for `mongodb-memory-server`; it is cached afterwards.

## API Overview

All endpoints are under `/api`. JWT is passed in the `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Login and receive user/token |
| GET | `/auth/me` | Get current user |
| POST | `/documents` | Create a document |
| GET | `/documents` | Get owned documents with pagination/search |
| GET | `/documents/shared` | Get documents shared with me |
| GET | `/documents/search?q=` | Search owned and shared documents by title |
| POST | `/documents/import` | Import `.txt` / `.md` file |
| GET / PATCH / DELETE | `/documents/:id` | Read, update, or delete a document |
| GET | `/documents/:id/shares` | Get owner and collaborators |
| POST | `/documents/:id/share` | Share with a registered user |
| PATCH / DELETE | `/documents/:id/shares/:shareId` | Change permission or revoke access |

### Authorization

- Owners can read, update, delete, and manage sharing.
- Editors can read and update documents.
- Viewers can only read documents.
- Users without access receive `404` to avoid exposing document existence.
- Viewers attempting to write receive `403`.

Errors follow this structure:

```json
{
  "error": {
    "message": "Error message",
    "details": []
  }
}
```

## Deployment

- **Frontend:** Netlify
- **Backend:** Render
- **Database:** MongoDB Atlas

The frontend communicates with the deployed backend using the `VITE_API_URL` environment variable.

## Known Limitations

- No real-time co-editing: last save wins if two editors type simultaneously (no conflict resolution/versioning).
- `.docx` import is not implemented. `.txt` and `.md` import are supported.
- Markdown tables and images may degrade to text during import.
- Headings deeper than H3 in Markdown are mapped to H3.
- Text alignment, colors, fonts, comments, version history, and PDF export are not implemented.
- JWT is kept in `localStorage` (simple, XSS-sensitive; an httpOnly cookie would be stronger).
- No rate limiting, email verification, or password reset.
- Search is title-only, not full-text.

## License

This project was created as a full-stack product engineering assessment.
