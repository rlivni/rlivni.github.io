const dialog = document.querySelector("#tapper");
const openButton = document.querySelector("#open-tapper");
const board = document.querySelector("#tapper-board");
const context = board.getContext("2d");
const startButton = document.querySelector("#tapper-start");
const pauseButton = document.querySelector("#tapper-pause");
const upButton = document.querySelector("#tapper-up");
const downButton = document.querySelector("#tapper-down");
const sendButton = document.querySelector("#tapper-send");
const deliveredLabel = document.querySelector("#tapper-delivered");
const levelLabel = document.querySelector("#tapper-level");
const strikesLabel = document.querySelector("#tapper-strikes");
const status = document.querySelector("#tapper-status");

const laneY = [65, 133, 201, 269, 337];
const deskStart = 115;
const deskEnd = 618;
const entrance = board.width - 32;
const prepareTime = 0.36;
const papersPerLevel = 5;
const strikeLimit = 3;
const regalia = [
  { gown: "#63478e", shadow: "#392b5b", stole: "#f0c46e", skin: "#efb982", hair: "#b8b7be" },
  { gown: "#3d658a", shadow: "#273b5a", stole: "#d9ecb3", skin: "#b97955", hair: "#30232c" },
  { gown: "#963f61", shadow: "#56293d", stole: "#f0ca9c", skin: "#f5c9a1", hair: "#725948" },
  { gown: "#3a6667", shadow: "#2b414a", stole: "#ddacdb", skin: "#d89c72", hair: "#cbc6bc" },
];
let phase = "ready";
let lane = 2;
let delivered = 0;
let strikes = 0;
let professors = [];
let outgoingPapers = [];
let preparing = null;
const fallEnds = new Map();
let arrivalIn = 0;
let professorNumber = 0;
let laneOrder = [];
let lastFrame = null;
let frameId = null;
let elapsed = 0;

function rect(color, x, y, width, height) {
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), width, height);
}

function polygon(color, points) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.closePath();
  context.fill();
}

function drawPaper(x, y) {
  rect("#303243", x - 2, y + 14, 24, 3);
  rect("#9e9cb5", x - 1, y + 1, 20, 14);
  rect("#fff6da", x + 1, y - 2, 17, 15);
  rect("#ded3b6", x + 13, y - 2, 5, 4);
  rect("#6d78a2", x + 4, y + 3, 7, 2);
  rect("#a3a1b6", x + 4, y + 7, 11, 1);
  rect("#a3a1b6", x + 4, y + 10, 8, 1);
}

function drawProfessor(professor) {
  const { x, row, number } = professor;
  const outfit = regalia[number % regalia.length];
  const stride = Math.floor(elapsed * 8 + number) % 2 ? 3 : -3;
  const y = laneY[row] + (stride > 0 ? 1 : 0);
  rect("#292c40", x - 16, laneY[row] + 22, 34, 3);
  rect("#24202e", x - 12 + stride, y + 17, 10, 5);
  rect("#24202e", x + 3 - stride, y + 17, 11, 5);
  polygon(outfit.shadow, [[x - 9, y - 9], [x + 9, y - 9], [x + 16, y + 18], [x - 15, y + 18]]);
  polygon(outfit.gown, [[x - 7, y - 9], [x + 7, y - 9], [x + 10, y + 16], [x - 11, y + 16]]);
  rect(outfit.shadow, x - 10, y + 14, 23, 4);
  polygon(outfit.stole, [[x - 8, y - 9], [x - 3, y - 9], [x + 1, y + 2], [x + 4, y - 9], [x + 8, y - 9], [x + 2, y + 8], [x - 1, y + 8]]);
  rect(outfit.shadow, x + 4, y - 4, 10, 12);
  rect(outfit.skin, x + 4, y + 4, 6, 4);

  rect(outfit.hair, x - 9, y - 24, 19, 15);
  rect(outfit.skin, x - 10, y - 22, 16, 13);
  rect(outfit.skin, x - 13, y - 17, 5, 5);
  rect("#29263a", x - 10, y - 18, 9, 2);
  rect("#29263a", x - 9, y - 17, 4, 3);
  rect("#8d5646", x - 10, y - 12, 6, 2);
  rect("#302d45", x - 9, y - 28, 19, 6);
  polygon("#4b4563", [[x - 15, y - 28], [x + 3, y - 33], [x + 16, y - 28], [x, y - 24]]);
  rect(outfit.stole, x + 12, y - 28, 2, 12);
  rect(outfit.stole, x + 11, y - 17, 4, 3);

  if (x < deskStart + 73) {
    rect(outfit.shadow, x - 19, y - 7, 11, 7);
    rect(outfit.skin, x - 22, y - 13, 6, 8);
  }
}

