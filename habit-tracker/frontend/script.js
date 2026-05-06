/* ════════════════════════════════════════════════════════
   HABIT TRACKER — script.js
   ════════════════════════════════════════════════════════ */

const API = ''; // same origin — backend serves frontend

// ─── HABITS CONFIG ────────────────────────────────────────
const HABITS = [
  { name: 'Drinking water in morning', emoji: '💧' },
  { name: 'Hair Care',                  emoji: '✨' },
  { name: 'Learn new things (skills)',  emoji: '📚' },
  { name: "Don't depend",               emoji: '💪' },
  { name: 'Reduce over explain',        emoji: '🤫' },
  { name: 'Avoid Junk (in limit)',      emoji: '🥗' },
  { name: "Don't spend >₹100/week",    emoji: '💰' },
  { name: 'Reduce Screen Time (>45m)', emoji: '📵' },
  { name: 'Write Diary',               emoji: '📓' },
  { name: 'Learn from AI tools',       emoji: '🤖' },
  { name: 'Worship God',               emoji: '🙏' },
  { name: 'Do Simplilearn Course',     emoji: '🎓' },
];

// Week: Mon(0) → Sun(6)
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TOTAL_CELLS = HABITS.length * DAYS.length; // 84

// ─── STATE ────────────────────────────────────────────────
let state = {
  weekKey: '',        // "YYYY-MM-DD" = Monday of the week
  currentWeekKey: '', // today's week — used to cap forward nav
  checked: Array.from({ length: HABITS.length }, () => new Array(7).fill(false)),
};

let donutChart = null;
let barChart   = null;

// ─── WEEK KEY HELPERS (Mon-based, stored as "YYYY-MM-DD" of Monday) ──────────

/** Return local date as UTC-safe Date at midnight */
function localMidnight(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Get the Monday of the week containing `date` (local time) */
function getMondayOf(date = new Date()) {
  const d = localMidnight(date);
  const day = d.getDay(); // 0=Sun,1=Mon,...,6=Sat
  const diff = (day === 0) ? -6 : 1 - day; // shift so Monday=0
  d.setDate(d.getDate() + diff);
  return d;
}

/** Format a Date as "YYYY-MM-DD" */
function dateToKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse "YYYY-MM-DD" back to a local midnight Date */
function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Get week key (Monday date string) for the week containing `date` */
function getWeekKey(date = new Date()) {
  return dateToKey(getMondayOf(date));
}

/** Format week label: "Mon 28 Apr – Sun 4 May" */
function formatWeekLabel(weekKey) {
  const mon = keyToDate(weekKey);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${fmt(mon)} – ${fmt(sun)}`;
}

/** Shift a week key by `delta` weeks */
function offsetWeek(weekKey, delta) {
  const d = keyToDate(weekKey);
  d.setDate(d.getDate() + delta * 7);
  return dateToKey(d); // already a Monday
}

/** Get the date label for each column header (e.g. "Mon 28") */
function getDayLabels(weekKey) {
  const mon = keyToDate(weekKey);
  return DAYS.map((dayName, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return `${dayName}\n${d.getDate()}`;
  });
}

// ─── BUILD TABLE ──────────────────────────────────────────
function buildTable() {
  const tbody = document.getElementById('habitBody');
  tbody.innerHTML = '';

  HABITS.forEach((h, hi) => {
    const tr = document.createElement('tr');

    // habit name cell
    const tdName = document.createElement('td');
    tdName.innerHTML = `<div class="habit-name"><span class="habit-emoji">${h.emoji}</span>${h.name}</div>`;
    tr.appendChild(tdName);

    // day cells
    DAYS.forEach((_, di) => {
      const td = document.createElement('td');
      td.innerHTML = `
        <label class="cb-wrap">
          <input type="checkbox" data-hi="${hi}" data-di="${di}" />
          <span class="cb-box">✓</span>
        </label>`;
      tr.appendChild(td);
    });

    // row % cell
    const tdPct = document.createElement('td');
    tdPct.innerHTML = `<span class="row-pct" id="rowPct${hi}">0%</span>`;
    tr.appendChild(tdPct);

    tbody.appendChild(tr);
  });

  // attach events
  document.querySelectorAll('#habitBody input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', onCheckboxChange);
  });
}

/** Update the thead day columns with date numbers for current week */
function updateTableHeaders(weekKey) {
  const mon = keyToDate(weekKey);
  const thead = document.querySelector('#habitTable thead tr');
  // th[1] to th[7] are the day columns
  DAYS.forEach((dayName, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const th = thead.children[i + 1];
    if (th) {
      th.innerHTML = `${dayName}<br><span style="font-size:.7rem;font-weight:400;color:#c09ab0">${d.getDate()}</span>`;
    }
  });
}

// ─── SYNC STATE → DOM ─────────────────────────────────────
function applyStateToDOM() {
  document.querySelectorAll('#habitBody input[type="checkbox"]').forEach(cb => {
    const hi = +cb.dataset.hi, di = +cb.dataset.di;
    cb.checked = state.checked[hi][di];
  });
  updateStats();
}

// ─── CHECKBOX CHANGE ──────────────────────────────────────
async function onCheckboxChange(e) {
  const hi = +e.target.dataset.hi;
  const di = +e.target.dataset.di;
  const checked = e.target.checked;

  state.checked[hi][di] = checked;
  updateStats();

  try {
    const res = await fetch(`${API}/api/habits/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weekKey: state.weekKey, habitIndex: hi, dayIndex: di, checked }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    showToast(checked ? '✅ Saved!' : '⬜ Unchecked');
  } catch (err) {
    // rollback
    state.checked[hi][di] = !checked;
    e.target.checked = !checked;
    updateStats();
    showToast('❌ Save failed — check server');
    console.error(err);
  }
}

