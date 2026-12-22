import { CAMERA } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  max,
  min,
  exp,
  clamp,
  lerp,
  damp,
  wrap,
  dist,
  angle,
} from "../core/math.js";
import { clearance, slopeTop } from "../core/world.js";
export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.reset(0);
  }
  reset(yaw) {
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = 0;
    this.shake = 0;
    this.punch = 0;
    this.clear = 1;
    this.y = 0;
    this.dist = CAMERA.distance;
    this.fov = CAMERA.fov;
    this.fight = 0;
    this.side = 1;
    this.fx = this.fz = 0;
    this.free = 0; // seconds left before the camera may move by itself
  }
  hit(shake, punch = 0) {
    this.shake = max(this.shake, shake);
    this.punch = max(this.punch, punch);
  }
  // `view` is how far the player turned it this frame. `own` is false in the
  // classic scheme, where it always stays behind the skater.
  update(p, x, y, z, dt, view, own) {
    const C = CAMERA,
      foe = p.engaged && p.tgt && p.tgt.hp ? p.tgt : p.lock;
    let want = p.yaw;
    if (p.mode === "wall")
      want =
        Math.abs(p.wt) < 4
          ? Math.atan2(-p.wnx, -p.wnz)
          : p.yaw - sideOf(p) * 0.35;
    // Fights are framed from the side so strikes are not hidden by backs.
    if (p.engaged && foe) want += this.side * 0.75;
    else if (abs(p.turn) > 0.3) this.side = p.turn > 0 ? 1 : -1;
    this.free = view.used ? C.free : max(0, this.free - dt);
    if (own && p.lock && p.lock.hp) want = angle(p, p.lock);
    const off = wrap(want - this.yaw);
    const rate = own
      ? p.lock && p.lock.hp
        ? C.lockOn
        : this.free > 0 || abs(off) > C.behind || p.speed < 3
          ? 0
          : C.recenter * (p.mode === "wall" || p.mode === "grind" ? 2 : 1)
      : foe && p.engaged
        ? 5.5
        : p.sliding
          ? 4
          : lerp(C.follow, C.followTurn, min(1, abs(off)));
    this.yaw = wrap(this.yaw + off * (1 - exp(-rate * dt)));
    if (own) this.yaw = wrap(this.yaw + view.x);
    this.pitch = clamp(this.pitch + view.y, -0.45, 0.5);
    if (!this.free) this.pitch = damp(this.pitch, 0, own ? 1.6 : 0.8, dt);
    const fast = clamp((p.speed - 13) / 13, 0, 1);
    this.dist = damp(this.dist, lerp(C.distance, C.distanceFast, fast), 5, dt);
    // Vertical follow is loose near the ground and tight on big moves.
    this.y = damp(this.y, y, abs(y - this.y) > 2 ? 14 : 9, dt);
    this.fight = damp(this.fight, foe && dist(foe, p) < 9 ? 1 : 0, 6, dt);
    if (foe) {
      this.fx = damp(this.fx, (foe.x - x) * 0.4, 8, dt);
      this.fz = damp(this.fz, (foe.z - z) * 0.4, 8, dt);
    }
    const s = sin(this.yaw),
      c = cos(this.yaw),
      d = this.dist;
    const hx = x + this.fx * this.fight,
      hz = z + this.fz * this.fight,
      hy = this.y + 1.45;
    const high = C.height + this.pitch * d + this.fight * 0.5;
    let wx = -s * d,
      wz = -c * d;
    if (p.mode === "wall") ((wx += p.wnx * 2.6), (wz += p.wnz * 2.6));
    const cx = x + wx,
      cz = z + wz,
      cy = max(slopeTop(cx, cz) + 0.7, this.y + high);
    const t = max(0.18, clearance(x, hy, z, cx, cy, cz));
    this.clear = t < this.clear ? t : damp(this.clear, t, 4, dt);
    const cam = this.camera;
    cam.position.set(
      lerp(x, cx, this.clear),
      lerp(hy + 2.3, cy, this.clear),
      lerp(z, cz, this.clear),
    );
    this.shake = max(0, this.shake - dt * 2.4);
    const q = this.shake * this.shake * C.shake;
    cam.position.x += (Math.random() - 0.5) * q;
    cam.position.y += (Math.random() - 0.5) * q;
    // Squeezed against a wall: rise and look down at the skater instead of past.
    const tight = clamp((0.75 - this.clear) / 0.4, 0, 1);
    cam.lookAt(
      lerp(lerp(x + s * C.look, hx, this.fight * 0.7), x + s * 0.8, tight),
      lerp(hy - 0.25 - this.pitch * 2, y + 0.9, tight),
      lerp(lerp(z + c * C.look, hz, this.fight * 0.7), z + c * 0.8, tight),
    );
    const lean =
      p.mode === "wall" && abs(p.wt) > 4
        ? sideOf(p) * C.wallRoll
        : -p.turn * C.roll * (0.4 + fast);
    this.roll = damp(this.roll, lean, 7, dt);
    cam.rotateZ(this.roll);
    this.punch = damp(this.punch, 0, 9, dt);
    const fov = lerp(C.fov, C.fovFast, fast) + (p.dashT > 0 ? 5 : 0);
    this.fov = damp(this.fov, fov, 7, dt);
    cam.fov = this.fov - this.punch * 9;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
}
// +1 when the wall is on the skater's right.
const sideOf = (p) => (p.wnx * cos(p.yaw) - p.wnz * sin(p.yaw) > 0 ? 1 : -1);
