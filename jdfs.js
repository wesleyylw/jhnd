const defaults = [
  { id: "water", name: "Drink a glass of water", category: "Body", done: false },
  { id: "window", name: "Look out the window for 1 minute", category: "Mind", done: false },
  { id: "stretch", name: "Unclench your shoulders", category: "Body", done: false }
];

const prompts = [
  "What feels lighter than it did yesterday?",
  "What is one good thing you noticed?",
  "What do you have enough of today?",
  "What can wait until tomorrow?"
];

const quotes = [
  "The little things? The little moments? They aren’t little.",
  "You do not have to see the whole staircase, just take the first step.",
  "There is no season such delight can bring as summer, autumn, winter, and spring.",
  "Attention is the beginning of devotion.",
  "Almost everything will work again if you unplug it for a few minutes."
];

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const todayKey = localDateKey();
let state;
try {
  state = JSON.parse(localStorage.getItem("tiny-rituals"));
} catch {
  state = null;
}

if (!state || state.date !== todayKey) {
  state = {
    date: todayKey,
    rituals: defaults.map(r => ({ ...r, done: false })),
    history: state?.history || {},
    reflection: "",
    mood: ""
  };
}
state.history ||= {};
state.rituals.forEach(r => { r.category ||= "Mind"; });

let activeFilter = "all";
let timerSeconds = 300;
let timerId = null;

const list = document.getElementById("ritualList");
const addForm = document.getElementById("addForm");
const ritualInput = document.getElementById("ritualInput");

function save() {
  localStorage.setItem("tiny-rituals", JSON.stringify(state));
  document.getElementById("savedStatus").textContent = "Saved locally";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function completeStatus() {
  const done = state.rituals.filter(r => r.done).length;
  if (state.rituals.length && done === state.rituals.length) state.history[todayKey] = true;
  else delete state.history[todayKey];
  return done;
}

function render() {
  list.innerHTML = "";
  const visible = state.rituals.filter(r => activeFilter === "all" || (activeFilter === "done" ? r.done : !r.done));
  visible.forEach(ritual => {
    const row = document.createElement("div");
    row.className = "ritual" + (ritual.done ? " done" : "");
    row.innerHTML = `
      <button class="check" aria-label="${ritual.done ? "Mark incomplete" : "Mark complete"}">${ritual.done ? "✓" : ""}</button>
      <span class="ritual-name"></span>
      <span class="category"></span>
      <button class="remove" aria-label="Remove ritual">×</button>`;
    row.querySelector(".ritual-name").textContent = ritual.name;
    row.querySelector(".category").textContent = ritual.category;
    row.querySelector(".check").addEventListener("click", () => {
      ritual.done = !ritual.done;
      if (ritual.done) showToast("One small thing, done.");
      render();
    });
    row.querySelector(".remove").addEventListener("click", () => {
      state.rituals = state.rituals.filter(r => r.id !== ritual.id);
      render();
    });
    list.appendChild(row);
  });

  const done = completeStatus();
  document.getElementById("doneCount").textContent = done;
  document.getElementById("totalCount").textContent = state.rituals.length;
  document.getElementById("progressFill").style.width = state.rituals.length ? `${done / state.rituals.length * 100}%` : "0%";
  document.getElementById("statDone").textContent = done;
  renderWeek();
  renderCalendar();
  updateStats();
  save();
}

function calculateStreak() {
  let streak = 0;
  const d = new Date();
  while (state.history[localDateKey(d)]) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function renderWeek() {
  const week = document.getElementById("week");
  week.innerHTML = "";
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - mondayOffset + i);
    const key = localDateKey(d);
    const day = document.createElement("div");
    day.className = "day" + (state.history[key] ? " done" : "") + (key === todayKey ? " today" : "");
    day.innerHTML = `<span>${["M","T","W","T","F","S","S"][i]}</span><span class="day-dot"></span>`;
    week.appendChild(day);
  }
  const streak = calculateStreak();
  document.getElementById("streakCount").textContent = `${streak} day streak`;
  document.getElementById("streakMessage").textContent = streak ? "Consistency has a quiet kind of magic." : "A fresh start is a good start.";
  document.getElementById("statStreak").textContent = streak;
}

