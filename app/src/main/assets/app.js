const dock = document.getElementById("dock");
const pill = document.getElementById("pill");
const fill = document.getElementById("fill");
const levelReadout = document.getElementById("levelReadout");
const toggleAutoHide = document.getElementById("toggleAutoHide");
const btnEdgeLeft = document.getElementById("btnEdgeLeft");
const btnEdgeRight = document.getElementById("btnEdgeRight");
const edgeLabel = document.getElementById("edgeLabel");
const btnModeThin = document.getElementById("btnModeThin");
const btnModeBig = document.getElementById("btnModeBig");
const modeLabel = document.getElementById("modeLabel");
const posSlider = document.getElementById("posSlider");
const posValue = document.getElementById("posValue");
const btnStepDown = document.getElementById("btnStepDown");
const btnStepUp = document.getElementById("btnStepUp");

let volumeLevel = 0.6;
let lastStep = Math.round(volumeLevel * 10);
let isDragging = false;
let autoHide = true;
let collapseTimer = null;
let hideTimer = null;

function haptic(ms = 10) {
  if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
    window.AndroidBridge.vibrate(ms);
  } else if (navigator.vibrate) {
    navigator.vibrate(ms);
  }
}

function clearIdleTimers() {
  clearTimeout(collapseTimer);
  clearTimeout(hideTimer);
}

function scheduleIdleCollapse() {
  clearIdleTimers();
  collapseTimer = setTimeout(() => {
    if (!isDragging) {
      setExpanded(false);
    }
  }, 1500);

  if (autoHide) {
    hideTimer = setTimeout(() => {
      if (!isDragging) {
        dock.classList.add("is-hidden");
      }
    }, 3000);
  }
}

function setExpanded(expanded) {
  dock.classList.remove("is-hidden");
  pill.classList.toggle("is-expanded", expanded);
  pill.classList.toggle("is-thin", !expanded);
  btnModeBig.classList.toggle("is-active", expanded);
  btnModeThin.classList.toggle("is-active", !expanded);
  modeLabel.textContent = expanded ? "Expanded" : "Compact";
}

function setVolume(nextLevel, withHaptic = true) {
  volumeLevel = Math.max(0, Math.min(1, nextLevel));
  const pct = Math.round(volumeLevel * 100);
  fill.style.height = `${pct}%`;
  levelReadout.textContent = `${pct}%`;
  pill.setAttribute("aria-valuenow", String(pct));
  pill.classList.toggle("is-muted", pct === 0);

  const step = Math.round(volumeLevel * 10);
  if (withHaptic && step !== lastStep) {
    lastStep = step;
    haptic(step === 0 || step === 10 ? 22 : 10);
  }
}

function updateFromPointerY(clientY) {
  const rect = pill.getBoundingClientRect();
  const ratio = 1 - (clientY - rect.top) / rect.height;
  setVolume(ratio, true);
}

pill.addEventListener("pointerdown", (event) => {
  isDragging = true;
  clearIdleTimers();
  setExpanded(true);
  haptic(14);
  pill.setPointerCapture(event.pointerId);
  updateFromPointerY(event.clientY);
});

pill.addEventListener("pointermove", (event) => {
  if (isDragging && pill.hasPointerCapture(event.pointerId)) {
    updateFromPointerY(event.clientY);
  }
});

function finishPointer(event) {
  if (!isDragging) return;
  isDragging = false;
  if (event && pill.hasPointerCapture(event.pointerId)) {
    pill.releasePointerCapture(event.pointerId);
  }
  scheduleIdleCollapse();
}

pill.addEventListener("pointerup", finishPointer);
pill.addEventListener("pointercancel", finishPointer);

btnStepUp.addEventListener("click", () => {
  setExpanded(false);
  setVolume(volumeLevel + 0.1, true);
  scheduleIdleCollapse();
});

btnStepDown.addEventListener("click", () => {
  setExpanded(false);
  setVolume(volumeLevel - 0.1, true);
  scheduleIdleCollapse();
});

btnModeThin.addEventListener("click", () => {
  setExpanded(false);
  scheduleIdleCollapse();
});

btnModeBig.addEventListener("click", () => {
  setExpanded(true);
  scheduleIdleCollapse();
});

btnEdgeLeft.addEventListener("click", () => {
  dock.classList.add("is-left");
  btnEdgeLeft.classList.add("is-active");
  btnEdgeRight.classList.remove("is-active");
  edgeLabel.textContent = "Left side";
  dock.classList.remove("is-hidden");
  scheduleIdleCollapse();
});

btnEdgeRight.addEventListener("click", () => {
  dock.classList.remove("is-left");
  btnEdgeRight.classList.add("is-active");
  btnEdgeLeft.classList.remove("is-active");
  edgeLabel.textContent = "Right side";
  dock.classList.remove("is-hidden");
  scheduleIdleCollapse();
});

posSlider.addEventListener("input", (event) => {
  const value = event.target.value;
  document.documentElement.style.setProperty("--dock-y", `${value}%`);
  posValue.textContent = `${value}%`;
  clearIdleTimers();
  dock.classList.remove("is-hidden");
});

posSlider.addEventListener("change", scheduleIdleCollapse);

toggleAutoHide.addEventListener("click", () => {
  autoHide = !autoHide;
  toggleAutoHide.classList.toggle("is-on", autoHide);
  toggleAutoHide.setAttribute("aria-checked", String(autoHide));
  if (!autoHide) {
    clearTimeout(hideTimer);
    dock.classList.remove("is-hidden");
  } else {
    scheduleIdleCollapse();
  }
});

window.onHardwareVolumeChange = function (ratio) {
  setExpanded(false);
  setVolume(Number(ratio), true);
  scheduleIdleCollapse();
};

setVolume(volumeLevel, false);
setExpanded(false);
scheduleIdleCollapse();
