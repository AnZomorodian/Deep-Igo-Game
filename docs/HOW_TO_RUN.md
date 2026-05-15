# Igo Master - Deployment & Setup Guide

This guide explains how to run the Igo Master (Go Game) application in various environments.

## Prerequisites
- Node.js (v18 or higher)
- npm or yarn

## Local Development

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run in Development Mode**:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`. This uses `tsx` to run the server and Vite for frontend HMR.

3. **Reset Database**:
   ```bash
   npm run clean
   npm run dev
   ```

## Production Deployment (VPS/Dedicated Server)

1. **Build the Application**:
   ```bash
   npm run build
   ```
   This creates a `dist/` folder containing the compiled React bundle and a single bundled backend file `dist/server.cjs`.

2. **Setup Proxy (Nginx Example)**:
   Ensure your reverse proxy handles WebSockets.
   ```nginx
   server {
       listen 80;
       server_name your-go-server.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
           proxy_set_header Host $host;
       }
   }
   ```

3. **Persistent Service**:
   Use PM2 to ensure the app stays alive:
   ```bash
   pm2 start dist/server.cjs --name "igo-master"
   ```

## Cloud Deployment (Containerized)

For Google Cloud Run or AWS ECS, use the provided method in `package.json`:
- The `start` script `node dist/server.cjs` is optimized for container environments where filesystem access should be minimized (SQLite creates `database.sqlite` in the working directory).

## Troubleshooting
- **Port Conflicts**: If port 3000 is taken, change the `PORT` constant in `server.ts` and rebuild.
- **Database Errors**: Ensure the user running the process has write permissions to the application directory for the SQLite file.
- **AI Key**: For the Master's Insight feature, ensure `GEMINI_API_KEY` is set in the environment where the frontend is served (or available via Vite's `define`).

## Cloud Deployment (Docker/Vercel/etc)

### Docker
A simple `Dockerfile` would look like:
```dockerfile
FROM node:18-slim
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Features for Advanced Users
- **Database**: Uses SQLite (`database.sqlite`). For horizontal scaling, you would need to migrate to a shared DB like PostgreSQL, but for single-server VPS, SQLite is extremely performant and reliable.
- **WebSocket**: Uses Socket.io. Ensure your reverse proxy (Nginx) allows WebSocket connections (`Upgrade` headers).

---

### Persian Summary (خلاصه به فارسی)
برای اجرای برنامه در محیط محلی:
1. دستور `npm install` را اجرا کنید.
2. دستور `npm run dev` را اجرا کنید.
برنامه در پورت ۳۰۰۰ در دسترس خواهد بود.

برای استقرار در سرور (VPS):
1. `npm run build`
2. `npm start`
استفاده از `pm2` برای پایداری برنامه توصیه می‌شود.
