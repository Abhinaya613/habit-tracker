const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/habittracker';

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── MongoDB Connection ───────────────────────────────────────────────────────
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ─── Schema & Model ───────────────────────────────────────────────────────────
const habitCheckSchema = new mongoose.Schema({
  weekKey: { type: String, required: true },   // e.g. "2025-W01"
  habitIndex: { type: Number, required: true }, // 0–9
  dayIndex: { type: Number, required: true },   // 0–6 (Sat–Fri)
  checked: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now }
});

// Compound unique index so each cell is stored once
habitCheckSchema.index({ weekKey: 1, habitIndex: 1, dayIndex: 1 }, { unique: true });

const HabitCheck = mongoose.model('HabitCheck', habitCheckSchema);

// ─── Helper: get Monday-based week key (YYYY-MM-DD of Monday) ────────────────
function getWeekKey(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun, 1=Mon...
  const diff = (day === 0) ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /api/habits?week=2025-W01  (defaults to current week)
app.get('/api/habits', async (req, res) => {
  try {
    const weekKey = req.query.week || getWeekKey();
    const records = await HabitCheck.find({ weekKey });
    res.json({ success: true, weekKey, records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/habits/toggle  — upsert a single cell
app.post('/api/habits/toggle', async (req, res) => {
  try {
    const { weekKey, habitIndex, dayIndex, checked } = req.body;
    if (weekKey === undefined || habitIndex === undefined || dayIndex === undefined) {
      return res.status(400).json({ success: false, message: 'Missing fields' });
    }

    const record = await HabitCheck.findOneAndUpdate(
      { weekKey, habitIndex, dayIndex },
      { checked, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json({ success: true, record });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/habits/weeks  — list all weeks that have data
app.get('/api/habits/weeks', async (req, res) => {
  try {
    const weeks = await HabitCheck.distinct('weekKey');
    weeks.sort().reverse();
    res.json({ success: true, weeks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET current week key
app.get('/api/current-week', (req, res) => {
  res.json({ weekKey: getWeekKey() });
});

// Fallback — serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Habit Tracker running at http://localhost:${PORT}`);
});