function renderCalendar() {
  const calendar = document.getElementById("calendar");
  calendar.innerHTML = "";
  const now = new Date();
  let complete = 0;
  for (let i = 27; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = localDateKey(d);
    const done = Boolean(state.history[key]);
    if (done) complete++;
    const cell = document.createElement("div");
    cell.className = "calendar-day" + (done ? " done" : "") + (key === todayKey ? " today" : "");
    cell.title = `${d.toLocaleDateString()}${done ? " — complete" : ""}`;
    calendar.appendChild(cell);
  }
  document.getElementById("completeDays").textContent = `${complete} complete days`;
  document.getElementById("statTotal").textContent = Object.values(state.history).filter(Boolean).length;
}

function updateStats() {
  document.getElementById("statDone").textContent = state.rituals.filter(r => r.done).length;
  document.getElementById("statTotal").textContent = Object.values(state.history).filter(Boolean).length;
}

document.getElementById("addButton").addEventListener("click", () => {
  addForm.hidden = !addForm.hidden;
  if (!addForm.hidden) ritualInput.focus();
});

addForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = ritualInput.value.trim();
  if (!name) return;
  state.rituals.push({ id: Date.now().toString(), name, category: document.getElementById("ritualCategory").value, done: false });
  ritualInput.value = "";
  addForm.hidden = true;
  render();
});

document.getElementById("ritualFilters").addEventListener("click", event => {
  if (!event.target.dataset.filter) return;
  activeFilter = event.target.dataset.filter;
  document.querySelectorAll("#ritualFilters button").forEach(button => button.classList.toggle("active", button === event.target));
  render();
});

const reflection = document.getElementById("reflection");
reflection.value = state.reflection || "";
reflection.addEventListener("input", () => {
  state.reflection = reflection.value;
  save();
});

document.querySelectorAll("#moods button").forEach(button => {
  button.classList.toggle("active", button.dataset.mood === state.mood);
  button.addEventListener("click", () => {
    state.mood = button.dataset.mood;
    document.querySelectorAll("#moods button").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    showToast("Mood saved.");
    save();
  });
});

document.getElementById("prompt").textContent = prompts[new Date().getDate() % prompts.length];
document.getElementById("dateLabel").textContent = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase();

const savedTheme = localStorage.getItem("tiny-rituals-theme");
if (savedTheme === "evening") document.body.classList.add("evening");
document.getElementById("themeButton").textContent = document.body.classList.contains("evening") ? "☀" : "☾";
document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("evening");
  const evening = document.body.classList.contains("evening");
  localStorage.setItem("tiny-rituals-theme", evening ? "evening" : "day");
  document.getElementById("themeButton").textContent = evening ? "☀" : "☾";
});

function updateTimer() {
  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;
  document.getElementById("timer").textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

document.getElementById("timerButton").addEventListener("click", event => {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
    event.target.textContent = "Resume";
    return;
  }
  event.target.textContent = "Pause";
  timerId = setInterval(() => {
    timerSeconds--;
    updateTimer();
    if (timerSeconds <= 0) {
      clearInterval(timerId);
      timerId = null;
      event.target.textContent = "Start";
      showToast("Five quiet minutes, complete.");
    }
  }, 1000);
});

document.getElementById("timerReset").addEventListener("click", () => {
  clearInterval(timerId);
  timerId = null;
  timerSeconds = 300;
  document.getElementById("timerButton").textContent = "Start";
  updateTimer();
});

let quoteIndex = new Date().getDate() % quotes.length;
document.getElementById("dailyQuote").textContent = `“${quotes[quoteIndex]}”`;
document.getElementById("newQuote").addEventListener("click", () => {
  quoteIndex = (quoteIndex + 1) % quotes.length;
  document.getElementById("dailyQuote").textContent = `“${quotes[quoteIndex]}”`;
});

const statsPanel = document.getElementById("statsPanel");
document.getElementById("statsButton").addEventListener("click", () => {
  updateStats();
  statsPanel.classList.add("open");
  statsPanel.setAttribute("aria-hidden", "false");
});
document.getElementById("closeStats").addEventListener("click", () => {
  statsPanel.classList.remove("open");
  statsPanel.setAttribute("aria-hidden", "true");
});

render();
updateTimer();
