/* Fast taps here and there are no answer. He hammers on the lower part of the screen, one place after the other, a tap every EVERY seconds, 45 seconds long. Written down: how many answers counted, how many thirds of the star are his.
   ROWS="0.87 0.62" (how far down) EVERY=0.3 node scripts/play.mjs next/games/theatre.js tests/plays/wild.mjs out 390 664 */
export default async ({ app, run, tap, log, wide, high }) => {
  const k = app.keep, W = wide, H = high; let tried = 0, thirds = 0; const t = k.tried.bind(k), put = k.put.bind(k);
  k.tried = (x) => { tried++; return t(x); }; k.put = (who, what, v) => { if (what === "part") thirds += Math.max(0, Object.values(v).reduce((a, b) => a + b, 0) - Object.values(k.own(who).part || {}).reduce((a, b) => a + b, 0)); return put(who, what, v); };
  const spots = (process.env.ROWS || "0.87 0.62").split(" ").flatMap((y) => [0.17, 0.5, 0.83].map((x) => [x, +y]));
  const every = +process.env.EVERY || 0.3;
  for (let i = 0, from = app.stage.time; app.stage.time - from < 45; i++) { const [x, y] = spots[i % spots.length]; await tap({ x: x * W, y: y * H }); await run(every); }
  log("WILD " + JSON.stringify({ tried, thirds, stars: k.data.stars }));
};
