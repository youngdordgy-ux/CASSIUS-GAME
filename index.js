import * as THREE from "three";

let scene, camera, renderer, clock, car, steeringWheel;
let frontWheels = [], allWheels = [], headlights = [], brakeLights = [];
let acceleration = false, braking = false, steering = 0, lightsOn = false;
let speed = 0, rotation = 0, cameraMode = "third";
let gameState = { speed: 0, rotation: 0, lights: false };

const MAX_SPEED = 95;
const ACCELERATION = 19;
const BRAKE_POWER = 42;
const FRICTION = 5.5;

const mat = (color, roughness = 0.5, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const M = {
  body: mat("#b20e2d", 0.27, 0.65),
  dark: mat("#10151b", 0.35, 0.35),
  glass: new THREE.MeshStandardMaterial({ color: "#193348", roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.78 }),
  rubber: mat("#090a0c", 0.95),
  rim: mat("#b9c5d0", 0.22, 0.85),
  interior: mat("#171b21", 0.75),
  road: mat("#34383d", 0.95),
  grass: mat("#45643e", 1),
  white: mat("#f8f4dc", 0.25),
  redLight: new THREE.MeshStandardMaterial({ color: "#a90012", emissive: "#ff0018", emissiveIntensity: 0.35 })
};

function box(parent, w, h, d, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createWheel(x, z, front) {
  const wheel = new THREE.Group();
  wheel.position.set(x, 0.43, z);
  car.add(wheel);

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.25, 28), M.rubber);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.265, 24), M.rim);
  rim.rotation.z = Math.PI / 2;
  wheel.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 16), M.dark);
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  // Five simple spokes on the visible outside face.
  for (let i = 0; i < 5; i++) {
    const spoke = box(wheel, 0.025, 0.31, 0.045, 0, 0, 0, M.dark);
    spoke.rotation.x = (i * Math.PI * 2) / 5;
    spoke.position.x = 0.14;
  }

  if (front) frontWheels.push(wheel);
  allWheels.push(wheel);
}

function createCar() {
  car = new THREE.Group();
  scene.add(car);

  // Lower chassis and sculpted main body.
  box(car, 1.92, 0.56, 4.25, 0, 0.77, 0, M.body);
  box(car, 1.88, 0.16, 3.95, 0, 0.48, 0, M.dark);
  box(car, 1.82, 0.16, 1.08, 0, 1.08, -1.48, M.body);
  box(car, 1.78, 0.12, 0.78, 0, 1.02, 1.62, M.body);

  // Cabin, windows, roof and pillars.
  box(car, 1.50, 0.60, 1.72, 0, 1.55, 0.05, M.glass);
  box(car, 1.54, 0.12, 1.58, 0, 1.92, 0.05, M.body);
  for (const x of [-0.77, 0.77]) {
    box(car, 0.085, 0.69, 1.73, x, 1.55, 0.05, M.dark);
  }
  const windscreen = box(car, 1.40, 0.55, 0.055, 0, 1.58, -0.84, M.glass);
  windscreen.rotation.x = -0.16;
  const rearGlass = box(car, 1.38, 0.48, 0.055, 0, 1.58, 0.94, M.glass);
  rearGlass.rotation.x = 0.16;

  // Bumpers, grille, mirrors and side skirts.
  box(car, 1.95, 0.22, 0.22, 0, 0.56, -2.18, M.dark);
  box(car, 1.95, 0.22, 0.22, 0, 0.56, 2.17, M.dark);
  box(car, 0.82, 0.19, 0.035, 0, 0.77, -2.30, M.dark);
  for (const x of [-0.99, 0.99]) {
    box(car, 0.10, 0.16, 3.15, x, 0.52, 0, M.dark);
    box(car, 0.22, 0.11, 0.18, x * 1.08, 1.48, -0.72, M.dark);
  }

  // Headlamp housings and functional beams.
  for (const x of [-0.67, 0.67]) {
    const lamp = box(car, 0.43, 0.14, 0.06, x, 0.96, -2.19, M.white);
    lamp.material = new THREE.MeshStandardMaterial({ color: "#fff8df", emissive: "#fff1c2", emissiveIntensity: 0.15 });
    headlights.push(lamp);

    const beam = new THREE.SpotLight("#fff1cc", 0, 32, 0.36, 0.55, 1.2);
    beam.position.set(x, 0.95, -2.20);
    beam.target.position.set(x, 0.15, -18);
    car.add(beam, beam.target);
    headlights.push(beam);
  }

  // Rear lamps.
  for (const x of [-0.68, 0.68]) {
    const lamp = box(car, 0.43, 0.15, 0.07, x, 0.94, 2.18, M.redLight);
    brakeLights.push(lamp);
  }

  // Exhaust tips.
  for (const x of [-0.62, 0.62]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 14), M.rim);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, 0.48, 2.25);
    car.add(pipe);
  }

  // Interior: dashboard, console, seats, instrument panel.
  box(car, 1.47, 0.17, 0.34, 0, 1.27, -0.50, M.interior);
  box(car, 0.48, 0.13, 0.68, 0, 0.94, 0.10, M.dark);
  box(car, 0.48, 0.15, 0.035, 0, 1.40, -0.70, mat("#071b25", 0.2, 0.25));
  for (const x of [-0.52, 0.52]) {
    box(car, 0.48, 0.48, 0.40, x, 1.16, 0.48, M.interior);
    box(car, 0.48, 0.52, 0.16, x, 1.48, 0.62, M.interior);
  }

  steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.52, 1.40, -0.32);
  car.add(steeringWheel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 10, 28), M.dark);
  steeringWheel.add(ring);
  box(steeringWheel, 0.055, 0.34, 0.05, 0, 0, 0, M.dark);
  box(steeringWheel, 0.32, 0.05, 0.05, 0, 0, 0, M.dark);

  // Wheels: front axle at negative Z.
  createWheel(-1.00, -1.38, true);
  createWheel( 1.00, -1.38, true);
  createWheel(-1.00,  1.38, false);
  createWheel( 1.00,  1.38, false);

  car.position.set(0, 0, 0);
}

