CAWSIUS CAR GAME
=================

Run from the repository root with Node.js 18 or newer:
  npm install
  npm run dev

Open the local Vite URL shown in the terminal. The browser requires a local web server; opening index.html directly as a file will not resolve npm modules. Three.js is installed locally from the pinned npm dependency. No essential runtime CDN is used.

To test and create a production build:
  npm test
  npm run build
  npm run preview

Controls: W/Up accelerate, S/Down/Space brake, A/Left and D/Right steer. Camera switches exterior/cockpit. Headlights toggle the beams. P/Escape or the Pause button pauses. Touch controls are supported on mobile.