function drawResearcher() {
  const y = laneY[lane];
  const atPrinter = preparing?.row === lane;
  rect("#202b35", 30, y + 22, 37, 4);
  rect("#241b2c", 39, y + 12, 8, 11);
  rect("#241b2c", 53, y + 12, 8, 11);
  rect("#b48c66", 36, y + 21, 13, 3);
  rect("#b48c66", 53, y + 21, 12, 3);
  rect("#d4bd91", 37, y - 6, 27, 21);
  rect("#fff0cc", 40, y - 7, 20, 19);
  rect("#286d60", 46, y - 4, 16, 18);
  rect("#73c7a0", 46, y - 7, 14, 4);
  rect("#388f78", 49, y + 3, 9, 4);
  rect("#cb875d", 43, y - 23, 20, 17);
  rect("#f3bf8c", 47, y - 22, 16, 15);
  rect("#f3bf8c", 63, y - 16, 4, 4);
  rect("#37293c", 56, y - 19, 9, 2);
  rect("#37293c", 58, y - 18, 5, 3);
  rect("#7b5345", 57, y - 11, 6, 2);
  rect("#493346", 42, y - 27, 22, 6);
  rect("#684659", 47, y - 30, 16, 4);
  rect("#493346", 42, y - 22, 6, 6);
  rect("#fff0cc", 62, y, 7, 7);
  rect("#e2a274", 67, y + (atPrinter ? -8 : 3), atPrinter ? 13 : 10, 5);
}

function drawRoom() {
  rect("#1c263b", 0, 0, board.width, board.height);
  rect("#39405c", 8, 8, board.width - 16, board.height - 16);
  rect("#242f47", 15, 16, 99, board.height - 32);
  rect("#66647c", 12, 14, 4, board.height - 28);
  rect("#2a334a", 614, 16, 15, board.height - 32);
  rect("#6a5551", 12, board.height - 13, board.width - 24, 3);
  for (let x = 36; x < board.width - 16; x += 46) {
    rect("#444e67", x, 9, 2, 12);
    rect("#525875", x + 3, 11, 17, 2);
  }
}

function drawDesk(row) {
  const y = laneY[row];
  const active = row === lane;
  const danger = professors.some(professor => professor.row === row && professor.x < deskStart + 73);
  rect("#414762", deskStart, y - 27, deskEnd - deskStart, 51);
  for (let x = 123; x < deskEnd; x += 47) {
    rect("#353d59", x, y - 13, 37, 2);
    rect("#4b516f", x + 9, y + 4, 28, 2);
  }
  rect(danger ? "#694353" : "#4d5573", deskStart, y - 27, 67, 51);
  if (danger) rect("#e9a65b", deskStart + 65, y - 26, 2, 48);

  rect("#302d43", 582, y - 26, 35, 25);
  rect("#7d5f67", 584, y - 24, 30, 3);
  for (const [index, cover] of ["#a77476", "#7ca1a8", "#c99c58", "#8d83b2"].entries()) {
    rect(cover, 587 + index * 6, y - 18 + index % 2, 4, 14 - index % 2);
  }
  rect("#7d5f67", 584, y - 5, 30, 3);

  rect("#2e314a", 80, y - 13, 28, 29);
  rect("#88859d", 78, y - 6, 30, 20);
  rect("#bbb2c5", 81, y - 8, 24, 6);
  rect("#403a56", 83, y + 5, 22, 5);
  rect("#fff2d3", 85, y - 17, 17, 10);
  rect("#818199", 88, y - 14, 9, 1);
  rect(active ? "#ffd077" : "#574e68", 99, y, 5, 3);

  rect("#24293a", 29, y + 38, deskEnd - 22, 7);
  rect("#633e3b", 32, y + 25, deskEnd - 32, 15);
  for (let x = 40; x < deskEnd - 8; x += 28) {
    rect("#774940", x, y + 29, 19, 8);
    rect("#a1624a", x, y + 29, 2, 8);
  }
  rect("#3d2930", 32, y + 39, deskEnd - 32, 3);
  polygon("#a76c51", [[26, y + 18], [deskEnd - 4, y + 18], [deskEnd + 5, y + 27], [33, y + 27]]);
  rect(active ? "#ffc573" : "#c48b64", 33, y + 26, deskEnd - 28, 2);
}