function createHouse(x, z, color) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  box(group, 6.5, 3.7, 5.5, 0, 1.85, 0, mat(color));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.0, 4), mat("#454b53"));
  roof.position.y = 4.65;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);
  box(group, 0.95, 1.9, 0.08, 0, 0.95, -2.80, mat("#573a27"));
  for (const wx of [-1.9, 1.9]) {
    box(group, 1.15, 1.05, 0.08, wx, 2.2, -2.81, mat("#29465b", 0.25, 0.15));
  }
}

function createTree(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 1.65, 8), mat("#68452b"));
  trunk.position.y = 0.82;
  group.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.12, 10, 9), mat("#28613a"));
  crown.position.y = 2.15;
  crown.castShadow = true;
  group.add(crown);
}

function createEnvironment() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 20000), M.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.13;
  scene.add(ground);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 20000), M.road);
  road.rotation.x = -Math.PI / 2;
  road.position.y = -0.075;
  scene.add(road);

  for (const x of [-7.1, 7.1]) {
    box(scene, 0.16, 0.035, 20000, x, -0.045, 0, mat("#e8e8e8"));
  }
  // Dashed centre line is built in sections.
  const dashMaterial = mat("#e9e5d3");
  for (let z = -3000; z < 3000; z += 13) {
    box(scene, 0.12, 0.025, 5.5, 0, -0.045, z, dashMaterial);
  }

  const houseColors = ["#d5c4a7", "#b8c5cf", "#d7d7d2", "#b5c3a8"];
  for (let z = -35, i = 0; z > -1200; z -= 95, i++) {
    createHouse(-16, z, houseColors[i % houseColors.length]);
    createHouse(16, z - 38, houseColors[(i + 2) % houseColors.length]);
  }
  for (let z = -12; z > -1250; z -= 28) {
    createTree(-10, z);
    createTree(10, z - 14);
  }
}

function updateCamera() {
  if (!car || !camera) return;
  if (cameraMode === "third") {
    const offset = new THREE.Vector3(0, 4.1, 8.3).applyQuaternion(car.quaternion);
    const desired = car.position.clone().add(offset);
    const target = car.position.clone().add(new THREE.Vector3(0, 1.05, -1.2).applyQuaternion(car.quaternion));
    camera.position.lerp(desired, 0.12);
    camera.lookAt(target);
  } else {
    const eye = new THREE.Vector3(-0.12, 1.48, -0.25).applyQuaternion(car.quaternion);
    const look = new THREE.Vector3(0, 1.42, -12).applyQuaternion(car.quaternion);
    camera.position.copy(car.position).add(eye);
    camera.lookAt(car.position.clone().add(look));
  }
}

function resizeGame() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

export function initGame() {
  const canvas = document.getElementById("gameCanvas");
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#91b9d2");
  scene.fog = new THREE.Fog("#91b9d2", 100, 420);

  camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 2500);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false; // Better performance on phones.

  clock = new THREE.Clock();

  scene.add(new THREE.HemisphereLight("#ffffff", "#65794f", 1.8));
  const sun = new THREE.DirectionalLight("#fff4dc", 2.0);
  sun.position.set(-25, 45, -20);
  scene.add(sun);

  createEnvironment();
  createCar();
  updateCamera();
  window.addEventListener("resize", resizeGame);
  renderer.render(scene, camera);
  console.log("CAWSIUS 3D engine initialized");
}

export function updateGame() {
  if (!renderer || !car) return;
  const dt = Math.min(clock.getDelta(), 0.05);

  if (acceleration && !braking) speed += ACCELERATION * dt;
  else if (braking) speed -= BRAKE_POWER * dt;
  else speed -= FRICTION * dt;

  speed = THREE.MathUtils.clamp(speed, 0, MAX_SPEED);

  const steerFactor = Math.min(speed / 18, 1);
  if (speed > 0.2) rotation += steering * steerFactor * dt * 0.72;
  car.rotation.y = rotation;

  const distance = (speed / 3.6) * dt;
  car.position.x -= Math.sin(rotation) * distance;
  car.position.z -= Math.cos(rotation) * distance;

  const spin = distance / 0.40;
  allWheels.forEach(wheel => { wheel.rotation.x += spin; });
  frontWheels.forEach(wheel => { wheel.rotation.y = steering * 0.32; });
  steeringWheel.rotation.z = -steering * 0.55;

  brakeLights.forEach(lamp => {
    lamp.material.emissiveIntensity = braking ? 2.0 : 0.35;
  });

  gameState.speed = speed;
  gameState.rotation = rotation;
  gameState.lights = lightsOn;

  updateCamera();
  renderer.render(scene, camera);
}

export function setAcceleration(value) { acceleration = value; }
export function setBraking(value) { braking = value; }
export function setSteering(value) { steering = value; }
export function setCamera(mode) {
  if (mode === "third" || mode === "cockpit") cameraMode = mode;
}
export function toggleLights() {
  lightsOn = !lightsOn;
  headlights.forEach(light => {
    if (light.isSpotLight) light.intensity = lightsOn ? 42 : 0;
    else light.material.emissiveIntensity = lightsOn ? 1.8 : 0.15;
  });
}
export function getGameState() { return gameState; }
