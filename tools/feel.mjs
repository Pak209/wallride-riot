// Measures how fast a skater answers the stick, in milliseconds.
//   node tools/feel.mjs
import { Sim, newIntent } from "../src/core/sim.js";
import { useMap } from "../src/core/world.js";
const DT = 1 / 60;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function skater(speed, id = 3) {
  useMap("district");
  const s = new Sim(() => 0.5);
  s.start(
    [id, ...[0, 1, 2, 3].filter((i) => i !== id)].map((i) => ({ id: i })),
    true,
  );
  const p = s.player;
  for (const a of s.team.slice(1)) a.x = a.z = 40;
  Object.assign(p, { x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: speed, speed });
  return { s, p };
}
// Ticks until `done`, with the same buttons held throughout.
function until(speed, held, done, id) {
  const { s, p } = skater(speed, id);
  for (let i = 1; i <= 240; i++) {
    Object.assign(p.intent, newIntent(), held);
    s.tick(DT);
    s.drain(() => {});
    if (done(p)) return Math.round((i * 1000) / 60);
  }
  return null;
}
const moving = (p) => Math.atan2(p.vx, p.vz),
  going = (yaw) => (p) =>
    Math.hypot(p.vx, p.vz) > 6 && Math.abs(wrap(moving(p) - yaw)) < 0.2;
export function measure(id) {
  const push = { push: true },
    row = {};
  for (const [name, v] of [
    ["cruise", 15.5],
    ["boost", 23],
  ]) {
    const more = v > 20 ? { ...push, boost: true } : push;
    for (const [deg, a] of [
      [45, Math.PI / 4],
      [90, Math.PI / 2],
      [180, Math.PI * 0.999],
    ])
      row[`turn ${deg} at ${name}`] = until(
        v,
        { ...more, aim: a },
        going(a),
        id,
      );
  }
  row["stand to 12 m/s"] = until(
    0,
    { ...push, aim: 0 },
    (p) => p.speed > 12,
    id,
  );
  row["stand to full"] = until(
    0,
    { ...push, aim: 0 },
    (p) => p.speed > 14.5,
    id,
  );
  row["let go, stopped"] = until(
    15.5,
    { rest: true },
    (p) => p.speed < 1.5,
    id,
  );
  row["brake, stopped"] = until(
    15.5,
    { brake: true },
    (p) => p.speed < 1.5,
    id,
  );
  return row;
}
if (process.argv[1].endsWith("feel.mjs"))
  console.table({ Vale: measure(3), Bo: measure(1) });
