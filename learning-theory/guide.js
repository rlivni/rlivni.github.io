"use strict";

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


document.querySelectorAll("[data-copy]").forEach(attachCopyButton);
