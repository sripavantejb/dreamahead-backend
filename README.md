# Backend (Auth + Leads API)

Deploy this folder separately (Render, Railway, Fly.io, etc.) and point the frontend at its URL.

## Deploy

1. Use **backend/** as the root of your service (build command: none; start: `npm start` or `node index.js`).
2. Set environment variables in your host (see `.env.example`):
   - **PORT** – usually set by the host
   - **CORS_ORIGIN** – your frontend URL, e.g. `https://yourapp.vercel.app` (comma-separated for multiple)
   - **MONGODB_URI** – MongoDB connection string
   - **JWT_SECRET** – secret for JWT (e.g. 32+ chars)
   - **ADMIN_EMAIL** / **ADMIN_PASSWORD** – first admin user
   - **NEODOVE_LEADS_URL** (optional) – custom integration URL from NeoDove. **Required for the hero “Apply Now” form to send leads to NeoDove.** If unset, the API will respond with an error and the server will log a warning at startup.

## Frontend

After deploy, set in the **frontend** env (e.g. Vercel / Netlify):

```bash
VITE_API_URL=https://your-backend-url.onrender.com/api
```

Use the full backend URL **including** `/api`. Rebuild/redeploy the frontend after setting this.

## Local

From repo root: `npm run server` (runs `node backend/index.js` and uses root `.env`).  
Or from here: `npm install && npm run dev`.