// ─── LOAD WEEK DATA ───────────────────────────────────────
async function loadWeek(weekKey) {
  state.weekKey = weekKey;
  state.checked = Array.from({ length: HABITS.length }, () => new Array(7).fill(false));

  document.getElementById('weekLabel').textContent = formatWeekLabel(weekKey);
  updateTableHeaders(weekKey);

  // Disable/enable next button — don't allow going beyond current week
  const isCurrentWeek = (weekKey === state.currentWeekKey);
  document.getElementById('nextWeek').disabled = isCurrentWeek;
  document.getElementById('nextWeek').style.opacity = isCurrentWeek ? '0.35' : '1';

  try {
    const res = await fetch(`${API}/api/habits?week=${weekKey}`);
    const data = await res.json();
    if (data.records) {
      data.records.forEach(r => {
        if (r.checked) state.checked[r.habitIndex][r.dayIndex] = true;
      });
    }
  } catch (err) {
    showToast('⚠️ Could not reach server — offline mode');
    console.error(err);
  }

  applyStateToDOM();
}

// ─── STATS & CHARTS ───────────────────────────────────────
function updateStats() {
  let done = 0;
  const rowDone  = new Array(HABITS.length).fill(0);
  const colDone  = new Array(7).fill(0);

  for (let hi = 0; hi < HABITS.length; hi++) {
    for (let di = 0; di < 7; di++) {
      if (state.checked[hi][di]) {
        done++; rowDone[hi]++; colDone[di]++;
      }
    }
  }

  const pending = TOTAL_CELLS - done;
  const pct = Math.round((done / TOTAL_CELLS) * 100);

  // stat cards
  document.getElementById('statDone').textContent    = done;
  document.getElementById('statPending').textContent = pending;
  document.getElementById('statPct').textContent     = `${pct}%`;

  // row percentages
  HABITS.forEach((_, hi) => {
    const p = Math.round((rowDone[hi] / 7) * 100);
    const el = document.getElementById(`rowPct${hi}`);
    if (el) {
      el.textContent = `${p}%`;
      el.className = 'row-pct ' + (p >= 80 ? 'high' : p >= 50 ? 'med' : 'low');
    }
  });

  // column footers
  for (let di = 0; di < 7; di++) {
    const cp = Math.round((colDone[di] / HABITS.length) * 100);
    const dp = document.getElementById(`dayPct${di}`);
    const dd = document.getElementById(`dayDone${di}`);
    const dn = document.getElementById(`dayNot${di}`);
    if (dp) dp.textContent = `${cp}%`;
    if (dd) dd.textContent = colDone[di];
    if (dn) dn.textContent = HABITS.length - colDone[di];
  }

  // best & worst habit
  const maxRow = Math.max(...rowDone);
  const minRow = Math.min(...rowDone);
  const bestHi  = rowDone.indexOf(maxRow);
  const worstHi = rowDone.indexOf(minRow);

  document.getElementById('statStreak').textContent  = HABITS[bestHi].emoji;
  document.getElementById('insBest').textContent     = HABITS[bestHi].name;
  document.getElementById('insLag').textContent      = HABITS[worstHi].name;
  document.getElementById('insAvg').textContent      = `${pct}%`;
  document.getElementById('donutPct').textContent    = `${pct}%`;

  // motivation
  const msgs = [
    { min: 0,  max: 20,  msg: "Every journey starts with a single step. You've got this! 🌱" },
    { min: 20, max: 40,  msg: "Good start! A little consistency goes a long way. Keep it up! 🌟" },
    { min: 40, max: 60,  msg: "Halfway there! You're building real momentum. Stay focused! 💫" },
    { min: 60, max: 80,  msg: "Impressive! Your dedication is showing. Push to the finish! 🔥" },
    { min: 80, max: 101, msg: "Outstanding! You're crushing your goals. Absolute legend! 🏆🎉" },
  ];
  const m = msgs.find(x => pct >= x.min && pct < x.max);
  document.getElementById('motivationMsg').textContent = m?.msg || '';

  updateCharts(done, pending, rowDone);
}

