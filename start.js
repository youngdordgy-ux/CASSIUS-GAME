import {
  initGame, updateGame, setAcceleration, setBraking,
  setSteering, setCamera, toggleLights, getGameState
} from "./index.js";

const $ = (id) => document.getElementById(id);
const game = $("game");
const intro = $("intro");
const speedDisplay = $("speed");
const gearDisplay = $("gear");
const engineStatus = $("engineStatus");
const lightStatus = $("lightStatus");
const cameraBtn = $("cameraBtn");
const lightBtn = $("lightBtn");
const message = $("message");

let started = false;
let cameraMode = "third";
let lastHudUpdate = 0;

function startGame() {
  if (started) return;
  started = true;
  game.style.display = "block";
  try {
    initGame();
    setCamera(cameraMode);
    engineStatus.textContent = "ENGINE READY";
    message.textContent = "Hold ACCELERATE to drive";
    requestAnimationFrame(gameLoop);
  } catch (error) {
    console.error("CAWSIUS startup failed:", error);
    engineStatus.textContent = "3D ENGINE ERROR";
    message.textContent = "Could not start 3D. Check internet and reload.";
  }
}

function gameLoop(timestamp) {
  if (!started) return;
  updateGame();
  if (timestamp - lastHudUpdate > 100) {
    updateDashboard();
    drawMiniMap();
    lastHudUpdate = timestamp;
  }
  requestAnimationFrame(gameLoop);
}

function updateDashboard() {
  const state = getGameState();
  const currentSpeed = Math.max(0, Math.round(state.speed));
  speedDisplay.textContent = String(currentSpeed).padStart(3, "0");
  gearDisplay.textContent = currentSpeed < 1 ? "GEAR N" : "GEAR D";
  lightStatus.textContent = state.lights ? "LIGHTS ON" : "LIGHTS OFF";
  lightBtn.textContent = state.lights ? "HEADLIGHTS: ON" : "HEADLIGHTS: OFF";
}

function holdButton(button, action) {
  const press = (event) => {
    event.preventDefault();
    try { button.setPointerCapture(event.pointerId); } catch (_) {}
    action(true);
  };
  const release = (event) => {
    if (event) event.preventDefault();
    action(false);
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => action(false));
  window.addEventListener("blur", () => action(false));
}

holdButton($("gasBtn"), setAcceleration);
holdButton($("brakeBtn"), setBraking);
holdButton($("leftBtn"), (pressed) => setSteering(pressed ? -1 : 0));
holdButton($("rightBtn"), (pressed) => setSteering(pressed ? 1 : 0));

cameraBtn.addEventListener("click", () => {
  cameraMode = cameraMode === "third" ? "cockpit" : "third";
  setCamera(cameraMode);
  cameraBtn.textContent = cameraMode === "third" ? "CAMERA: EXTERIOR" : "CAMERA: COCKPIT";
});

lightBtn.addEventListener("click", toggleLights);

function drawMiniMap() {
  const canvas = $("miniMap");
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const state = getGameState();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#294532";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#42484d";
  ctx.fillRect(w / 2 - 15, 0, 30, h);
  ctx.strokeStyle = "#f1e9c8";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-state.rotation);
  ctx.fillStyle = "#23c8ff";
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 8);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function launch() {
  intro.style.display = "none";
  startGame();
}

$("skipIntro").addEventListener("click", launch);
window.addEventListener("load", () => setTimeout(launch, 3200), { once: true });

window.addEventListener("error", (event) => {
  console.error("CAWSIUS runtime error:", event.message);
});
