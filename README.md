# CodeSync — Real-Time Collaborative Code Editor Platform

> **Tagline:** *Code Together. Build Together. Ship Together.*

CodeSync is a full-stack, production-grade real-time collaborative code editor platform inspired by modern web IDEs like Replit and VS Code Live Share. Built from scratch with the **MERN** stack (MongoDB, Express, React, Node.js), **Monaco Editor**, **Yjs CRDT**, and **Socket.IO**, CodeSync enables developers across browsers and local network devices to concurrently edit source code, manage multi-file projects, communicate via real-time chat, and execute code in an isolated sandbox runtime.

---

## 📸 Key Features

- **Conflict-Free Concurrent Editing (Yjs CRDT):**
  - Powered by Yjs and `y-monaco` binding.
  - Granular delta synchronization over Socket.IO instead of broadcasting full document text on every keystroke.
  - Resolves concurrent edits with zero race conditions.
  - Debounced persistence back to MongoDB.

- **Real-Time Presence & Awareness:**
  - Remote collaborator colored carets, label tags, and selection ranges.
  - Online/offline presence tracked securely via authenticated Socket.IO handshakes.
  - Role-based permissions: **Owner**, **Editor**, and **Viewer** (read-only mode).

- **Multi-Language Execution Engine (Judge0 Adapter):**
  - Backend adapter supporting 12+ executable languages:
    - **JavaScript (Node.js 20)**, **TypeScript 5**, **Python 3.11**, **Java 17**, **C++ 20**, **C (GCC)**, **C#**, **Go**, **Rust**, **PHP**, **Ruby**, **SQL (SQLite)**.
    - Additional syntax-highlighted languages: HTML5, CSS3, JSON.
  - Standard input (`stdin`), standard output (`stdout`), standard error (`stderr`), and compilation error tracking.
  - Execution runtime metrics: wall-clock duration ($s$), memory usage (MB), and exit codes.
  - CPU time limits (5s) and memory caps (128MB).
  - Explicit configuration guide notice when external Judge0 credentials are not set (never runs arbitrary code unsafely in the Express server).

- **Multi-File Project Management:**
  - Create, rename, delete, and switch between project files seamlessly.
  - Independent Yjs synchronization per file without crosstalk.
  - Language auto-inference from file extensions (`.py`, `.js`, `.cpp`, `.rs`, `.go`, etc.).

- **Real-Time Room Chat:**
  - Integrated chat panel with user avatars, colors, timestamps, enter-to-send, and auto-scroll.
  - Chat history persisted in MongoDB.

- **Developer IDE Experience:**
  - Dark IDE theme by default, toggleable light/dark editor themes.
  - Minimap toggle, word wrap toggle, and font-size controls.
  - Single-click source code download.
  - Keyboard shortcut: **`Ctrl+Enter`** / **`Cmd+Enter`** to execute code.
  - Quick share modal with copyable Room ID, direct URL, and **Local Network (LAN) demo link**.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Monaco Editor (`@monaco-editor/react`), `yjs`, `y-monaco`, `y-protocols`, Socket.IO Client, Axios, React Router v7, Lucide Icons |
| **Backend** | Node.js, Express.js, Socket.IO, MongoDB, Mongoose, JWT, bcryptjs, Zod validation, Helmet, CORS, express-rate-limit, cookie-parser |
| **Real-Time** | Yjs Binary Update Sync Protocol, Awareness Protocol, Socket.IO Rooms |
| **Execution** | Judge0 CE / RapidAPI backend adapter with sandbox timeouts |
| **DevOps** | Docker, Docker Compose, Multi-stage Nginx Client Build, LAN Binding (`0.0.0.0`) |

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- **Node.js** v18+ or v20+
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/codesync`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) connection URI.

### 2. Installation
Clone or navigate to the repository directory:
```bash
# Install root, backend, and frontend dependencies
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Environment Configuration
Both `server` and `client` include ready-to-use `.env` and `.env.example` configurations.

**`server/.env`:**
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173,http://172.17.5.180:5173
MONGODB_URI=mongodb://127.0.0.1:27017/codesync
JWT_SECRET=codesync_jwt_super_secret_production_key_384729183
JWT_EXPIRES_IN=7d
JUDGE0_BASE_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key_here
EXECUTION_TIMEOUT_MS=10000
```

### 4. Running the Development Servers
From the root directory, start both the Express backend and Vite frontend concurrently:
```bash
npm run dev
```

Or start them individually:
```bash
# Terminal 1: Backend Server (Port 5000)
npm run server

# Terminal 2: Frontend Client (Port 5173)
npm run client
```

Open your browser to: **`http://localhost:5173`**

---

## 🌐 Local Network (LAN) Multi-Device Demo

CodeSync is configured to bind on `0.0.0.0`, allowing multiple laptops, tablets, or phones on the same local Wi-Fi network to collaborate in real-time.

1. **Find your Wi-Fi IPv4 address** (e.g. `172.17.5.180` or `192.168.1.X` via `ipconfig` on Windows or `ifconfig` on macOS/Linux).
2. Start the dev server:
   ```bash
   npm run dev
   ```
3. On another device connected to the same Wi-Fi, open:
   ```text
   http://172.17.5.180:5173
   ```
