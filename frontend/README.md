# SupportDesk Frontend

React + Vite TypeScript SPA dashboard (no SSR). Uses shadcn-style components, zinc + teal theme, and IBM Plex Sans (free).

## Setup

```powershell
cd frontend
npm install
npm run dev
```

App: http://localhost:5173  

Backend should be running on http://localhost:3000. Dev server proxies `/auth`, `/agents`, `/documents`, `/answers`, `/settings`, and `/health`.

Optional: copy `.env.example` to `.env` and set `VITE_API_BASE_URL` if you are not using the proxy.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview build |

## Routes

| Path | Role |
|---|---|
| `/login` | Public |
| `/documents`, `/documents/:id`, `/agents`, `/settings` | Administrator |
| `/ask` | Support Agent |
