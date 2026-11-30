# Deployment Guide

## Prerequisites
- GitHub account
- Vercel account (free tier)
- Railway or Render account (free tier)
- Neon PostgreSQL account (free tier)

---

## 1. Database Setup (Neon)

1. Go to [Neon Console](https://console.neon.tech)
2. Create a new project: `ah-valentines`
3. Create a database: `ah_valentines`
4. Copy the connection string (looks like `postgresql://user:pass@ep-xxx.region.aws.neon.tech/db?sslmode=require`)

### Run Migrations
```bash
cd backend
cp .env.example .env
# Edit .env with your DATABASE_URL
npx prisma migrate deploy
npx prisma generate
```

---

## 2. Backend Deployment (Railway)

### Option A: Railway (Recommended - supports WebSockets)

1. Go to [Railway](https://railway.app)
2. New Project → "Deploy from GitHub repo" → Select `ah-valentines`
3. Set Root Directory: `/backend`
4. Add Environment Variables:
   ```
   DATABASE_URL=<your-neon-connection-string>
   JWT_SECRET=<generate: openssl rand -base64 32>
   JWT_REFRESH_SECRET=<generate: openssl rand -base64 32>
   SESSION_SECRET=<generate: openssl rand -base64 32>
   CORS_ORIGIN=https://your-vercel-app.vercel.app
   NODE_ENV=production
   PORT=3000
   FRONTEND_URL=https://your-vercel-app.vercel.app
   ```
5. Deploy → Get your backend URL (e.g., `https://ah-valentines-backend.railway.app`)

### Option B: Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. New → Web Service → Connect GitHub
3. Root Directory: `backend`
4. Build Command: `npm ci && npx prisma generate && npm run build`
5. Start Command: `npm start`
6. Add same environment variables as Railway

---

## 3. Frontend Deployment (Vercel)

### Option A: Vercel Dashboard (Easiest)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. "Add New..." → Project → Import `ah-valentines` from GitHub
3. Framework Preset: Vite
4. Root Directory: `frontend`
5. Build Command: `npm run build`
6. Output Directory: `dist`
7. Add Environment Variables:
   ```
   VITE_API_URL=https://your-backend.railway.app
   VITE_WS_URL=wss://your-backend.railway.app
   ```
8. Deploy

### Option B: Vercel CLI

```bash
cd frontend
npm i -g vercel
vercel login
vercel --prod
```

---

## 4. Configure Custom Domains (Optional)

### Frontend (Vercel)
1. Project Settings → Domains → Add `ahvalentines.com`
2. Follow DNS instructions

### Backend (Railway/Render)
1. Add subdomain `api.ahvalentines.com`
2. Update `CORS_ORIGIN` to `https://ahvalentines.com`
3. Update frontend `VITE_API_URL` and `VITE_WS_URL` to `https://api.ahvalentines.com`

---

## 5. GitHub Actions Secrets

Go to GitHub Repo → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
|--------|-------|
| `VERCEL_TOKEN` | From Vercel Account Settings → Tokens |
| `VITE_API_URL` | Your production backend URL |
| `VITE_WS_URL` | Your production WebSocket URL |

---

## 6. Verify Deployment

1. Visit your Vercel URL
2. Register a test account
3. Check browser console for WebSocket connection
4. Test matching flow (requires admin to run matching)

---

## 7. Admin Setup

First admin user must be created directly in database:

```bash
cd backend
npx prisma studio
# Or use psql:
# INSERT INTO "User" (username, email, "passwordHash", "displayName", "isAdmin") 
# VALUES ('admin', 'admin@example.com', '$argon2id$...', 'Admin User', true);
```

Password hash generation:
```bash
node -e "const argon2 = require('argon2'); argon2.hash('your-password').then(console.log)"
```

---

## Troubleshooting

### WebSocket Connection Failed
- Ensure backend allows WebSocket upgrades (Railway/Render do by default)
- Check `VITE_WS_URL` uses `wss://` for production
- Verify CORS_ORIGIN includes your frontend domain

### Database Connection Issues
- Ensure Neon allows connections from 0.0.0.0/0 (default)
- Check DATABASE_URL includes `?sslmode=require`
- Verify IP allowlist if using restricted access

### CORS Errors
- Backend `CORS_ORIGIN` must match frontend URL exactly (no trailing slash)
- For local dev: `http://localhost:5173`
- For production: `https://yourdomain.com`

---

## Cost Estimate (Monthly)

| Service | Tier | Cost |
|---------|------|------|
| Vercel | Hobby | Free |
| Railway | Starter | $5/mo |
| Neon | Free | Free (0.5 GB) |
| Domain | - | ~$1/yr |
| **Total** | | **~$5-6/mo** |