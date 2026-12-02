/* ---------- Data structures ---------- */
class ClueNode { constructor(data) { this.data = data; this.next = null; } }

class ClueList {            // Singly linked list: clues in the order found
  constructor() { this.head = null; this.size = 0; }
  add(data) {
    const n = new ClueNode(data);
    if (!this.head) this.head = n;
    else { let c = this.head; while (c.next) c = c.next; c.next = n; }
    this.size++;
  }
  remove(id) {
    let c = this.head, p = null;
    while (c) {
      if (c.data.id === id) { p ? (p.next = c.next) : (this.head = c.next); this.size--; return true; }
      p = c; c = c.next;
    }
    return false;
  }
  toArray() { const a = []; let c = this.head; while (c) { a.push(c.data); c = c.next; } return a; }
  static from(arr) { const l = new ClueList(); arr.forEach(x => l.add(x)); return l; }
}

class Queue {               // FIFO: evidence waiting for the lab
  constructor(a = []) { this.items = [...a]; }
  enqueue(x) { this.items.push(x); }
  dequeue() { return this.items.shift(); }
  isEmpty() { return this.items.length === 0; }
}

class Stack {               // LIFO: action history for undo
  constructor(a = []) { this.items = [...a]; }
  push(x) { this.items.push(x); }
  pop() { return this.items.pop(); }
  isEmpty() { return this.items.length === 0; }
}

class Graph {               // Undirected graph: suspects, witnesses, locations
  constructor(nodes, edges) {
    this.adj = new Map();
    nodes.forEach(n => this.adj.set(n.id, []));
    edges.forEach(e => { this.adj.get(e.a)?.push(e.b); this.adj.get(e.b)?.push(e.a); });
  }
  bfs(start) {
    const seen = new Set([start]), order = [], q = new Queue([start]);
    while (!q.isEmpty()) {
      const v = q.dequeue(); order.push(v);
      for (const n of this.adj.get(v) || []) if (!seen.has(n)) { seen.add(n); q.enqueue(n); }
    }
    return order;
  }
  dfs(start) {
    const seen = new Set(), order = [], s = new Stack([start]);
    while (!s.isEmpty()) {
      const v = s.pop();
      if (seen.has(v)) continue;
      seen.add(v); order.push(v);
      [...(this.adj.get(v) || [])].reverse().forEach(n => { if (!seen.has(n)) s.push(n); });
    }
    return order;
  }
}

/* ---------- State and storage ---------- */
const KEY = "digitalDetectiveCase";
const blank = () => ({ clues: [], queue: [], nodes: [], edges: [], history: [] });
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = blank(); }

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const nodeName = id => (S.nodes.find(n => n.id === id) || {}).name || "?";

function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800);
}

// Every change goes through commit(): the "before" snapshot is pushed on the history stack.
function commit(label, change) {
  const stack = new Stack(S.history);
  stack.push({ label, time: new Date().toLocaleTimeString(), snap: JSON.stringify({ clues: S.clues, queue: S.queue, nodes: S.nodes, edges: S.edges }) });
  S.history = stack.items;
  change(); save();
}

function undo() {
  const stack = new Stack(S.history);
  if (stack.isEmpty()) return toast("Nothing to undo");
  const last = stack.pop();
  S = Object.assign(S, JSON.parse(last.snap), { history: stack.items });
  save(); toast("Undid: " + last.label);
}

