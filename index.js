import * as THREE from "three";
import { createVehicleState, stepVehicle } from "./vehicle-physics.js";

let scene, camera, renderer, car, steeringWheel, clock;
let allWheels = [], frontWheels = [], headlightLamps = [], headlightBeams = [], brakeLamps = [], traffic = [];
let input = { throttle: false, brake: false, steer: 0 };
let vehicle = createVehicleState();
let lightsOn = false, cameraMode = "third", initialized = false;
const mats = {};
const mat = (color, roughness = 0.55, metalness = 0.05, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function makeMaterials() {
  Object.assign(mats, {
    body: mat("#b20e2d", 0.24, 0.65), dark: mat("#11171e", 0.48, 0.32), rubber: mat("#090a0d", 0.96),
    rim: mat("#b9c5d0", 0.23, 0.86), interior: mat("#171c22", 0.9), road: mat("#34393e", 0.96), grass: mat("#45643e", 1),
    glass: mat("#183747", 0.2, 0.25, { transparent: true, opacity: 0.76, side: THREE.DoubleSide }),
    white: mat("#fff7dd", 0.25, 0.1, { emissive: "#fff0c1", emissiveIntensity: 0.25 }),
    tail: mat("#8e0012", 0.3, 0.1, { emissive: "#ed001b", emissiveIntensity: 0.45 })
  });
}
function box(parent, w, h, d, x, y, z, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function createWheel(x, z, front) {
  const group = new THREE.Group(); group.position.set(x, 0.43, z); car.add(group);
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.26, 20), mats.rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = true; group.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.27, 16), mats.rim); rim.rotation.z = Math.PI / 2; group.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.285, 12), mats.dark); hub.rotation.z = Math.PI / 2; group.add(hub);
  for (let i = 0; i < 5; i++) { const spoke = box(group, 0.025, 0.30, 0.045, 0.14, 0, 0, mats.dark, false); spoke.rotation.x = i * Math.PI * 0.4; }
  allWheels.push(group); if (front) frontWheels.push(group);
}
function createCar() {
  car = new THREE.Group(); scene.add(car);
  box(car, 1.94, 0.52, 4.25, 0, 0.77, 0, mats.body);
  box(car, 1.86, 0.14, 3.9, 0, 0.49, 0, mats.dark);
  // Bonnet, rear deck, bumpers, grille and lower intake.
  box(car, 1.84, 0.17, 1.15, 0, 1.04, -1.48, mats.body);
  box(car, 1.79, 0.13, 0.77, 0, 1.02, 1.63, mats.body);
  box(car, 1.96, 0.20, 0.24, 0, 0.56, -2.17, mats.dark); box(car, 1.96, 0.20, 0.24, 0, 0.56, 2.16, mats.dark);
  box(car, 0.84, 0.19, 0.035, 0, 0.76, -2.30, mats.dark);
  for (let i = 0; i < 5; i++) box(car, 0.035, 0.13, 0.04, -0.3 + i * 0.15, 0.77, -2.325, mats.rim, false);
  for (const x of [-0.99, 0.99]) box(car, 0.11, 0.15, 3.0, x, 0.52, 0, mats.dark);
  // Cabin with open interior volume and separate glazing so cockpit view is clear.
  box(car, 1.52, 0.12, 1.72, 0, 1.94, 0.05, mats.body);
  for (const x of [-0.76, 0.76]) {
    box(car, 0.09, 0.68, 0.10, x, 1.58, -0.73, mats.dark);
    box(car, 0.09, 0.68, 0.10, x, 1.58, 0.85, mats.dark);
    box(car, 0.055, 0.59, 0.76, x, 1.59, 0.04, mats.glass, false);
    box(car, 0.08, 0.42, 0.88, x, 1.42, -0.46, mats.body);
    box(car, 0.08, 0.42, 0.88, x, 1.42, 0.55, mats.body);
  }
  const windshield = box(car, 1.43, 0.58, 0.055, 0, 1.60, -0.82, mats.glass, false); windshield.rotation.x = -0.18;
  const rearWindow = box(car, 1.36, 0.48, 0.055, 0, 1.60, 0.92, mats.glass, false); rearWindow.rotation.x = 0.18;
  box(car, 1.47, 0.12, 0.1, 0, 1.31, -0.62, mats.dark);
  // Interior dash, console, seats, mirrors, steering wheel and cluster.
  box(car, 1.45, 0.18, 0.38, 0, 1.26, -0.45, mats.interior);
  box(car, 0.42, 0.18, 0.64, 0, 0.94, 0.08, mats.dark);
  box(car, 0.43, 0.18, 0.045, -0.52, 1.39, -0.67, mats.dark);
  for (const x of [-0.5, 0.5]) { box(car, 0.48, 0.48, 0.43, x, 1.11, 0.42, mats.interior); box(car, 0.49, 0.52, 0.18, x, 1.47, 0.62, mats.interior); }
  for (const x of [-1.04, 1.04]) { box(car, 0.23, 0.11, 0.20, x, 1.48, -0.72, mats.dark); box(car, 0.17, 0.035, 0.15, x * 1.13, 1.5, -0.73, mats.glass, false); }
  steeringWheel = new THREE.Group(); steeringWheel.position.set(-0.51, 1.42, -0.34); car.add(steeringWheel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 24), mats.dark); steeringWheel.add(ring);
  box(steeringWheel, 0.045, 0.35, 0.04, 0, 0, 0, mats.rim, false); box(steeringWheel, 0.32, 0.045, 0.04, 0, 0, 0, mats.rim, false);
  // Lamps.
  for (const x of [-0.68, 0.68]) {
    const lamp = box(car, 0.43, 0.14, 0.055, x, 0.96, -2.19, mats.white, false); headlightLamps.push(lamp);
    const beam = new THREE.SpotLight(0xfff0cf, 0, 34, 0.34, 0.55, 1.4); beam.position.set(x, 0.95, -2.2); beam.target.position.set(x, 0.15, -20); car.add(beam, beam.target); headlightBeams.push(beam);
    const tail = box(car, 0.43, 0.15, 0.06, x, 0.94, 2.18, mats.tail, false); brakeLamps.push(tail);
  }
  for (const x of [-0.62, 0.62]) { const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12), mats.rim); exhaust.rotation.x = Math.PI / 2; exhaust.position.set(x, 0.48, 2.24); car.add(exhaust); }
  createWheel(-1, -1.38, true); createWheel(1, -1.38, true); createWheel(-1, 1.38, false); createWheel(1, 1.38, false);
}
function createTree(x, z) {
  const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.5, 7), mats.dark); trunk.material = mat("#68452b", 1); trunk.position.y = 0.75; group.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.05, 8, 7), mat("#28613a", 1)); crown.position.y = 2.0; crown.castShadow = true; group.add(crown);
}
function createBuilding(x, z, color) {
  const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
  box(group, 6, 3.8, 5, 0, 1.9, 0, mat(color, 0.9));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 1.6, 4), mat("#454b53", 0.9)); roof.position.y = 4.55; roof.rotation.y = Math.PI / 4; group.add(roof);
  for (const wx of [-1.8, 1.8]) box(group, 0.9, 0.9, 0.06, wx, 2.2, -2.54, mats.glass, false);
}
function createLamp(x, z) {
  const pole = new THREE.Group(); pole.position.set(x, 0, z); scene.add(pole);
  const vertical = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 5.2, 6), mats.dark); vertical.position.y = 2.6; pole.add(vertical);
  const arm = box(pole, 1.0, 0.07, 0.07, -Math.sign(x) * 0.45, 5.1, 0, mats.dark, false);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat("#ffe7a0", 0.3, 0, { emissive: "#ffd36a", emissiveIntensity: 0.7 })); light.position.set(-Math.sign(x) * 0.85, 5.0, 0); pole.add(light);
}
function createTraffic() {
  const colors = ["#e6b23c", "#237cac", "#d8dce2", "#555d6a"];
  for (let i = 0; i < 5; i++) {
    const group = new THREE.Group(); const paint = mat(colors[i % colors.length], 0.3, 0.45); scene.add(group);
    box(group, 1.55, 0.48, 3.4, 0, 0.65, 0, paint); box(group, 1.24, 0.48, 1.55, 0, 1.08, 0, mats.glass, false);
    for (const x of [-0.83, 0.83]) for (const z of [-1.05, 1.05]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 10), mats.rubber); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.32, z); group.add(wheel);
    }
    group.position.set(i % 2 ? 3.5 : -3.5, 0, -70 - i * 75); traffic.push({ group, speed: 20 + i * 4, lane: i % 2 ? 3.5 : -3.5 });
  }
}
function createEnvironment() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 2400), mats.grass); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.14, -350); ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 2400), mats.road); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.075, -350); scene.add(road);
  for (const x of [-7, 7]) box(scene, 0.13, 0.025, 2400, x, -0.045, -350, mats.white, false);
  const dashMat = mat("#e9e5d3", 0.9);
  for (let z = 10; z > -1550; z -= 15) box(scene, 0.13, 0.025, 6, 0, -0.045, z, dashMat, false);
  const colors = ["#d5c4a7", "#b8c5cf", "#d7d7d2", "#b5c3a8"];
  for (let z = -45, i = 0; z > -1350; z -= 115, i++) { createBuilding(-18, z, colors[i % 4]); createBuilding(18, z - 40, colors[(i + 2) % 4]); }
  for (let z = -15; z > -1450; z -= 38) { createTree(-10, z); createTree(10, z - 18); }
  for (let z = -35; z > -1400; z -= 120) { createLamp(-8.5, z); createLamp(8.5, z - 55); }
  createTraffic();
}
function resizeGame() {
  if (!camera || !renderer) return;
  const width = Math.max(1, window.innerWidth), height = Math.max(1, window.innerHeight);
  camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
}
function updateCamera(dt) {
  const alpha = 1 - Math.exp(-5 * dt);
  if (cameraMode === "third") {
    const offset = new THREE.Vector3(0, 4.0, 8.5).applyQuaternion(car.quaternion);
    const desired = car.position.clone().add(offset);
    camera.position.lerp(desired, alpha);
    camera.lookAt(car.position.clone().add(new THREE.Vector3(0, 1.0, -1.2).applyQuaternion(car.quaternion)));
  } else {
    const eye = new THREE.Vector3(-0.35, 1.53, -0.17).applyQuaternion(car.quaternion);
    const look = new THREE.Vector3(-0.25, 1.43, -12).applyQuaternion(car.quaternion);
    camera.position.copy(car.position).add(eye); camera.lookAt(car.position.clone().add(look));
  }
}
export function initGame() {
  if (initialized) return;
  const canvas = document.getElementById("gameCanvas");
  if (!canvas || !window.WebGLRenderingContext) throw new Error("WebGL is not available in this browser.");
  makeMaterials();
  scene = new THREE.Scene(); scene.background = new THREE.Color("#91b9d2"); scene.fog = new THREE.Fog("#91b9d2", 90, 430);
  camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 1800);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  clock = new THREE.Clock();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x65794f, 1.55));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.0); sun.position.set(-25, 45, -20); scene.add(sun);
  createEnvironment(); createCar();
  window.addEventListener("resize", resizeGame); window.addEventListener("orientationchange", resizeGame);
  initialized = true; updateCamera(1); renderer.render(scene, camera);
}
export function updateGame() {
  if (!initialized || !renderer || !car) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  stepVehicle(vehicle, input, dt);
  const dist = vehicle.speed / 3.6 * dt;
  car.rotation.y = vehicle.heading;
  car.position.x -= Math.sin(vehicle.heading) * dist; car.position.z -= Math.cos(vehicle.heading) * dist;
  const wheelSpin = dist / 0.39;
  for (const wheel of allWheels) wheel.rotation.x += wheelSpin;
  for (const wheel of frontWheels) wheel.rotation.y = vehicle.steering * 0.32;
  steeringWheel.rotation.z = -vehicle.steering * 0.65;
  for (const lamp of brakeLamps) lamp.material.emissiveIntensity = input.brake ? 2.4 : 0.45;
  for (const carInfo of traffic) {
    carInfo.group.position.z += carInfo.speed / 3.6 * dt;
    if (carInfo.group.position.z > 18) carInfo.group.position.z = -360 - Math.random() * 260;
  }
  updateCamera(dt); renderer.render(scene, camera);
}
export function setAcceleration(value) { input.throttle = Boolean(value); }
export function setBraking(value) { input.brake = Boolean(value); }
export function setSteering(value) { input.steer = Math.max(-1, Math.min(1, Number(value) || 0)); }
export function setCamera(mode) { if (mode === "third" || mode === "cockpit") cameraMode = mode; }
export function toggleLights() {
  lightsOn = !lightsOn;
  headlightBeams.forEach(light => { light.intensity = lightsOn ? 34 : 0; });
  headlightLamps.forEach(lamp => { lamp.material.emissiveIntensity = lightsOn ? 1.8 : 0.25; });
  return lightsOn;
}
export function getGameState() { return { ...vehicle, lights: lightsOn, camera: cameraMode, engine: true }; }
export function setPaused(value) { if (clock) clock.stop(); if (!value && clock) clock.start(); input.throttle = false; input.brake = false; input.steer = 0; }
