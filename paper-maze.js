const rows = [
  "#################",
  "#S...#....P.....#",
  "#.##.#.###.##.#.#",
  "#....#...#....#E#",
  "#.#.###.#.###.#.#",
  "#.#P....#P....#.#",
  "#.#.##.###.##.#.#",
  "#...#...#...#...#",
  "#.###.#.#.#.###.#",
  "#P....#...#...P.#",
  "#.##.##.#.##.##.#",
  "#...E.......P...#",
  "#################",
];
const columns = rows[0].length;
const maze = rows.join("");
const tile = 24;
const cells = [...maze];
const entrance = cells.indexOf("S");
const paperCells = cells.flatMap((cell, index) => cell === "P" ? [index] : []);
const scannerEntrances = cells.flatMap((cell, index) => cell === "E" ? [index] : []);
const directions = { up: -columns, left: -1, down: columns, right: 1 };
const keyDirections = { ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right" };

const dialog = document.querySelector("#paper-maze");
const openButton = document.querySelector("#open-paper-maze");
const canvas = document.querySelector("#maze-board");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#maze-start");
const pauseButton = document.querySelector("#maze-pause");
const directionButtons = [...dialog.querySelectorAll("[data-direction]")];
const status = document.querySelector("#maze-status");
const score = document.querySelector("#maze-score");
const livesLabel = document.querySelector("#maze-lives");
const collected = document.querySelector("#maze-papers");

canvas.width = columns * tile;
canvas.height = rows.length * tile;
let catalog = [];
let phase = "ready";
let player = entrance;
let scanners = [];
let remaining = new Map();
let lives = 3;
let direction = null;
let nextDirection = null;
let turn = 0;
let timer = null;

function drawTile(cell, color, x = 0, y = 0, width = tile, height = tile) {
  context.fillStyle = color;
  context.fillRect((cell % columns) * tile + x, Math.floor(cell / columns) * tile + y, width, height);
}

function drawBoard() {
  for (const [index, cell] of cells.entries()) {
    if (cell === "#") {
      drawTile(index, "#293861");
      drawTile(index, "#4d659f", 1, 1, 22, 3);
      drawTile(index, "#192542", 1, 20, 22, 3);
    } else {
      drawTile(index, "#121b31");
      drawTile(index, "#263551", 11, 11, 2, 2);
    }
  }

  const visiblePapers = phase === "ready" ? paperCells : remaining.keys();
  for (const cell of visiblePapers) {
    drawTile(cell, "#b47a38", 8, 5, 11, 16);
    drawTile(cell, "#f5ce74", 5, 3, 12, 16);
    drawTile(cell, "#6b451f", 7, 8, 8, 2);
    drawTile(cell, "#6b451f", 7, 12, 6, 2);
  }

  for (const scanner of scanners) {
    drawTile(scanner.cell, "#e794ad", 3, 7, 18, 10);
    drawTile(scanner.cell, "#ffa9be", 6, 4, 12, 16);
    drawTile(scanner.cell, "#60274e", 7, 9, 10, 5);
    drawTile(scanner.cell, "#fff5da", 10, 10, 4, 3);
  }

  // A frothy beer mug with a handle, a face, and two walking feet.
  drawTile(player, "#f6ce83", 16, 7, 7, 10);
  drawTile(player, "#121b31", 18, 9, 3, 6);
  drawTile(player, "#b36d31", 3, 6, 15, 14);
  drawTile(player, "#f2aa3d", 4, 7, 13, 11);
  drawTile(player, "#fff0c8", 2, 4, 17, 4);
  drawTile(player, "#fffaf0", 5, 2, 11, 4);
  drawTile(player, "#ffda79", 5, 9, 2, 7);
  drawTile(player, "#5b301d", 8, 10, 2, 3);
  drawTile(player, "#5b301d", 13, 10, 2, 3);
  drawTile(player, "#5b301d", 10, 15, 3, 1);
  drawTile(player, "#fff0c8", 5, 20 + turn % 2, 4, 2);
  drawTile(player, "#fff0c8", 12, 21 - turn % 2, 4, 2);
}

function resetPositions() {
  player = entrance;
  scanners = scannerEntrances.map(cell => ({ cell, previous: null }));
  direction = null;
  nextDirection = null;
  turn = 0;
}

function updateControls() {
  const playing = phase === "running";
  pauseButton.disabled = !playing && phase !== "paused";
  pauseButton.textContent = phase === "paused" ? "Resume" : "Pause";
  startButton.disabled = catalog.length < paperCells.length;
  startButton.textContent = phase === "ready" ? "Start" : "New game";
  for (const button of directionButtons) button.disabled = !playing;
  score.textContent = `${collected.children.length}/${paperCells.length}`;
  livesLabel.textContent = String(lives);
}

function stopClock() {
  clearInterval(timer);
  timer = null;
}

function pause(message) {
  if (phase !== "running") return;
  stopClock();
  phase = "paused";
  status.textContent = message;
  updateControls();
}

function resume() {
  phase = "running";
  if (timer === null) timer = setInterval(step, 145);
  status.textContent = "Collect the pages and avoid the scanners.";
  updateControls();
}

function startGame() {
  stopClock();
  resetPositions();
  lives = 3;
  collected.replaceChildren();

  const candidates = [...catalog];
  remaining = new Map(paperCells.map(cell => {
    const [paper] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
    return [cell, paper];
  }));
  resume();
  drawBoard();
}

function finish(message) {
  stopClock();
  phase = "finished";
  status.textContent = message;
  updateControls();
}

function loseLife() {
  lives -= 1;
  if (lives === 0) {
    finish("Out of lives. Choose New game to try again.");
    return;
  }
  resetPositions();
  status.textContent = "A scanner caught you. Move to try again.";
  updateControls();
}

function collectPaper() {
  const paper = remaining.get(player);
  if (!paper) return;
  remaining.delete(player);
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = paper.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = paper.title;
  item.append(link);
  collected.append(item);
  if (remaining.size === 0) {
    finish("All six papers collected. You found your way through the maze!");
  } else {
    status.textContent = `Collected ${paper.title}.`;
    updateControls();
  }
}

function isOpen(cell) {
  return cell >= 0 && cell < maze.length && maze[cell] !== "#";
}

function scannerAtPlayer() {
  return scanners.some(scanner => scanner.cell === player);
}

function step() {
  if (nextDirection !== null && isOpen(player + nextDirection)) {
    direction = nextDirection;
    nextDirection = null;
  }
  if (direction === null) return;

  if (isOpen(player + direction)) player += direction;
  if (scannerAtPlayer()) {
    loseLife();
    drawBoard();
    return;
  }
  collectPaper();
  turn += 1;
  if (phase === "running" && turn % 3 === 0) {
    for (const scanner of scanners) {
      const options = Object.values(directions).map(offset => scanner.cell + offset).filter(isOpen);
      const forward = options.filter(cell => cell !== scanner.previous);
      const choices = forward.length ? forward : options;
      scanner.previous = scanner.cell;
      scanner.cell = choices[Math.floor(Math.random() * choices.length)];
    }
    if (scannerAtPlayer()) loseLife();
  }
  drawBoard();
}

let catalogRequest;
async function loadCatalog() {
  if (catalog.length >= paperCells.length) return;
  status.textContent = "Loading publications…";
  catalogRequest ??= fetch(new URL("./publications.json", import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error("Publication data unavailable");
      return response.json();
    })
    .then(records => records.filter(paper => paper.category === "Publications" &&
      typeof paper.title === "string" && /^https?:\/\//i.test(paper.url)));
  try {
    catalog = await catalogRequest;
    if (catalog.length < paperCells.length) throw new Error("Too few publications");
    status.textContent = "Press Start to enter the maze.";
  } catch {
    catalogRequest = null;
    status.textContent = "The publications could not be loaded. Close and reopen the game to retry.";
  }
  updateControls();
}

openButton.addEventListener("click", () => {
  phase = "ready";
  lives = 3;
  collected.replaceChildren();
  resetPositions();
  status.textContent = "Press Start to enter the maze.";
  updateControls();
  drawBoard();
  dialog.showModal();
  loadCatalog();
});
startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", () => {
  if (phase === "paused") resume();
  else pause("Paused. Choose Resume when you’re ready.");
});
dialog.addEventListener("close", () => {
  stopClock();
  openButton.focus();
});
dialog.addEventListener("keydown", event => {
  const move = keyDirections[event.key];
  if (!move || phase !== "running" || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  nextDirection = directions[move];
});
for (const button of directionButtons) {
  button.addEventListener("click", () => {
    nextDirection = directions[button.dataset.direction];
  });
}
collected.addEventListener("click", () => pause("Paused while you read. Choose Resume to continue."));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause("Paused. Choose Resume to continue.");
});
openButton.hidden = false;
