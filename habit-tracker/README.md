# 🌸 My Habit Tracker

A beautiful, full-stack weekly habit tracker with **permanent MongoDB storage** — ticks stay saved even after refresh or closing the browser.

---

## 📁 Folder Structure

```
habit-tracker/
├── frontend/
│   ├── index.html       ← Main dashboard UI
│   ├── style.css        ← Soft pastel dashboard styles
│   └── script.js        ← App logic, API calls, charts
│
└── backend/
    ├── server.js        ← Express API + MongoDB connection
    └── package.json     ← Dependencies
```

---

## ⚙️ Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/try/download/community) running locally **OR** a free [MongoDB Atlas](https://cloud.mongodb.com/) cluster

---

## 🚀 Setup & Run

### 1. Install dependencies

```bash
cd habit-tracker/backend
npm install
```

### 2. Configure MongoDB

**Option A — Local MongoDB (default)**
Make sure MongoDB is running on your machine:
```bash
mongod --dbpath /your/data/path
```
The app connects to `mongodb://localhost:27017/habittracker` by default.

**Option B — MongoDB Atlas (cloud)**
Set the environment variable before starting:
```bash
export MONGO_URI="mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/habittracker?retryWrites=true&w=majority"
```

### 3. Start the server

```bash
cd habit-tracker/backend
node server.js
```

You should see:
```
✅ MongoDB connected successfully
🚀 Habit Tracker running at http://localhost:3000
```

### 4. Open the app

Visit **http://localhost:3000** in your browser.

---

## 🌟 Features

| Feature | Detail |
|---|---|
| ✅ Permanent storage | MongoDB saves every checkbox tick |
| 📅 Weekly navigation | Browse past and future weeks |
| 📊 Doughnut chart | Live weekly completion % |
| 📈 Bar chart | Per-habit progress breakdown |
| 🏆 Insights | Best habit, needs-work habit, motivational message |
| 📱 Responsive | Works on desktop and mobile |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/habits?week=YYYY-Wnn` | Fetch all checks for a week |
| POST | `/api/habits/toggle` | Save/update a single checkbox |
| GET | `/api/current-week` | Get current ISO week key |
| GET | `/api/habits/weeks` | List all weeks with data |

---

## 🎨 Habits Tracked

1. 💧 Drinking water in morning
2. ✨ Hair Care
3. 📚 Learn new things (skills)
4. 💪 Don't depend
5. 🤫 Reduce over explain
6. 🥗 Avoid Junk (in limit)
7. 💰 Don't spend >₹100/week
8. 📵 Reduce Screen Time (>45 min)
9. 📓 Write Diary
10. 🤖 Learn from AI tools
