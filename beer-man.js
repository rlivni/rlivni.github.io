const dialog = document.querySelector("#beer-man");
const openButton = document.querySelector("#open-beer-man");
const board = document.querySelector("#beer-board");
const context = board.getContext("2d");
const startButton = document.querySelector("#beer-start");
const pauseButton = document.querySelector("#beer-pause");
const upButton = document.querySelector("#beer-up");
const downButton = document.querySelector("#beer-down");
const pourButton = document.querySelector("#beer-pour");
const servedLabel = document.querySelector("#beer-served");
const levelLabel = document.querySelector("#beer-level");
const strikesLabel = document.querySelector("#beer-strikes");
const status = document.querySelector("#beer-status");

const laneY = [65, 133, 201, 269, 337];
const barEdge = 115;
const counterEnd = 618;
const entrance = board.width - 32;
const pourTime = 0.36;
const servesPerLevel = 5;
const strikeLimit = 3;
const outfits = [
  { coat: "#36a98c", shade: "#1d6c63", skin: "#efb982", hair: "#392235", hat: "#db6954" },
  { coat: "#a685c3", shade: "#685385", skin: "#b97955", hair: "#30232c", hat: "#e4a44c" },
  { coat: "#e58a55", shade: "#905336", skin: "#f5c9a1", hair: "#5b3a2d", hat: "#41a797" },
  { coat: "#5599c1", shade: "#305e83", skin: "#d89c72", hair: "#2d2631", hat: "#b879a8" },
];
let phase = "ready";
let lane = 2;
let served = 0;
let strikes = 0;
let customers = [];
let beers = [];
let pouring = null;
const spillEnds = new Map();
let arrivalIn = 0;
let guestNumber = 0;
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

function drawMug(x, y, fill = 1) {
  rect("#351e24", x - 1, y + 18, 22, 3);
  rect("#e6b56f", x + 14, y + 5, 7, 10);
  rect("#382321", x + 16, y + 7, 3, 6);
  rect("#c98c46", x, y + 2, 16, 17);
  rect("#674333", x + 2, y + 3, 12, 13);
  rect("#ffe1a6", x + 2, y + 2, 2, 14);
  const level = Math.round(fill * 12);
  if (level > 0) {
    rect("#d47d24", x + 3, y + 16 - level, 11, level);
    rect("#ffc647", x + 4, y + 16 - level, 3, level);
    rect("#fff1ca", x + 1, y + 14 - level, 14, 3);
    if (fill === 1) rect("#fff8e4", x + 4, y, 8, 3);
  }
}

function drawCustomer(customer) {
  const { x, counter, number } = customer;
  const outfit = outfits[number % outfits.length];
  const stride = Math.floor(elapsed * 8 + number) % 2 ? 3 : -3;
  const impatient = x < barEdge + 73;
  const y = laneY[counter] + (stride > 0 ? 1 : 0);
  rect("#253235", x - 15, laneY[counter] + 21, 33, 4);
  rect("#262538", x - 8 + stride, y + 11, 7, 10);
  rect("#262538", x + 4 - stride, y + 11, 7, 10);
  rect("#685448", x - 11 + stride, y + 19, 10, 3);
  rect("#685448", x + 1 - stride, y + 19, 10, 3);
  rect(outfit.shade, x - 12, y - 7, 26, 21);
  rect(outfit.coat, x - 10, y - 6, 21, 16);
  rect("#f2dcab", x - 7, y - 6, 5, 8);
  rect(outfit.shade, x + 3, y - 1, 8, 9);
  rect(outfit.skin, x + 3, y + 6, 6, 4);

  rect(outfit.hair, x - 10, y - 24, 20, 18);
  rect(outfit.skin, x - 10, y - 20, 16, 14);
  rect(outfit.skin, x - 13, y - 15, 5, 5);
  rect("#382633", x - 8, y - 17, 3, 3);
  rect("#7c4137", x - 10, y - 9, 6, 2);
  if (number % 2 === 0) {
    rect(outfit.hat, x - 11, y - 26, 20, 6);
    rect(outfit.hat, x - 15, y - 22, 25, 3);
  } else {
    rect(outfit.hat, x - 8, y - 26, 17, 4);
    rect("#edc17b", x - 8, y - 23, 17, 2);
  }

  if (impatient) {
    rect(outfit.shade, x - 19, y - 6, 10, 5);
    rect(outfit.skin, x - 21, y - 11, 5, 8);
    rect("#fff1ca", x - 20, y - 21, 2, 8);
    rect("#ffb75a", x - 20, y - 11, 2, 2);
  }
}

