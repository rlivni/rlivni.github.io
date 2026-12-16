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
const missedLabel = document.querySelector("#beer-missed");
const status = document.querySelector("#beer-status");

const laneY = [65, 133, 201, 269, 337];
const barEdge = 115;
const counterEnd = 618;
const entrance = board.width - 32;
const pourTime = 0.36;
const servesPerLevel = 5;
const missLimit = 3;
const coats = ["#6ba69d", "#c4738c", "#768db7", "#ba925c"];
let phase = "ready";
let lane = 2;
let served = 0;
let missed = 0;
let customers = [];
let beers = [];
let pouring = null;
let spilledCounter = null;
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

function drawMug(x, y, fill = 1) {
  rect("#fff3dc", x + 14, y + 5, 7, 10);
  rect("#2f211e", x + 16, y + 7, 3, 6);
  rect("#f1ce93", x, y + 2, 16, 17);
  const level = Math.round(fill * 12);
  if (level > 0) {
    rect("#f4a63e", x + 2, y + 16 - level, 12, level);
    rect("#fff4d1", x + 2, y + 14 - level, 12, 3);
  }
}

function drawCustomer(customer) {
  const { x, counter, number } = customer;
  const sway = Math.sin(elapsed * 10 + number * 2);
  const y = laneY[counter] + Math.round(sway * 2);
  rect("#241d31", x - 16, y + 19, 34, 5);
  rect("#201c2c", x - 9, y + 11, 7, 11);
  rect("#201c2c", x + 3, y + 11 + Math.round(sway * 2), 7, 11);
  rect(coats[number % coats.length], x - 12, y - 4, 24, 18);
  rect("#b77958", x - 10, y - 19, 18, 16);
  rect("#ebbb8b", x - 9, y - 17, 14, 13);
  rect("#3d2927", x - 10, y - 22, 19, 6);
  rect("#221925", x - 7, y - 12, 3, 3);
  rect("#a85457", x - 10, y - 8, 4, 3);
}

function drawBartender() {
  const y = laneY[lane];
  rect("#36576c", 38, y - 2, 31, 23);
  rect("#fff2d9", 46, y - 2, 15, 23);
  rect("#e2a679", 45, y - 25, 17, 22);
  rect("#75452f", 43, y - 27, 20, 8);
  rect("#2b202a", 55, y - 17, 3, 4);
  rect("#2b202a", 52, y - 9, 8, 3);
  rect("#d18a52", 60, y + 5, 15, 7);
}

function drawBoard() {
  rect("#191626", 0, 0, board.width, board.height);
  rect("#35273a", 22, 28, 89, board.height - 48);
  for (let counter = 0; counter < laneY.length; counter += 1) {
    const y = laneY[counter];
    const danger = customers.some(customer => customer.counter === counter && customer.x < barEdge + 73);
    rect("#3b2d42", barEdge, y - 28, 501, 53);
    rect(danger ? "#793d4a" : "#443244", barEdge, y - 28, 64, 53);
    rect("#734b39", 26, y + 25, counterEnd - 26, 14);
    rect(counter === lane ? "#ffd077" : "#a16a49", 26, y + 25, counterEnd - 26, 4);
    rect("#957e74", 84, y - 22, 7, 21);
    rect("#d4ba96", 84, y - 23, 16, 5);
    rect("#c7a67c", 97, y - 23, 4, 10);
    rect("#d4ba96", 80, y - 2, 15, 4);
    for (let x = barEdge + 78; x < 600; x += 31) rect("#544054", x, y + 19, 12, 2);
  }
  const visibleCustomers = phase === "ready"
    ? [{ x: 441, counter: 0, number: 0 }, { x: 565, counter: 2, number: 1 }, { x: 507, counter: 4, number: 2 }]
    : customers;
  for (const customer of visibleCustomers) drawCustomer(customer);
  for (const beer of beers) drawMug(beer.x - 7, laneY[beer.counter] - 1);
  drawBartender();
  if (pouring) drawMug(94, laneY[pouring.counter] - 1, 1 - pouring.remaining / pourTime);
  if (spilledCounter !== null) {
    const y = laneY[spilledCounter];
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
  missedLabel.textContent = `${missed}/${missLimit}`;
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
  missed = 0;
  customers = [];
  beers = [];
  pouring = null;
  spilledCounter = null;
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
  beers = beers.filter(beer => {
    if (spilledCounter !== null) return true;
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
    spilledCounter = beer.counter;
    return false;
  });

  if (spilledCounter !== null) {
    finish("Beer spilled! Game over.");
    return;
  }
  if (served !== previouslyServed) {
    status.textContent = currentLevel() > level
      ? `Level ${currentLevel()}. Customers are moving faster.`
      : "Beer served.";
  }
  const previousCount = customers.length;
  customers = customers.filter(customer => customer.x > barEdge);
  const justMissed = previousCount - customers.length;
  if (justMissed) {
    missed = Math.min(missLimit, missed + justMissed);
    status.textContent = "A customer reached the bar without a beer.";
    if (missed === missLimit) {
      finish("Three customers reached the bar. Try a new game.");
      return;
    }
  }
  if (justMissed || served !== previouslyServed) updateControls();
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
