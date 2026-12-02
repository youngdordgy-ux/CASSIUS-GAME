export const MAX_SPEED = 190;

export function createVehicleState() {
  return { speed: 0, heading: 0, steering: 0, rpm: 850, gear: 0, fuel: 100 };
}

/** Deterministic arcade-vehicle update; speed is km/h and time is seconds. */
export function stepVehicle(state, input, deltaSeconds) {
  const dt = Math.max(0, Math.min(Number.isFinite(deltaSeconds) ? deltaSeconds : 0, 0.05));
  const throttle = Boolean(input.throttle);
  const brake = Boolean(input.brake);
  const steer = Math.max(-1, Math.min(1, Number(input.steer) || 0));

  if (brake) state.speed -= 78 * dt;
  else if (throttle) state.speed += (31 - state.speed * 0.055) * dt;
  else state.speed -= (4.5 + state.speed * 0.025) * dt;
  state.speed = Math.max(0, Math.min(MAX_SPEED, state.speed));

  const steerRate = 3.2 * Math.min(state.speed / 24, 1);
  state.steering += (steer - state.steering) * Math.min(1, dt * 8);
  if (state.speed > 0.4) state.heading -= state.steering * steerRate * dt;

  const speedRatio = state.speed / MAX_SPEED;
  state.rpm = throttle && state.speed < MAX_SPEED
    ? 950 + speedRatio * 6100 + Math.sin(state.speed * 0.13) * 90
    : 850 + speedRatio * 3300;
  state.rpm = Math.max(850, Math.min(7200, state.rpm));
  if (state.speed < 1) state.gear = 0;
  else if (state.speed < 32) state.gear = 1;
  else if (state.speed < 62) state.gear = 2;
  else if (state.speed < 98) state.gear = 3;
  else if (state.speed < 140) state.gear = 4;
  else state.gear = 5;
  if (throttle && state.speed > 0) state.fuel = Math.max(0, state.fuel - dt * 0.0015);
  return state;
}