function drawBartender() {
  const y = laneY[lane];
  const atTap = pouring?.counter === lane;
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
  rect("#37293c", 58, y - 18, 3, 3);
  rect("#7b5345", 57, y - 11, 7, 3);
  rect("#374365", 41, y - 28, 23, 6);
  rect("#566c96", 46, y - 31, 15, 4);
  rect("#795389", 61, y - 24, 7, 3);
  rect("#fff0cc", 62, y, 7, 7);
  rect("#e2a274", 67, y + (atTap ? -8 : 3), atTap ? 18 : 10, 5);
}

function drawRoom() {
  rect("#142b35", 0, 0, board.width, board.height);
  rect("#244c50", 8, 8, board.width - 16, board.height - 16);
  rect("#153638", 15, 16, 99, board.height - 32);
  rect("#366364", 12, 14, 4, board.height - 28);
  rect("#213b49", 614, 16, 15, board.height - 32);
  rect("#6a5551", 12, board.height - 13, board.width - 24, 3);
  for (let x = 36; x < board.width - 16; x += 46) {
    rect("#2e5558", x, 9, 2, 12);
    rect("#395f60", x + 3, 11, 17, 2);
  }
}

function drawCounter(counter) {
  const y = laneY[counter];
  const active = counter === lane;
  const danger = customers.some(customer => customer.counter === counter && customer.x < barEdge + 73);

  // The walkway is behind the beveled wooden counter.
  rect("#315254", barEdge, y - 27, counterEnd - barEdge, 51);
  for (let x = 123; x < counterEnd; x += 47) {
    rect("#294649", x, y - 13, 37, 2);
    rect("#3b5a59", x + 9, y + 4, 28, 2);
  }
  rect(danger ? "#794944" : "#395c5a", barEdge, y - 27, 67, 51);
  if (danger) rect("#e9a65b", barEdge + 65, y - 26, 2, 48);

  rect("#203a3c", 582, y - 26, 35, 24);
  rect("#4f675c", 584, y - 24, 29, 3);
  rect("#263843", 589, y - 18, 21, 16);
  rect("#67585a", 592, y - 17, 2, 15);
  rect("#67585a", 603, y - 17, 2, 15);

  // Each tap sits in its own brass-lined recess.
  rect("#112b34", 78, y - 30, 30, 38);
  rect("#27474a", 81, y - 28, 24, 34);
  rect(active ? "#f5c572" : "#a48059", 83, y - 22, 11, 19);
  rect("#e3ba76", 88, y - 21, 12, 4);
  rect("#bb8a52", 97, y - 20, 4, 11);
  rect("#d18e56", 80, y - 2, 20, 4);
  rect("#65484a", 79, y + 2, 24, 3);

  rect("#1e3038", 29, y + 38, counterEnd - 22, 7);
  rect("#633229", 32, y + 25, counterEnd - 32, 15);
  for (let x = 40; x < counterEnd - 8; x += 28) {
    rect("#743b2c", x, y + 29, 19, 8);
    rect("#a75633", x, y + 29, 2, 8);
  }
  rect("#3d2930", 32, y + 39, counterEnd - 32, 3);
  polygon("#a95934", [[26, y + 18], [counterEnd - 4, y + 18], [counterEnd + 5, y + 27], [33, y + 27]]);
  rect(active ? "#ffc573" : "#cc854d", 33, y + 26, counterEnd - 28, 2);
}

function drawBoard() {
  drawRoom();
  for (let counter = 0; counter < laneY.length; counter += 1) drawCounter(counter);
  const visibleCustomers = phase === "ready"
    ? [{ x: 441, counter: 0, number: 0 }, { x: 565, counter: 2, number: 1 }, { x: 507, counter: 4, number: 2 }]
    : customers;
  for (const customer of visibleCustomers) drawCustomer(customer);
  for (const beer of beers) drawMug(beer.x - 7, laneY[beer.counter] - 1);
  drawBartender();
  if (pouring) drawMug(94, laneY[pouring.counter] - 1, 1 - pouring.remaining / pourTime);
  for (const [counter, endsAt] of spillEnds) {
    if (elapsed > endsAt) continue;
    const y = laneY[counter];
    rect("#d98b44", counterEnd - 13, y + 19, 23, 6);
    rect("#ffd077", counterEnd - 8, y + 15, 14, 4);
    rect("#fff3dc", counterEnd + 7, y + 9, 4, 4);
    rect("#fff3dc", counterEnd - 12, y + 10, 3, 3);
  }
}

