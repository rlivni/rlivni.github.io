"use strict";

const formatCount = new Intl.NumberFormat("en-US");
const thresholdScores = Array.from({ length: 17 }, (_, a) => 2 ** -Math.abs(a - 8) / 3);

function experimentFrom(form) {
  const restricted = form.elements.namedItem("laws").value === "few";
  const paired = form.elements.namedItem("sampling").value === "paired";
  return { restricted, paired, patterns: restricted ? 9 : 17 };
}

function showExperiment(form) {
  const { restricted, paired, patterns } = experimentFrom(form);
  document.getElementById("experiment-laws").textContent = restricted
    ? "For each allowed law, all the input mass is on at most eight points."
    : "Every distribution on the 16 inputs and binary labels is allowed.";
  document.getElementById("experiment-size").textContent = paired
    ? "n = 2m: every independent draw is recorded twice."
    : "n = m: every recorded entry is an independent draw.";
  document.getElementById("experiment-proof").textContent = restricted
    ? "At most " + patterns + " distinct predictions on the support need to be covered."
    : "A union bound has " + patterns + " threshold predictions to cover.";

  const query = new URLSearchParams({
    laws: restricted ? "few" : "all",
    sampling: paired ? "paired" : "iid",
  });
  document.getElementById("carry-experiment").href =
    "bounds.html?" + query.toString() + "#calculator";
}

function countCell(rawCount, copies = 1) {
  if (rawCount === null) return "—";

  const count = rawCount * copies;
  return Number.isSafeInteger(count) ? formatCount.format(count) : "> 9 × 10¹⁵";
}

function setCounts(name, count, copies) {
  document.getElementById(name + "-draws").textContent = countCell(count);
  document.getElementById(name + "-entries").textContent = countCell(count, copies);
}

function showRates(form) {
  const { paired, patterns } = experimentFrom(form);
  const twoSided = form.elements.namedItem("side").value === "two";
  const epsilon = form.elements.namedItem("epsilon").valueAsNumber;
  const delta = form.elements.namedItem("delta").valueAsNumber;
  const gamma = form.elements.namedItem("gamma").valueAsNumber;
  const error = document.getElementById("error-message");
  const results = document.getElementById("rate-results");
  const valid = epsilon > 0 && epsilon <= 1 && delta > 0 && delta < 1 && gamma > 0;

  error.hidden = valid;
  results.hidden = !valid;
  if (!valid) {
    error.textContent = "Enter 0 < ε ≤ 1, 0 < δ < 1, and γ > 0.";
    return;
  }

  const copies = paired ? 2 : 1;
  const logSides = twoSided ? Math.LN2 : 0;
  const logConfidence = -Math.log(delta);
  const denominator = 2 * epsilon ** 2;
  const eligible = thresholdScores.flatMap((score, a) => score > gamma ? [a] : []);
  const uc = Math.ceil((Math.log(patterns) + logSides + logConfidence) / denominator);
  const margin = eligible.length
    ? Math.ceil((logSides + logConfidence - Math.log(gamma)) / denominator)
    : null;
  const erm = Math.ceil((Math.log(patterns) + Math.LN2 + logConfidence) / (denominator / 4));

  setCounts("uc", uc, copies);
  setCounts("margin", margin, copies);
  setCounts("erm", erm, copies);

  const scoreNote = eligible.length
    ? "The cutoff covers " + (eligible.length === 1 ? "threshold " : "thresholds ") +
      new Intl.ListFormat("en-US").format(eligible.map(String)) + "."
    : "No threshold exceeds this cutoff.";
  document.getElementById("rate-summary").textContent =
    "The UC proof uses at most " + patterns + " prediction patterns. " + scoreNote +
    " Each row makes its own confidence claim.";
}

function attachCalculator(form) {
  const query = new URLSearchParams(window.location.search);
  if (query.get("laws") === "few") form.elements.namedItem("laws").value = "few";
  if (query.get("sampling") === "paired") form.elements.namedItem("sampling").value = "paired";
  form.addEventListener("input", () => showRates(form));
  form.addEventListener("change", () => showRates(form));
  form.addEventListener("submit", (event) => event.preventDefault());
  showRates(form);
  form.hidden = false;
}

function attachCopyButton(button) {
  const code = document.getElementById(button.dataset.copy);
  const status = document.createElement("span");
  status.className = "copy-status";
  status.setAttribute("role", "status");
  button.before(status);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = "Copied.";
    } catch {
      window.getSelection().selectAllChildren(code);
      status.textContent = "Selected. Use your device’s copy command.";
    }
  });
  button.hidden = false;
}

const experiment = document.querySelector("[data-experiment]");
if (experiment) {
  experiment.addEventListener("change", () => showExperiment(experiment));
  showExperiment(experiment);
  experiment.hidden = false;
}

const calculator = document.querySelector("[data-rate-calculator]");
if (calculator) attachCalculator(calculator);

document.querySelectorAll("[data-copy]").forEach(attachCopyButton);
