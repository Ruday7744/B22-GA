const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.env.PORT || 3000);
const dataFile = process.env.DATA_FILE || path.join(__dirname, "data", "tasks.json");

const defaultTasks = [
  { id: 1, title: "Review project proposal", meta: "Team workspace", project: "Work", due: "9:30 AM", done: true },
  { id: 2, title: "Plan weekly meals", meta: "Grocery & recipes", project: "Personal", due: "11:00 AM", done: true },
  { id: 3, title: "Finish dashboard wireframes", meta: "Design sprint", project: "Work", due: "1:30 PM", done: false, urgent: true },
  { id: 4, title: "Morning workout", meta: "30 minute routine", project: "Health", due: "4:00 PM", done: true },
  { id: 5, title: "Call with Alex", meta: "Discuss campaign", project: "Personal", due: "5:30 PM", done: false },
  { id: 6, title: "Read 20 pages", meta: "Before bedtime", project: "Personal", due: "9:00 PM", done: true }
];

fs.mkdirSync(path.dirname(dataFile), { recursive: true });
if (!fs.existsSync(dataFile)) {
  fs.writeFileSync(dataFile, JSON.stringify(defaultTasks, null, 2));
}

function readTasks() {
  return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

function writeTasks(tasks) {
  fs.writeFileSync(dataFile, JSON.stringify(tasks, null, 2));
}

function send(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS"
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request is too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});

  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { status: "ok" });
  }

  if (req.method === "GET" && url.pathname === "/api/tasks") {
    return send(res, 200, readTasks());
  }

  if (req.method === "POST" && url.pathname === "/api/tasks") {
    try {
      const body = await readJson(req);
      if (!body.title || !body.title.trim()) return send(res, 400, { error: "Title is required" });
      const tasks = readTasks();
      const task = {
        id: Date.now(),
        title: body.title.trim(),
        meta: body.meta || "Added today",
        project: body.project || "Personal",
        due: body.due || "Today",
        done: Boolean(body.done),
        urgent: Boolean(body.urgent)
      };
      tasks.unshift(task);
      writeTasks(tasks);
      return send(res, 201, task);
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }

  const taskMatch = url.pathname.match(/^\/api\/tasks\/(\d+)$/);
  if (taskMatch) {
    const id = Number(taskMatch[1]);
    const tasks = readTasks();
    const index = tasks.findIndex(task => task.id === id);
    if (index === -1) return send(res, 404, { error: "Task not found" });

    if (req.method === "PATCH") {
      try {
        const changes = await readJson(req);
        tasks[index] = { ...tasks[index], ...changes, id: tasks[index].id };
        writeTasks(tasks);
        return send(res, 200, tasks[index]);
      } catch (error) {
        return send(res, 400, { error: error.message });
      }
    }

    if (req.method === "DELETE") {
      const removed = tasks.splice(index, 1)[0];
      writeTasks(tasks);
      return send(res, 200, removed);
    }
  }

  send(res, 404, { error: "Not found" });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Neel Task API listening on port ${port}`);
});