function currentLevel() {
  return 1 + Math.floor(served / servesPerLevel);
}

function updateControls() {
  const playing = phase === "running";
  startButton.textContent = phase === "ready" ? "Start" : "New game";
  pauseButton.disabled = !playing && phase !== "paused";
  pauseButton.textContent = phase === "paused" ? "Resume" : "Pause";
  upButton.disabled = !playing || lane === 0;
  downButton.disabled = !playing || lane === laneY.length - 1;
  pourButton.disabled = !playing;
  pourButton.textContent = pouring ? "Pouring…" : "Pour";
  servedLabel.textContent = String(served);
  levelLabel.textContent = String(currentLevel());
  strikesLabel.textContent = `${strikes}/${strikeLimit}`;
}

function chooseCounter() {
  if (!laneOrder.length) {
    laneOrder = laneY.map((_, index) => index);
    for (let i = laneOrder.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [laneOrder[i], laneOrder[j]] = [laneOrder[j], laneOrder[i]];
    }
  }
  return laneOrder.pop();
}

function arrive(counter) {
  customers.push({ x: entrance, counter, number: guestNumber });
  guestNumber += 1;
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
  status.textContent = "Serve the customers before they reach the bar.";
  updateControls();
  board.focus();
  if (frameId === null) frameId = requestAnimationFrame(frame);
}

function reset() {
  stopClock();
  lane = 2;
  served = 0;
  strikes = 0;
  customers = [];
  beers = [];
  pouring = null;
  spillEnds.clear();
  arrivalIn = 2.3;
  guestNumber = 0;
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

function pour() {
  if (phase !== "running" || pouring) return;
  pouring = { counter: lane, remaining: pourTime };
  updateControls();
}

function advance(dt) {
  const previouslyServed = served;
  const level = currentLevel();
  elapsed += dt;
  arrivalIn -= dt;
  if (arrivalIn <= 0) {
    arrive(chooseCounter());
    arrivalIn += 2.05 / (1 + (level - 1) * 0.12);
  }

  if (pouring) {
    pouring.remaining -= dt;
    if (pouring.remaining <= 0) {
      beers.push({ x: barEdge, counter: pouring.counter });
      pouring = null;
      updateControls();
    }
  }

  const speed = 35 + (level - 1) * 6;
  for (const customer of customers) customer.x -= speed * dt;
  let spilled = 0;
  beers = beers.filter(beer => {
    if (strikes + spilled >= strikeLimit) return true;
    const previousX = beer.x;
    beer.x += 295 * dt;
    const nearby = customers.findIndex(customer =>
      beer.counter === customer.counter &&
      previousX - 14 <= customer.x + speed * dt &&
      Math.min(beer.x, counterEnd) + 14 >= customer.x);
    if (nearby >= 0) {
      customers.splice(nearby, 1);
      served += 1;
      return false;
    }
    if (beer.x < counterEnd) return true;
    spilled += 1;
    spillEnds.set(beer.counter, elapsed + 0.7);
    return false;
  });

  const previousCount = customers.length;
  customers = customers.filter(customer => customer.x > barEdge);
  const justMissed = previousCount - customers.length;
  const addedStrikes = spilled + justMissed;
  if (addedStrikes) {
    strikes = Math.min(strikeLimit, strikes + addedStrikes);
    if (strikes === strikeLimit) {
      finish("Three strikes. Game over.");
      return;
    }
    const event = spilled
      ? "Beer spilled."
      : "A customer reached the bar without a beer.";
    status.textContent = `${event} Strike ${strikes} of ${strikeLimit}.`;
  } else if (served !== previouslyServed) {
    status.textContent = currentLevel() > level
      ? `Level ${currentLevel()}. Customers are moving faster.`
      : "Beer served.";
  }
  if (addedStrikes || served !== previouslyServed) updateControls();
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
pourButton.addEventListener("click", pour);
dialog.addEventListener("keydown", event => {
  if (phase !== "running" || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    move(event.key === "ArrowUp" ? -1 : 1);
  } else if (event.code === "Space" && event.target === board) {
    event.preventDefault();
    if (!event.repeat) pour();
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
