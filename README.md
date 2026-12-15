# CareerBridge AI

AI-powered Placement & Internship Management System built on the MERN stack (**MongoDB Atlas**, **Express**, **React + Vite**, **Node.js**).

## Project Structure

```text
careerbridge-ai/
├── client/          # React + Vite + Tailwind CSS frontend
└── server/          # Express + Mongoose + Socket.IO backend
```

## Phase 0 & Phase 1 Setup (MongoDB Atlas + Health Check)

> **Important:** Do not use local MongoDB (`localhost` / `127.0.0.1`). `server/src/config/db.js` requires a **MongoDB Atlas** `mongodb+srv://` connection string.

### 1. Configure MongoDB Atlas
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user (`Database Access`) with read/write permissions.
3. Whitelist your IP (`Network Access` → Add Current IP or `0.0.0.0/0` for development).
4. Copy your Driver connection string and update `MONGO_URI` in `server/.env`:
   ```env
   MONGO_URI=mongodb+srv://<db_username>:<db_password>@<cluster-url>/careerbridge_ai?retryWrites=true&w=majority&appName=CareerBridgeAI
   ```

### 2. Run Backend (`server/`)
```bash
cd server
npm install
npm run dev
```
Verify the health-check API at `http://localhost:5000/api/health`.

### 3. Run Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` to verify frontend-to-backend CORS and MongoDB Atlas status.
