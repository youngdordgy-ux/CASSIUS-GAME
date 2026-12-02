const $ = (id) => document.getElementById(id);
const intro = $("intro"), game = $("game"), errorBox = $("startupError"), loading = $("loading");
let engine = null, started = false, starting = false, paused = false, cameraMode = "third", lastHudUpdate = 0;
const pressedKeys = new Set();
function showStartupError(error) {
  console.error("CAWSIUS startup failed:", error);
  errorBox.hidden = false;
  errorBox.textContent = `Unable to start the 3D game: ${error?.message || "unknown error"}. Use a modern browser with WebGL enabled.`;
  loading.hidden = true;
}
async function startGame() {
  if (started || starting) return;
  starting = true; errorBox.hidden = true; game.hidden = false; intro.hidden = true; loading.hidden = false;
  try {
    engine = await import("./index.js");
    engine.initGame(); engine.setCamera(cameraMode);
    loading.hidden = true; started = true; starting = false;
    $("engineStatus").textContent = "ENGINE READY"; $("message").textContent = "Hold ACCELERATE to drive";
    requestAnimationFrame(gameLoop);
  } catch (error) {
    game.hidden = true; intro.hidden = false; starting = false; showStartupError(error);
  }
}
function updateDashboard() {
  if (!engine) return;
  const state = engine.getGameState();
  const speed = Math.round(state.speed);
  $("speed").textContent = String(speed).padStart(3, "0");
  $("gear").textContent = state.gear ? `D${state.gear}` : "N";
  $("rpm").textContent = `${Math.round(state.rpm).toLocaleString()} RPM`;
  $("rpmBar").style.width = `${Math.min(100, state.rpm / 7200 * 100)}%`;
  $("fuel").textContent = `${Math.round(state.fuel)}%`;
  $("lightStatus").textContent = state.lights ? "LIGHTS ON" : "LIGHTS OFF";
  $("lightBtn").textContent = state.lights ? "HEADLIGHTS: ON" : "HEADLIGHTS: OFF";
  $("lightBtn").setAttribute("aria-pressed", String(state.lights));
}
function drawMiniMap() {
  const canvas = $("miniMap"), ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
  const state = engine.getGameState();
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = "#294532"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#42484d"; ctx.fillRect(w / 2 - 18, 0, 36, h);
  ctx.strokeStyle = "#f1e9c8"; ctx.lineWidth = 2; ctx.setLineDash([8, 7); ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-state.heading); ctx.fillStyle = "#23c8ff"; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.restore();
}
function gameLoop(timestamp) {
  if (!started) return;
  if (!paused) {
    engine.updateGame();
    if (timestamp - lastHudUpdate > 100) { updateDashboard(); drawMiniMap(); lastHudUpdate = timestamp; }
  }
  requestAnimationFrame(gameLoop);
}
function holdButton(button, action) {
  let activePointer = null;
  const release = (event) => {
    if (activePointer !== null && event?.pointerId !== undefined && event.pointerId !== activePointer) return;
    if (activePointer !== null) { activePointer = null; button.classList.remove("is-active"); action(false); }
  };
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault(); if (paused || activePointer !== null) return;
    activePointer = event.pointerId; try { button.setPointerCapture(event.pointerId); } catch {}
    button.classList.add("is-active"); action(true);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(name, release);
  window.addEventListener("blur", () => release());
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
}
function updateKeyboard() {
  if (!engine || paused) return;
  engine.setAcceleration(pressedKeys.has("ArrowUp") || pressedKeys.has("w"));
  engine.setBraking(pressedKeys.has("ArrowDown") || pressedKeys.has("s") || pressedKeys.has(" "));
  const left = pressedKeys.has("ArrowLeft") || pressedKeys.has("a"), right = pressedKeys.has("ArrowRight") || pressedKeys.has("d");
  engine.setSteering(left === right ? 0 : left ? -1 : 1);
}
holdButton($("gasBtn"), value => engine?.setAcceleration(value));
holdButton($("brakeBtn"), value => engine?.setBraking(value));
holdButton($("leftBtn"), value => engine?.setSteering(value ? -1 : 0));
holdButton($("rightBtn"), value => engine?.setSteering(value ? 1 : 0));
$("playBtn").addEventListener("click", startGame);
$("skipIntro").addEventListener("click", startGame);
$("cameraBtn").addEventListener("click", () => {
  cameraMode = cameraMode === "third" ? "cockpit" : "third"; engine?.setCamera(cameraMode);
  $("cameraBtn").textContent = `CAMERA: ${cameraMode === "third" ? "EXTERIOR" : "COCKPIT"}`;
});
$("lightBtn").addEventListener("click", () => { engine?.toggleLights(); updateDashboard(); });
function setPaused(value) {
  if (!started || paused === value) return;
  paused = value; engine.setPaused(paused); $("pauseOverlay").hidden = !paused;
  $("pauseBtn").textContent = paused ? "RESUME" : "PAUSE"; $("pauseBtn").setAttribute("aria-pressed", String(paused));
  $("message").textContent = paused ? "Game paused" : "Hold ACCELERATE to drive";
  if (paused) { pressedKeys.clear(); updateKeyboard(); }
}
$("pauseBtn").addEventListener("click", () => setPaused(!paused)); $("resumeBtn").addEventListener("click", () => setPaused(false));
window.addEventListener("keydown", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) event.preventDefault();
  if (key === "Escape" || key === "p") { if (started) setPaused(!paused); return; }
  pressedKeys.add(key); updateKeyboard();
});
window.addEventListener("keyup", event => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; pressedKeys.delete(key); updateKeyboard(); });
window.addEventListener("blur", () => { pressedKeys.clear(); updateKeyboard(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && started && !paused) setPaused(true); });
