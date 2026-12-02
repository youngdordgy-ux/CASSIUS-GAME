# CAWSIUS CAR GAME

A small browser-based 3D driving game. The car, roads, scenery, traffic and cockpit are generated in Three.js; no external game assets are required.

## Run locally

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Do not open `index.html` directly from the file system: Vite resolves the locally installed Three.js module and serves ES modules correctly.

## Build and tests

```sh
npm test
npm run build
npm run preview
```

The production site is written to `dist/`. Deploy that directory with any static host that serves an SPA/static site. Three.js is pinned as an npm dependency (`0.170.0`); the game does not download its engine from a runtime CDN.

## Controls

- **W / Up:** accelerate
- **S / Down / Space:** brake
- **A / Left** and **D / Right:** steer
- Touch and hold the on-screen pedals and steering controls on mobile.
- **Camera:** switch exterior/cockpit views
- **Headlights:** toggle the forward beams
- **P / Escape** or the Pause button: pause/resume

Choose **PLAY** to start, or **SKIP INTRO** to bypass the title screen. Both start the game.

## Notes

The game uses lightweight procedural geometry and simplified arcade physics. Traffic cars move independently along the road. It is a game simulation and not a real vehicle control system. Actual visual/WebGL behavior depends on the browser and device GPU; automated tests cover the deterministic vehicle-physics module, while `npm run build` checks bundling and import resolution.