function drawBoard() {
  drawRoom();
  for (let row = 0; row < laneY.length; row += 1) drawDesk(row);
  const visibleProfessors = phase === "ready"
    ? [{ x: 441, row: 0, number: 0 }, { x: 565, row: 2, number: 1 }, { x: 507, row: 4, number: 2 }]
    : professors;
  for (const professor of visibleProfessors) drawProfessor(professor);
  for (const paper of outgoingPapers) {
    const flutter = Math.sin(elapsed * 15 + paper.x * 0.04) * 2;
    drawPaper(paper.x - 7, laneY[paper.row] + flutter);
  }
  drawResearcher();
  if (preparing) drawPaper(91 + 6 * (1 - preparing.remaining / prepareTime), laneY[preparing.row] + 5);
  for (const [row, endsAt] of fallEnds) {
    if (elapsed > endsAt) continue;
    drawPaper(deskEnd - 10, laneY[row] + 29);
  }
}

function currentLevel() {
  return 1 + Math.floor(delivered / papersPerLevel);
}

function updateControls() {
  const playing = phase === "running";
  startButton.textContent = phase === "ready" ? "Start" : "New game";
  pauseButton.disabled = !playing && phase !== "paused";
  pauseButton.textContent = phase === "paused" ? "Resume" : "Pause";
  upButton.disabled = !playing || lane === 0;
  downButton.disabled = !playing || lane === laneY.length - 1;
  sendButton.disabled = !playing;
  sendButton.textContent = preparing ? "Preparing…" : "Send paper";
  deliveredLabel.textContent = String(delivered);
  levelLabel.textContent = String(currentLevel());
  strikesLabel.textContent = `${strikes}/${strikeLimit}`;
}

function chooseRow() {
  if (!laneOrder.length) {
    laneOrder = laneY.map((_, index) => index);
    for (let i = laneOrder.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [laneOrder[i], laneOrder[j]] = [laneOrder[j], laneOrder[i]];
    }
  }
  return laneOrder.pop();
}

function arrive(row) {
  professors.push({ x: entrance, row, number: professorNumber });
  professorNumber += 1;
}

function stopClock() {
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  lastFrame = null;
}

function pause() {
  if (phase !== "running") return;
  stopClock();
  phase = "paused";
  status.textContent = "Paused. Press Resume to continue.";
  updateControls();
}

function resume() {
  phase = "running";
  status.textContent = "Send papers before the professors reach your desk.";
  updateControls();
  board.focus();
  if (frameId === null) frameId = requestAnimationFrame(frame);
}

function reset() {
  stopClock();
  lane = 2;
  delivered = 0;
  strikes = 0;
  professors = [];
  outgoingPapers = [];
  preparing = null;
  fallEnds.clear();
  arrivalIn = 2.3;
  professorNumber = 0;
  laneOrder = [];
  elapsed = 0;
}

function start() {
  reset();
  arrive(lane);
  resume();
  drawBoard();
}

function finish(message) {
  stopClock();
  phase = "finished";
  status.textContent = message;
  updateControls();
  startButton.focus();
}

