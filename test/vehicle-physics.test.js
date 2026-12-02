import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createVehicleState, stepVehicle, MAX_SPEED } from "../vehicle-physics.js";

describe("vehicle physics", () => {
  it("accelerates smoothly and reports RPM and automatic gears", () => {
    const state = createVehicleState();
    for (let i = 0; i < 400; i++) stepVehicle(state, { throttle: true }, 1 / 60);
    assert.ok(state.speed > 0);
    assert.ok(state.speed <= MAX_SPEED);
    assert.ok(state.rpm > 850);
    assert.ok(state.gear >= 1);
  });
  it("brakes to a stop without reverse speed", () => {
    const state = createVehicleState();
    state.speed = 40;
    for (let i = 0; i < 120; i++) stepVehicle(state, { brake: true }, 1 / 60);
    assert.equal(state.speed, 0);
    assert.equal(state.gear, 0);
  });
  it("returns steering toward center after release", () => {
    const state = createVehicleState();
    state.speed = 50;
    stepVehicle(state, { steer: 1 }, 0.05);
    const turned = state.heading;
    stepVehicle(state, {}, 0.05);
    assert.ok(Math.abs(state.steering) < 1);
    assert.notEqual(turned, 0);
  });
  it("clamps long frames and invalid input", () => {
    const state = createVehicleState();
    stepVehicle(state, { throttle: true, steer: 10 }, 10);
    assert.ok(state.speed <= MAX_SPEED);
    assert.ok(state.steering <= 1);
  });
});
