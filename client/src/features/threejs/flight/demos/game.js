// ---- 組み立て：入力 → 飛び方 → カメラ → 表示の順に、毎フレーム進める ----
const params = { sun: 34, azimuth: 60, cover: 0.45, haze: 1, wind: 7, fetch: 60, swell: 0.8 };
listen(params, setFlightWeather);
startWorld();
startOnRoute(START);
onFrame.push((t, dt, real) => {
  prepareWorld(t, dt);
  updateGame(flight, dt, t);
  posePlane(flight, dt);
  placeRig(flight, dt, t, real);
  updateTrails(flight, dt);
  finishWorld(dt);
});
onScreen.push(() => drawGameHud(flight));