function move(offset) {
  if (phase !== "running") return;
  lane = Math.max(0, Math.min(laneY.length - 1, lane + offset));
  updateControls();
  drawBoard();
}

function sendPaper() {
  if (phase !== "running" || preparing) return;
  preparing = { row: lane, remaining: prepareTime };
  updateControls();
}

function advance(dt) {
  const previouslyDelivered = delivered;
  const level = currentLevel();
  elapsed += dt;
  arrivalIn -= dt;
  if (arrivalIn <= 0) {
    arrive(chooseRow());
    arrivalIn += 2.05 / (1 + (level - 1) * 0.12);
  }

  if (preparing) {
    preparing.remaining -= dt;
    if (preparing.remaining <= 0) {
      outgoingPapers.push({ x: deskStart, row: preparing.row });
      preparing = null;
      updateControls();
    }
  }

  const speed = 35 + (level - 1) * 6;
  for (const professor of professors) professor.x -= speed * dt;
  let fallen = 0;
  outgoingPapers = outgoingPapers.filter(paper => {
    if (strikes + fallen >= strikeLimit) return true;
    const previousX = paper.x;
    paper.x += 295 * dt;
    const nearby = professors.findIndex(professor =>
      paper.row === professor.row &&
      previousX - 14 <= professor.x + speed * dt &&
      Math.min(paper.x, deskEnd) + 14 >= professor.x);
    if (nearby >= 0) {
      professors.splice(nearby, 1);
      delivered += 1;
      return false;
    }
    if (paper.x < deskEnd) return true;
    fallen += 1;
    fallEnds.set(paper.row, elapsed + 0.7);
    return false;
  });

  const previousCount = professors.length;
  professors = professors.filter(professor => professor.x > deskStart);
  const justMissed = previousCount - professors.length;
  const addedStrikes = fallen + justMissed;
  if (addedStrikes) {
    strikes = Math.min(strikeLimit, strikes + addedStrikes);
    if (strikes === strikeLimit) {
      finish("Three strikes. Game over.");
      return;
    }
    const event = fallen
      ? "A paper fell off the desk."
      : "A professor reached your desk without a paper.";
    status.textContent = `${event} Strike ${strikes} of ${strikeLimit}.`;
  } else if (delivered !== previouslyDelivered) {
    status.textContent = currentLevel() > level
      ? `Level ${currentLevel()}. Professors are approaching faster.`
      : "Paper delivered.";
  }
  if (addedStrikes || delivered !== previouslyDelivered) updateControls();
}

function frame(timestamp) {
  frameId = null;
  if (phase !== "running") return;
  const elapsedSeconds = lastFrame === null ? 0 : (timestamp - lastFrame) / 1000;
  lastFrame = timestamp;
  let timeToSimulate = Math.min(elapsedSeconds, 0.12);
  while (timeToSimulate > 0 && phase === "running") {
    const step = Math.min(timeToSimulate, 0.04);
    advance(step);
    timeToSimulate -= step;
  }
  drawBoard();
  if (phase === "running") frameId = requestAnimationFrame(frame);
}

openButton.addEventListener("click", () => {
  phase = "ready";
  reset();
  status.textContent = "Press Start when you’re ready.";
  updateControls();
  drawBoard();
  dialog.showModal();
});
startButton.addEventListener("click", start);
pauseButton.addEventListener("click", () => {
  if (phase === "paused") resume();
  else pause();
});
upButton.addEventListener("click", () => move(-1));
downButton.addEventListener("click", () => move(1));
sendButton.addEventListener("click", sendPaper);
dialog.addEventListener("keydown", event => {
  if (phase !== "running" || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    move(event.key === "ArrowUp" ? -1 : 1);
  } else if (event.code === "Space" && event.target === board) {
    event.preventDefault();
    if (!event.repeat) sendPaper();
  }
});
dialog.addEventListener("close", () => {
  stopClock();
  phase = "ready";
  openButton.focus();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("blur", pause);
openButton.hidden = false;