/* ---------- Page: Case board ---------- */
function initClues() {
  const render = () => {
    const clues = ClueList.from(S.clues).toArray();
    $("clueList").innerHTML = clues.length ? clues.map(c =>
      `<li><div><strong>${esc(c.title)}</strong><span class="tag${c.status === "analysed" ? " done" : ""}">${c.status === "analysed" ? "analysed" : esc(c.type)}</span><small>${esc(c.detail || "No details")}</small></div><button class="x" data-id="${c.id}">Remove</button></li>`).join("")
      : `<p class="empty">No clues yet. Add the first one above.</p>`;

    const waiting = clues.filter(c => c.status !== "analysed" && !S.queue.includes(c.id));
    $("queueSelect").innerHTML = waiting.length ? waiting.map(c => `<option value="${c.id}">${esc(c.title)}</option>`).join("") : `<option value="">No clues available</option>`;
    $("queueList").innerHTML = S.queue.length ? S.queue.map((id, i) => {
      const c = clues.find(x => x.id === id);
      return `<li><div><strong>${esc(c ? c.title : "Removed clue")}</strong>${i === 0 ? '<span class="tag">next</span>' : ""}</div></li>`;
    }).join("") : `<p class="empty">The lab queue is empty.</p>`;
    $("processBtn").disabled = !S.queue.length;
  };

  $("clueForm").onsubmit = e => {
    e.preventDefault();
    commit("Added clue " + $("clueTitle").value, () => S.clues.push({ id: uid(), title: $("clueTitle").value.trim(), detail: $("clueDetail").value.trim(), type: $("clueType").value, status: "new" }));
    e.target.reset(); render(); toast("Clue added");
  };
  $("clueList").onclick = e => {
    const id = e.target.dataset.id; if (!id) return;
    commit("Removed a clue", () => { const l = ClueList.from(S.clues); l.remove(id); S.clues = l.toArray(); S.queue = S.queue.filter(q => q !== id); });
    render();
  };
  $("queueForm").onsubmit = e => {
    e.preventDefault();
    const id = $("queueSelect").value; if (!id) return toast("Add a clue first");
    commit("Sent a clue to the lab", () => { const q = new Queue(S.queue); q.enqueue(id); S.queue = q.items; });
    render();
  };
  $("processBtn").onclick = () => {
    let done;
    commit("Processed evidence", () => {
      const q = new Queue(S.queue); done = q.dequeue(); S.queue = q.items;
      const c = S.clues.find(x => x.id === done); if (c) c.status = "analysed";
    });
    const c = S.clues.find(x => x.id === done);
    $("processed").textContent = c ? `Lab finished with "${c.title}".` : "";
    render();
  };
  render();
}

/* ---------- Page: Suspect network ---------- */
function initNetwork() {
  const opts = () => S.nodes.map(n => `<option value="${n.id}">${esc(n.name)}</option>`).join("") || `<option value="">Add someone first</option>`;
  const positions = () => {
    const n = S.nodes.length, p = {};
    S.nodes.forEach((v, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; p[v.id] = { x: 300 + 200 * Math.cos(a), y: 220 + 165 * Math.sin(a) }; });
    return p;
  };
  const draw = (hit = []) => {
    ["edgeA", "edgeB", "startNode"].forEach(id => { const v = $(id).value; $(id).innerHTML = opts(); if (v) $(id).value = v; });
    if (!S.nodes.length) { $("graph").innerHTML = `<text x="300" y="220" class="elabel" style="font-size:15px">Add a suspect, witness or location to begin.</text>`; return; }
    const p = positions();
    const edges = S.edges.map(e => p[e.a] && p[e.b] ? `<line class="edge" x1="${p[e.a].x}" y1="${p[e.a].y}" x2="${p[e.b].x}" y2="${p[e.b].y}"/><text class="elabel" x="${(p[e.a].x + p[e.b].x) / 2}" y="${(p[e.a].y + p[e.b].y) / 2 - 4}">${esc(e.label || "")}</text>` : "").join("");
    const nodes = S.nodes.map(n => `<g class="node ${n.type}${hit.includes(n.id) ? " hit" : ""}"><circle cx="${p[n.id].x}" cy="${p[n.id].y}" r="30"/><text x="${p[n.id].x}" y="${p[n.id].y + 4}">${esc(n.name.length > 9 ? n.name.slice(0, 8) + "…" : n.name)}</text></g>`).join("");
    $("graph").innerHTML = edges + nodes;
  };
  const trace = kind => {
    const start = $("startNode").value; if (!start) return toast("Add someone first");
    const g = new Graph(S.nodes, S.edges);
    const order = kind === "bfs" ? g.bfs(start) : g.dfs(start);
    $("order").textContent = (kind === "bfs" ? "Nearest first: " : "Following a trail: ") + order.map(nodeName).join(" → ");
    draw(); order.forEach((_, i) => setTimeout(() => draw(order.slice(0, i + 1)), 600 * (i + 1)));
  };

  $("nodeForm").onsubmit = e => {
    e.preventDefault();
    commit("Added " + $("nodeName").value + " to the map", () => S.nodes.push({ id: uid(), name: $("nodeName").value.trim(), type: $("nodeType").value }));
    e.target.reset(); draw();
  };
  $("edgeForm").onsubmit = e => {
    e.preventDefault();
    const a = $("edgeA").value, b = $("edgeB").value;
    if (!a || !b || a === b) return toast("Pick two different entries");
    if (S.edges.some(x => (x.a === a && x.b === b) || (x.a === b && x.b === a))) return toast("Already linked");
    commit(`Linked ${nodeName(a)} and ${nodeName(b)}`, () => S.edges.push({ a, b, label: $("edgeLabel").value.trim() }));
    $("edgeLabel").value = ""; draw();
  };
  $("bfsBtn").onclick = () => trace("bfs");
  $("dfsBtn").onclick = () => trace("dfs");
  draw();
}

