# LawLens AI - connected frontend

## Frontend
1. Copy `.env.example` to `.env`.
2. Set `VITE_API_BASE_URL` to your FastAPI URL.
3. Run `npm install`.
4. Run `npm run dev`.

## Backend
The existing RAG, Chroma, MySQL, authentication, history, contract analysis and report logic is preserved.
Additional endpoints were added without changing the existing RAG pipeline:
- `POST /api/generate-document`
- `POST /api/compare-contracts`
- `GET /api/directory/places?kind=police|court|lawyer&location=...`

Copy `backend/.env.example` to `backend/.env` and fill in the existing database/Gemini settings.

The directory endpoint uses OpenStreetMap/Nominatim results and does not claim that lawyer listings are verified advocates.
