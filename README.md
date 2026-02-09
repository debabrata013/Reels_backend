# 🎥 Glausco Backend (Reels Platform)

A high-performance, scalable Node.js backend for a personalized short-video platform. Features a smart recommendation engine, real-time user context updates, and infinite scrolling.

##  Key Features

### Smart Feed & Personalization
- **Hybrid Recommendation Engine**: Combines **Recency**, **Popularity**, and **User Affinity**.
- **Context-Aware**: Updates user preferences (categories, tags) in real-time based on interactions.
- **Rewatch Strategy**: Intelligently mixes ~10% liked content to help users rediscover favorites.
- **Dynamic Randomization**: Uses a 5x Candidate Pool with scoring jitter to ensure a fresh feed on every refresh.

### ⚡ Performance & Interactivity
- **Infinite Scroll**: Cursor-based pagination for seamless content consumption.
- **Real-time Context**: Asynchronous "fire-and-forget" context updates (Likes/Views trigger instant profile re-scoring).
- **Comments System**: Full CRUD for comments with optimized database indexing.

---
## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL (v8.0+) with `mysql2` connection pooling
- **Authentication**: JWT (JSON Web Tokens)
- **File Handling**: Static file serving for video/images (scalable to S3)

---

## 📦 Installation & Setup

### 1. Prerequisites
- Node.js (v18+)
- MySQL Server running locally or in cloud

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Config
Create a `.env` file in the root directory:
```env
PORT=5001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=glausco_db
JWT_SECRET=your_super_secret_key
```

### 4. Database Setup
Run the initialization scripts to create tables and seed data:
```bash
# Initialize Schema (Users, Reels, Comments, Events, Context)
node scripts/init-db.js

# (Optional) Seed Dummy Data
node scripts/seed-data.js
```

### 5. Run Server
```bash
# Development Mode (Hot Reload)
npm run dev

# Production
npm start
```
*Server runs on `http://localhost:5001`*

---

## 📡 API Documentation

### Feed & Reels
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/feed` | Get personalized feed (supports `?cursor=` & `?limit=`) |
| `GET` | `/api/v1/reels/user/:id` | Get reels uploaded by specific user |
| `POST` | `/api/v1/reels/:id/like` | Toggle like on a reel (Triggers context update) |

### Comments
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/reels/:id/comments` | Fetch comments for a reel |
| `POST` | `/api/v1/reels/:id/comments` | Post a new comment |

### Events (Analytics)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/events` | Log user interaction (View/Skip/Share). Triggers async context rebuild. |

---

## 🧠 Feed Algorithm Logic

The `GET /feed` endpoint uses a multi-stage process to deliver content:

1.  **Candidate Selection**:
    *   **Following**: 30% of feed from users you follow.
    *   **Rewatch**: ~10% randomly selected from your "Liked" history.
    *   **Discovery**: ~60% fetched from a **Candidate Pool** (50 items) of unseen global content.

2.  **Scoring & Ranking**:
    Each candidate is scored based on:
    *   **Preference Match**: +40% (Categorises/Tags matching `user_context`)
    *   **Social Proof**: +20% (Global popularity)
    *   **Freshness**: +10% (Recency bias)
    *   **Jitter**: +15% (Random noise to ensure dynamic ordering)

3.  **Delivery**:
    The system returns the **Top N** results and a `next_cursor` for infinite scrolling.

---

## 📂 Project Structure

```
backend/
├── src/
│   ├── config/         # DB Connection & Env
│   ├── controllers/    # Request Handlers (Feed, Reel, Auth)
│   ├── services/       # Business Logic (Ranking, Context, Events)
│   ├── routes/         # Express Routes
│   ├── middlewares/    # Auth, Error Handling
│   └── database/       # SQL Schema
├── scripts/            # Database init & verification scripts
└── uploads/            # Local storage for videos (Gitignored)
```

---

## 🤝 Contributing

1.  Fork the repo
2.  Create your feature branch (`git checkout -b feature/amazing-feature`)
3.  Commit your changes (`git commit -m 'Add some amazing feature'`)
4.  Push to the branch (`git push origin feature/amazing-feature`)
5.  Open a Pull Request
