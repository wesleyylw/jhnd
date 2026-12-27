const defaults = [
  { id: "water", name: "Drink a glass of water", done: false },
  { id: "window", name: "Look out the window for 1 minute", done: false },
  { id: "stretch", name: "Unclench your shoulders", done: false }
];

const prompts = [
  "What feels lighter than it did yesterday?",
  "What is one good thing you noticed?",
  "What do you have enough of today?",
  "What can wait until tomorrow?"
];

const todayKey = new Date().toISOString().slice(0, 10);
let state = JSON.parse(localStorage.getItem("tiny-rituals") || "null");
if (!state || state.date !== todayKey) {
  state = { date: todayKey, rituals: defaults.map(r => ({ ...r, done: false })), history: state?.history || {}, reflection: "" };
}

const list = document.getElementById("ritualList");
const addForm = document.getElementById("addForm");
const ritualInput = document.getElementById("ritualInput");

function save() {
  localStorage.setItem("tiny-rituals", JSON.stringify(state));
  document.getElementById("savedStatus").textContent = "Saved locally";
}

function render() {
  list.innerHTML = "";
  state.rituals.forEach((ritual, index) => {
    const row = document.createElement("div");
    row.className = "ritual" + (ritual.done ? " done" : "");
    row.innerHTML = `
      <button class="check" aria-label="${ritual.done ? "Mark incomplete" : "Mark complete"}">${ritual.done ? "✓" : ""}</button>
      <span class="ritual-name"></span>
      <button class="remove" aria-label="Remove ritual">×</button>`;
    row.querySelector(".ritual-name").textContent = ritual.name;
    row.querySelector(".check").addEventListener("click", () => {
      ritual.done = !ritual.done;
      if (ritual.done) showToast("One small thing, done.");
      save();
      render();
    });
    row.querySelector(".remove").addEventListener("click", () => {
      state.rituals.splice(index, 1);
      save();
      render();
    });
    list.appendChild(row);
  });

  const done = state.rituals.filter(r => r.done).length;
  document.getElementById("doneCount").textContent = done;
  document.getElementById("totalCount").textContent = state.rituals.length;
  document.getElementById("progressFill").style.width = state.rituals.length ? `${done / state.rituals.length * 100}%` : "0%";
  if (done === state.rituals.length && state.rituals.length) state.history[todayKey] = true;
  renderWeek();
  save();
}

function renderWeek() {
  const week = document.getElementById("week");
  week.innerHTML = "";
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - mondayOffset + i);
    const key = d.toISOString().slice(0, 10);
    const day = document.createElement("div");
    day.className = "day" + (state.history[key] ? " done" : "") + (key === todayKey ? " today" : "");
    day.innerHTML = `<span>${["M","T","W","T","F","S","S"][i]}</span><span class="day-dot"></span>`;
    week.appendChild(day);
  }
  const streak = calculateStreak();
  document.getElementById("streakCount").textContent = `${streak} day streak`;
  document.getElementById("streakMessage").textContent = streak ? "Consistency has a quiet kind of magic." : "A fresh start is a good start.";
}

function calculateStreak() {
  let streak = 0;
  const d = new Date();
  while (true) {
    const key = d.toISOString().slice(0, 10);
    if (!state.history[key]) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

document.getElementById("addButton").addEventListener("click", () => {
  addForm.hidden = !addForm.hidden;
  if (!addForm.hidden) ritualInput.focus();
});

addForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = ritualInput.value.trim();
  if (!name) return;
  state.rituals.push({ id: Date.now().toString(), name, done: false });
  ritualInput.value = "";
  addForm.hidden = true;
  save();
  render();
});

const reflection = document.getElementById("reflection");
reflection.value = state.reflection || "";
reflection.addEventListener("input", () => {
  state.reflection = reflection.value;
  save();
});

document.getElementById("prompt").textContent = prompts[new Date().getDate() % prompts.length];
document.getElementById("dateLabel").textContent = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase();

document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("evening");
  document.getElementById("themeButton").textContent = document.body.classList.contains("evening") ? "☀" : "☾";
});

render();