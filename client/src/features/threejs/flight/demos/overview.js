// ---- 組み立て：自動操縦で島を一周する ----
const params = { sun: 38, azimuth: 60, cover: 0.45, haze: 1, wind: 7, fetch: 60, swell: 0.8 };
listen(params, setFlightWeather);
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
