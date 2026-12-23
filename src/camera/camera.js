import { CAMERA, WATCH } from "../core/config.js";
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
    this.rise = 1; // less under a ceiling, where it cannot be lifted
    this.y = 0;
    this.dist = CAMERA.distance;
    this.fov = CAMERA.fov;
    this.fight = 0;
    this.side = 1;
    this.fx = this.fz = 0;
    this.spin = 0; // how fast it turns to watch somebody
    this.zoom = 1;
    this.down = 1; // how far it looks down where there is no room behind
    this.watching = false;
    this.ease = 1; // back behind the skater, slowly at first
    this.free = 0; // seconds left before the camera may move by itself
  }
  hit(shake, punch = 0) {
    this.shake = max(this.shake, shake);
    this.punch = max(this.punch, punch);
  }
  // Turns gently until `a`, and `b` if there is one, are in view to the right
  // of the skater at (x, z), who would hide them otherwise. Closes in on what
  // is far away. To be called before update(), each frame that it is wanted.
  watch(a, b, x, z, dt) {
    const W = WATCH,
      edge = Math.atan(
        Math.tan((this.camera.fov * Math.PI) / 360) *
          this.camera.aspect *
          W.edge,
      ),
      p = this.aside(a.rx - x, a.rz - z),
      q = b ? this.aside(b.rx - x, b.rz - z) : p,
      low = min(p, q),
      high = max(p, q),
      // The edge comes first, and somebody right beside the skater is seen
      // as it is.
      need = min(max(0, W.side - low), edge - high),
      d = Math.hypot(a.rx - x, a.rz - z),
      off = need * clamp((d - W.beside) / 2, 0, 1);
    this.swing(wrap(off), dt);
    const far = clamp((d - W.near) / (W.far - W.near), 0, 1);
    this.zoom = damp(this.zoom, lerp(1, W.zoom, far), W.close, dt);
  }
  // Turns gently to look the way `yaw` points.
  face(yaw, dt) {
    this.swing(wrap(yaw - this.yaw), dt);
    this.zoom = damp(this.zoom, 1, WATCH.close, dt);
  }
  swing(off, dt) {
    const W = WATCH,
      // Faster when it has to turn right round: a showing is short.
      most = lerp(W.turn, W.round, min(1, abs(off) / Math.PI));
    this.spin = damp(this.spin, clamp(off * W.rate, -most, most), W.soft, dt);
    this.yaw = wrap(this.yaw + this.spin * dt);
    this.watching = true;
    this.ease = 0;
  }
  // How far to the right of the middle something is, in radians, from where
  // the camera is: a wall behind the skater pushes it in.
  aside(dx, dz) {
    const s = sin(this.yaw),
      c = cos(this.yaw);
    return Math.atan2(
      dz * s - dx * c,
      dx * s + dz * c + this.dist * this.clear,
    );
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
    const watching = this.watching;
    if (!watching) {
      this.ease = min(1, this.ease + dt / WATCH.back);
      this.spin = 0;
      this.zoom = damp(this.zoom, 1, WATCH.open, dt);
      this.yaw = wrap(this.yaw + off * (1 - exp(-rate * this.ease * dt)));
    }
    this.watching = false;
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
    // On the line from the skater's head to its place, as far as that is free,
    // and higher the nearer it has to come, up to whatever hangs there.
    // Up a steep slope hy lags behind and can be in the ground.
    const head = max(hy, y + 1);
    const t = room(x, head, z, cx, max(cy, head), cz);
    this.clear = t < this.clear ? t : damp(this.clear, t, 4, dt);
    const px = lerp(x, cx, this.clear),
      py = lerp(head, max(cy, head), this.clear),
      pz = lerp(z, cz, this.clear),
      up = C.rise * (1 - this.clear),
      over = room(px, py, pz, px, py + up, pz);
    this.rise = over < this.rise ? over : damp(this.rise, over, 4, dt);
    const cam = this.camera;
    cam.position.set(px, py + up * this.rise, pz);
    this.shake = max(0, this.shake - dt * 2.4);
    const q = this.shake * this.shake * C.shake;
    cam.position.x += (Math.random() - 0.5) * q;
    cam.position.y += (Math.random() - 0.5) * q;
    // Squeezed against a wall: rise and look down at the skater instead of past.
    // (Not while it watches somebody: they are not down there.)
    this.down = damp(this.down, watching ? 0 : 1, 5, dt);
    const tight = clamp((0.75 - this.clear) / 0.4, 0, 1) * this.down;
    const lx = lerp(
        lerp(x + s * C.look, hx, this.fight * 0.7),
        x + s * 0.8,
        tight,
      ),
      lz = lerp(lerp(z + c * C.look, hz, this.fight * 0.7), z + c * 0.8, tight),
      low = lerp(hy - 0.25 - this.pitch * 2, y + 0.9, tight),
      // Pushed in it stands high. To watch somebody it looks no further down
      // from there than it does with room behind.
      level =
        cam.position.y -
        Math.hypot(lx - cam.position.x, lz - cam.position.z) * WATCH.dip;
    cam.lookAt(lx, lerp(max(low, level), low, this.down), lz);
    const lean =
      p.mode === "wall" && abs(p.wt) > 4
        ? sideOf(p) * C.wallRoll
        : -p.turn * C.roll * (0.4 + fast);
    this.roll = damp(this.roll, lean, 7, dt);
    cam.rotateZ(this.roll);
    this.punch = damp(this.punch, 0, 9, dt);
    const fov = lerp(C.fov, C.fovFast, fast) + (p.dashT > 0 ? 5 : 0);
    this.fov = damp(this.fov, fov, 7, dt);
    cam.fov = this.fov * this.zoom - this.punch * 9;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
}
// How much of the way from a to b the camera may go. Whoever stands within
// the wide margin of a wall already is held by the narrow one.
const room = (ax, ay, az, bx, by, bz) =>
  min(
    clearance(ax, ay, az, bx, by, bz),
    clearance(ax, ay, az, bx, by, bz, CAMERA.skin),
  );
// +1 when the wall is on the skater's right.
const sideOf = (p) => (p.wnx * cos(p.yaw) - p.wnz * sin(p.yaw) > 0 ? 1 : -1);
