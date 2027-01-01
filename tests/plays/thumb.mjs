/* The thumb of the hand that holds the phone: it lies on a lower corner of the glass the whole time and trembles. side: "left" or "right". Returns how to take it away. */
export async function thumb({ stage, hold, wide, high }, side = "left", finger = 9) {
  const at = { x: side === "left" ? 16 : wide - 16, y: high - 26 }, f = await hold(at, finger); let t = 0, i = 0;
  const shake = (dt) => { if ((t += dt) < 0.1) return; t = 0; i++; f.to({ x: at.x + (i % 3) * 2 - 2, y: at.y + (i % 2) * 3 }); };
  stage.steps.add(shake); return async () => { stage.steps.delete(shake); await f.off(); };
}
