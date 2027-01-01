/* Deterministic rolling spheres: simulation time, not frame rate, owns the experiment. */
(function (root) {
  "use strict";
  const gravity = 9.81,
    radius = 0.18,
    run = 2.6,
    line = 0.55,
    mat = 0.78;
  const heights = [0.45, 1.05],
    surfaces = { wood: 0.012, felt: 0.15 };
  const rolling = 5 / 7;
  function track(height, surface = "wood") {
    if (
      ![...heights, 0.8].includes(height) ||
      !Object.hasOwn(surfaces, surface)
    )
      throw new RangeError("Unknown ramp setting");
    const length = Math.hypot(run, height),
      angle = Math.atan2(height, run);
    // Resistance models energy lost to deformation. It is not static traction friction.
    const acceleration =
      rolling *
      gravity *
      (Math.sin(angle) - surfaces[surface] * Math.cos(angle));
    const rampTime = Math.sqrt((2 * length) / acceleration),
      rampSpeed = acceleration * rampTime;
    const floorDeceleration = rolling * gravity * 0.02,
      matDeceleration = rolling * gravity * 0.6;
    const timeTo = (distance) =>
      (2 * distance) /
      (rampSpeed +
        Math.sqrt(rampSpeed ** 2 - 2 * floorDeceleration * distance));
    const floorTime = timeTo(mat),
      matSpeed = rampSpeed - floorDeceleration * floorTime;
    const matTime = matSpeed / matDeceleration,
      matDistance = matSpeed ** 2 / (2 * matDeceleration);
    return Object.freeze({
      height,
      surface,
      length,
      angle,
      acceleration,
      rampTime,
      rampSpeed,
      floorDeceleration,
      floorTime,
      matSpeed,
      matDeceleration,
      matTime,
      matDistance,
      arrival: rampTime + timeTo(line),
      duration: rampTime + floorTime + matTime,
    });
  }
  function sample(lane, time) {
    if (!Number.isFinite(time))
      throw new RangeError("Simulation time must be finite");
    const t = Math.max(0, time);
    let x, y, distance, speed;
    if (t < lane.rampTime) {
      distance = 0.5 * lane.acceleration * t * t;
      speed = lane.acceleration * t;
      x = -run + distance * Math.cos(lane.angle);
      y = lane.height - distance * Math.sin(lane.angle);
    } else if (t < lane.rampTime + lane.floorTime) {
      const elapsed = t - lane.rampTime;
      x =
        lane.rampSpeed * elapsed - 0.5 * lane.floorDeceleration * elapsed ** 2;
      y = 0;
      distance = lane.length + x;
      speed = lane.rampSpeed - lane.floorDeceleration * elapsed;
    } else {
      const elapsed =
        t >= lane.duration ? lane.matTime : t - lane.rampTime - lane.floorTime;
      x =
        mat +
        lane.matSpeed * elapsed -
        0.5 * lane.matDeceleration * elapsed ** 2;
      y = 0;
      distance = lane.length + x;
      speed =
        t >= lane.duration
          ? 0
          : Math.max(0, lane.matSpeed - lane.matDeceleration * elapsed);
    }
    return {
      x,
      y: y + radius,
      speed,
      angle: -distance / radius,
      arrived: t >= lane.arrival,
      stopped: t >= lane.duration,
    };
  }
  function experiment(mode, choices) {
    if (
      !["height", "surface"].includes(mode) ||
      !Array.isArray(choices) ||
      choices.length !== 2
    )
      throw new RangeError("Unknown experiment");
    const tracks = choices.map((choice) => {
      if (mode === "height") {
        if (![0, 1].includes(choice)) throw new RangeError("Unknown height");
        return track(heights[choice], "wood");
      }
      if (!Object.hasOwn(surfaces, choice))
        throw new RangeError("Unknown surface");
      return track(0.8, choice);
    });
    const difference = tracks[0].arrival - tracks[1].arrival;
    return Object.freeze({
      tracks: Object.freeze(tracks),
      winner:
        Math.abs(difference) < 1e-9
          ? "together"
          : difference < 0
            ? "blue"
            : "orange",
      arrival: Math.max(...tracks.map((lane) => lane.arrival)),
      duration: Math.max(...tracks.map((lane) => lane.duration)),
    });
  }
  const api = Object.freeze({
    gravity,
    radius,
    run,
    line,
    mat,
    heights: Object.freeze(heights),
    track,
    sample,
    experiment,
  });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RollingPhysics = api;
})(typeof window !== "undefined" ? window : globalThis);