/* ---------- Page: Investigation log ---------- */
function initLog() {
  const render = () => {
    $("stats").innerHTML = [["Clues", S.clues.length], ["In lab queue", S.queue.length], ["People & places", S.nodes.length], ["Links", S.edges.length]].map(([l, v]) => `<div><b>${v}</b>${l}</div>`).join("");
    const rev = [...S.history].reverse();
    $("historyList").innerHTML = rev.length ? rev.map(h => `<li><div><strong>${esc(h.label)}</strong><small>${esc(h.time)}</small></div></li>`).join("") : `<p class="empty">No actions recorded yet.</p>`;
    $("undoBtn").disabled = !S.history.length;
  };
  $("undoBtn").onclick = () => { undo(); render(); };
  $("resetBtn").onclick = () => { if (confirm("Clear every clue, link and history entry?")) { S = blank(); save(); render(); toast("Case cleared"); } };
  $("sampleBtn").onclick = () => {
    commit("Loaded sample case", () => {
      const ids = {}, node = (k, name, type) => { ids[k] = uid(); S.nodes.push({ id: ids[k], name, type }); };
      S.clues = [
        { id: uid(), title: "Broken window", detail: "Rear of the warehouse, glass on the inside.", type: "Physical", status: "new" },
        { id: uid(), title: "Muddy footprints", detail: "Size 9, leading toward the harbour.", type: "Physical", status: "new" },
        { id: uid(), title: "CCTV clip", detail: "Figure in a grey hoodie at 11:42 pm.", type: "Digital", status: "new" },
        { id: uid(), title: "Torn letter", detail: "Found in the café bin, mentions a shipment.", type: "Document", status: "new" }];
      S.queue = []; S.nodes = []; S.edges = [];
      node("r", "Ravi", "Suspect"); node("m", "Meera", "Suspect"); node("a", "Anil", "Witness");
      node("w", "Warehouse", "Location"); node("c", "Café", "Location"); node("h", "Harbour", "Location");
      [["r", "w", "keyholder"], ["r", "m", "business partner"], ["m", "c", "regular"], ["a", "c", "works there"], ["a", "w", "saw lights on"], ["w", "h", "shipments"]]
        .forEach(([x, y, label]) => S.edges.push({ a: ids[x], b: ids[y], label }));
    });
    render(); toast("Sample case loaded");
  };
  render();
}

/* ---------- Start ---------- */
({ clues: initClues, network: initNetwork, log: initLog })[document.body.dataset.page]();