4. Register a second account (e.g. `user_beta`), join the same Room ID or click the invite link, and observe live typing, colored cursors, and instant chat messages between both devices!

---

## 🐳 Docker Compose Deployment

A complete containerized environment is included:
```bash
docker compose up --build
```

This launches:
1. `mongodb`: MongoDB 6.0 database container on port `27017`.
2. `server`: Node.js Express & Socket.IO backend on port `5000`.
3. `client`: Multi-stage production build served via Nginx on port `5173` with reverse proxy.

Access the application at `http://localhost:5173`.

---

## 📡 REST API Reference

### Authentication
- `POST /api/auth/register` — Register a new account (`username`, `displayName`, `email`, `password`)
- `POST /api/auth/login` — Sign in with username/email and password
- `POST /api/auth/logout` — Clear session cookie and invalidate token
- `GET /api/auth/me` — Retrieve current authenticated user profile

### Users
- `GET /api/users/me` — Get current profile details
- `PATCH /api/users/me` — Update display name, bio, and cursor/avatar color

### Rooms
- `GET /api/rooms?filter=all|owned|joined&search=query` — List accessible rooms
- `POST /api/rooms` — Create a room (`name`, `description`, `language`, `accessType`, `passcode`)
- `GET /api/rooms/:roomId` — Get room details, user role, projects, and files
- `PATCH /api/rooms/:roomId` — Update room name, description, access settings (owner only)
- `DELETE /api/rooms/:roomId` — Delete room and clean up Yjs docs (owner only)
- `POST /api/rooms/:roomId/join` — Join room with optional passcode
- `POST /api/rooms/:roomId/leave` — Leave participant list
- `PATCH /api/rooms/:roomId/role` — Update collaborator role (`editor` $\leftrightarrow$ `viewer`)

### Projects & Files
- `GET /api/rooms/:roomId/projects` — List project files
- `POST /api/rooms/:roomId/files` — Create a file (`name`, `language`, `content`)
- `PATCH /api/files/:fileId` — Rename file, update content, or change language
- `DELETE /api/files/:fileId` — Delete file (prevented if last remaining file)

### Chat
- `GET /api/rooms/:roomId/messages?limit=100` — Retrieve paginated chat history
- `POST /api/rooms/:roomId/messages` — Post message via REST API

### Code Execution
- `GET /api/execute/languages` — List supported compiler and interpreter runtimes
- `POST /api/execute` — Execute code snapshot in Judge0 sandbox (`language`, `sourceCode`, `stdin`)

---

## ⚡ Socket.IO Event Catalog

| Event Name | Direction | Payload | Description |
|---|---|---|---|
| `room:join` | Client $\rightarrow$ Server | `{ roomId, passcode }` | Authenticates and joins room presence |
| `room:joined` | Server $\rightarrow$ Client | `{ roomId, role, participants }` | Confirms room entry and returns role |
| `user:joined` | Server $\rightarrow$ Broadcast | `{ user, role, socketId }` | Announces new participant in room |
| `user:left` | Server $\rightarrow$ Broadcast | `{ user, socketId }` | Announces participant departure |
| `document:sync` | Client $\leftrightarrow$ Server | `{ roomId, fileId, update }` | Requests and returns initial Yjs binary state |
| `document:update` | Client $\leftrightarrow$ Server | `{ roomId, fileId, update }` | CRDT binary delta update broadcast |
| `presence:update` | Client $\leftrightarrow$ Server | `{ roomId, fileId, cursor, selection }` | Cursors and selection awareness update |
| `chat:send` | Client $\rightarrow$ Server | `{ roomId, content }` | Submits chat message |
| `chat:message` | Server $\rightarrow$ Broadcast | `Message` object | Broadcasts chat message to room |
| `execution:status` | Client $\leftrightarrow$ Server | `{ roomId, status, language }` | Notifies peers that code execution is running |

---

## 🔒 Security Architecture

1. **Password Protection:** Passwords hashed with `bcryptjs` using a salt work factor of 10. Plaintext passwords are never stored or logged.
2. **JWT Authentication:** Strict token verification on every REST endpoint and during the initial Socket.IO handshake. Client-supplied IDs are never trusted.
3. **Role Enforcement:** Server verifies permissions (`owner`, `editor`, `viewer`) on both REST routes and real-time socket events. Viewers cannot emit `document:update` or mutate files.
4. **Sandboxed Code Execution:** Code is submitted to an external execution engine (Judge0) with strict CPU, wall-time, and memory limits. Arbitrary code is never executed via `eval` or unsandboxed child processes on the host.
5. **Rate Limiting & Headers:** Helmet protection against common web vulnerabilities, CORS whitelist with dynamic LAN resolution, and Express rate limiting on auth and code execution endpoints.
6. **Input Validation:** Zod schemas validate every API payload before controllers execute.

---

## 💻 Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Enter` / `Cmd + Enter` | Compile & Run active file |
| `Esc` | Close open modal dialogs |
| `Enter` (in chat) | Send message |
| `Shift + Enter` (in chat) | Insert newline |

---

## 📄 License
MIT License. CodeSync is open-source and free for educational and collaborative development use.

