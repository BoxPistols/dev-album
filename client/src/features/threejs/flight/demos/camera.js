// ---- 組み立て：同じ飛行を、3つのカメラで見比べる ----
const params = {
  sun: 38, azimuth: 60, cover: 0.45, haze: 1, wind: 7, fetch: 60, swell: 0.8,
  mode: 0, distance: 13, height: 2.8, delay: 0.35,
};
listen(params, ({ mode, distance, height, delay, ...weather }) => {
  setFlightWeather(weather);
  Object.assign(rig, { mode: ['chase', 'cockpit', 'flyby'][mode], distance, height, delay, shotTime: 0 });
});
startWorld();
startOnRoute(20);
onFrame.push((t, dt, real) => {
  prepareWorld(t, dt);
  autopilot(flight, dt);
  stepFlight(flight, dt);
  posePlane(flight, dt);
  placeRig(flight, dt, t, real);
  updateTrails(flight, dt);
  finishWorld(dt);
});
