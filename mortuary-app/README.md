# HMSH Mortuary Management Application (Skeleton)

Implementation-ready starter pack for a lightweight, secure mortuary system.

## Deliverables Included
- Requirements baseline: `docs/requirements.md`
- PostgreSQL schema: `docs/db-schema.sql`
- OpenAPI contract: `docs/api-spec.yaml`
- UI/UX workflows: `docs/ui-flows.md`
- Backend skeleton (Express + RBAC + audit middleware): `backend/`
- Frontend PWA shell (offline app shell): `frontend/`

## Quick Start
### Backend
```bash
cd mortuary-app/backend
cp .env.example .env
npm install
npm run dev
```

### Frontend
Serve with any static server, for example:
```bash
cd mortuary-app/frontend
python -m http.server 4173
```

## Environment Variables
Create `backend/.env`:
```env
PORT=8080
JWT_SECRET=replace-with-strong-secret
CORS_ORIGIN=http://localhost:4173
```

## Next Build Steps
1. Replace in-memory stores with PostgreSQL repositories.
2. Add signature capture (image/hash) storage and verification.
3. Implement robust auth (password hashing, refresh tokens, MFA).
4. Add automated tests and CI security checks.
5. Implement encrypted document storage and backup policy.