// ─── CHARTS ───────────────────────────────────────────────
function updateCharts(done, pending, rowDone) {
  // Doughnut
  const donutCtx = document.getElementById('donutChart').getContext('2d');
  if (donutChart) {
    donutChart.data.datasets[0].data = [done, pending];
    donutChart.update();
  } else {
    donutChart = new Chart(donutCtx, {
      type: 'doughnut',
      data: {
        labels: ['Done', 'Pending'],
        datasets: [{
          data: [done, pending],
          backgroundColor: ['#ff4081', '#ffd6e7'],
          borderWidth: 0,
          hoverOffset: 6,
        }],
      },
      options: {
        cutout: '70%',
        plugins: { legend: { display: false }, tooltip: { enabled: true } },
        animation: { animateRotate: true, duration: 600 },
      },
    });
  }

  // Bar — per habit
  const barCtx = document.getElementById('barChart').getContext('2d');
  const barPcts = rowDone.map(d => Math.round((d / 7) * 100));
  const barColors = barPcts.map(p =>
    p >= 80 ? '#34c77b' : p >= 50 ? '#3b9eff' : p >= 20 ? '#ff4081' : '#ffadc9'
  );
  const shortNames = HABITS.map(h => h.emoji);

  if (barChart) {
    barChart.data.datasets[0].data = barPcts;
    barChart.data.datasets[0].backgroundColor = barColors;
    barChart.update();
  } else {
    barChart = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: shortNames,
        datasets: [{
          label: '% done',
          data: barPcts,
          backgroundColor: barColors,
          borderRadius: 8,
          borderSkipped: false,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false }, tooltip: {
          callbacks: {
            title: ctx => HABITS[ctx[0].dataIndex].name,
            label: ctx => ` ${ctx.raw}% done`,
          }
        }},
        scales: {
          y: {
            min: 0, max: 100,
            ticks: { callback: v => `${v}%`, font: { size: 10 } },
            grid: { color: '#f0e0ea' },
          },
          x: { grid: { display: false }, ticks: { font: { size: 14 } } },
        },
        animation: { duration: 400 },
      },
    });
  }
}

// ─── TOAST ────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2000);
}

// ─── WEEK NAV ─────────────────────────────────────────────
document.getElementById('prevWeek').addEventListener('click', () => {
  loadWeek(offsetWeek(state.weekKey, -1));
});
document.getElementById('nextWeek').addEventListener('click', () => {
  // Never go past current week
  const next = offsetWeek(state.weekKey, +1);
  if (next <= state.currentWeekKey) loadWeek(next);
});

// ─── INIT ─────────────────────────────────────────────────
async function init() {
  buildTable();

  // Compute current week key locally (Mon-based YYYY-MM-DD)
  const weekKey = getWeekKey();
  state.currentWeekKey = weekKey;

  await loadWeek(weekKey);
}

init();
