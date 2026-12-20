const DURATIONS = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
const MODE_LABELS = {
  focus: ["Start focus", "Ready to focus", "Focus in progress"],
  short: ["Start break", "Ready for a break", "Break in progress"],
  long: ["Start break", "Ready for a long break", "Long break in progress"]
};

const state = {
  mode: "focus",
  remaining: DURATIONS.focus,
  running: false,
  intervalId: null,
  sessions: Number(localStorage.getItem("focusSessions") || 0),
  tasks: JSON.parse(localStorage.getItem("focusTasks") || "[]")
};

const timeDisplay = document.querySelector("#timeDisplay");
const timerLabel = document.querySelector("#timerLabel");
const startButton = document.querySelector("#startButton");
const resetButton = document.querySelector("#resetButton");
const progressValue = document.querySelector(".progress-value");
const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const taskCount = document.querySelector("#taskCount");
const sessionCount = document.querySelector("#sessionCount");

const circumference = 2 * Math.PI * 108;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function renderTimer() {
  timeDisplay.textContent = formatTime(state.remaining);
  document.title = `${formatTime(state.remaining)} - Focus Tracker`;
  const elapsedRatio = state.remaining / DURATIONS[state.mode];
  progressValue.style.strokeDashoffset = String(circumference * (1 - elapsedRatio));
  startButton.textContent = state.running ? "Pause" : MODE_LABELS[state.mode][0];
  timerLabel.textContent = state.running
    ? MODE_LABELS[state.mode][2]
    : MODE_LABELS[state.mode][1];
}

function finishSession() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  if (state.mode === "focus") {
    state.sessions += 1;
    localStorage.setItem("focusSessions", String(state.sessions));
  }
  renderSessionCount();
  renderTimer();
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(state.mode === "focus" ? "Focus session complete" : "Break complete");
  }
}

function startTimer() {
  if (state.running) {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.running = false;
    renderTimer();
    return;
  }

  state.running = true;
  state.intervalId = setInterval(() => {
    state.remaining -= 1;
    if (state.remaining <= 0) {
      state.remaining = 0;
      renderTimer();
      finishSession();
      return;
    }
    renderTimer();
  }, 1000);
  renderTimer();
}

function resetTimer() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  state.remaining = DURATIONS[state.mode];
  renderTimer();
}

function setMode(mode) {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  state.mode = mode;
  state.remaining = DURATIONS[mode];
  document.querySelectorAll(".mode-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  renderTimer();
}

function saveTasks() {
  localStorage.setItem("focusTasks", JSON.stringify(state.tasks));
}

function renderTasks() {
  taskList.replaceChildren();
  state.tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const check = document.createElement("button");
    check.type = "button";
    check.className = "task-check";
    check.setAttribute("aria-label", task.completed ? "Mark task incomplete" : "Complete task");
    check.addEventListener("click", () => {
      task.completed = !task.completed;
      saveTasks();
      renderTasks();
    });

    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.name;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "task-delete";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${task.name}`);
    remove.addEventListener("click", () => {
      state.tasks = state.tasks.filter((candidate) => candidate.id !== task.id);
      saveTasks();
      renderTasks();
    });

    item.append(check, name, remove);
    taskList.append(item);
  });

  const count = state.tasks.length;
  taskCount.textContent = `${count} ${count === 1 ? "task" : "tasks"}`;
}

function renderSessionCount() {
  sessionCount.textContent = `${state.sessions} ${state.sessions === 1 ? "session" : "sessions"} completed`;
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = taskInput.value.trim();
  if (!name) return;
  state.tasks.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    completed: false
  });
  taskInput.value = "";
  saveTasks();
  renderTasks();
});

startButton.addEventListener("click", startTimer);
resetButton.addEventListener("click", resetTimer);

document.querySelectorAll(".mode-button").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

document.querySelector("#themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("focusTheme", document.body.classList.contains("dark") ? "dark" : "light");
});

if (localStorage.getItem("focusTheme") === "dark") {
  document.body.classList.add("dark");
}

if ("Notification" in window && Notification.permission === "default") {
  Notification.requestPermission().catch(() => {});
}

renderTimer();
renderTasks();
renderSessionCount();
