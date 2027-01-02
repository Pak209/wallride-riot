import { CAMERA, WATCH, FINALE } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  max,
  min,
  exp,
  sign,
  hypot,
  atan2,
  sqrt,
  ceil,
  PI,
  clamp,
  lerp,
  damp,
  wrap,
  dist,
  angle,
  against,
  smooth,
} from "../core/math.js";
import {
  baseAt,
  within,
  near,
  clearance,
  slopeTop,
  wedgeTop,
} from "../core/world.js";
import { middle } from "../effects/place.js";

// A number that goes where it is sent without a jerk at either end: nearly all
// of the way in `time` seconds, and never faster than `most` a second.
class Soft {
  constructor() {
    this.set(0);
  }
  set(x) {
    this.x = x;
    this.v = 0;
  }
  to(goal, time, dt, most = 1e9) {
    const w = 4.7 / time,
      far = (most * 2) / w,
      off = clamp(this.x - goal, -far, far),
      from = this.x - off,
      j = (this.v + w * off) * dt,
      e = exp(-w * dt);
    this.v = (this.v - w * j) * e;
    return (this.x = from + (off + j) * e);
  }
}
const CHEST = 1.15, // metres above the skates
  WAYS = new Float32Array(2 * CAMERA.tries + 1), // metres free, see seek()
  // Where the skater is and will be, x, height of the head and z of each.
  PLACES = new Float32Array(3 * (CAMERA.ahead.length + 1));
let places = 0;
export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.others = null; // everybody in the match, if there is anybody
    this.round = new Soft(); // radians it stands beside `yaw`, for want of room
    this.lift = new Soft(); // metres it is higher, for the same reason
    this.tilt = new Soft(); // radians it looks further down
    this.over = new Soft(); // metres over the shoulder, + to the right
    this.ox = new Soft(); // metres away from the wall that he rides
    this.oz = new Soft();
    this.pair = new Soft(); // 0 to 1: looks at the skater and at who goes down
    this.swing = new Soft(); // radians it has gone round to the winner's front
    this.shut = new Soft(); // 0 to 1: how far that is
    this.spot = { x: 0, y: 0, z: 0, copy, add, setY, applyQuaternion };
    this.was = { x: 0, y: 0, z: 0 }; // where he was in the last picture
    this.steady = 1; // share of the shaking the player wants
    this.reset(0);
  }
  reset(yaw) {
    // The way the player has it look. The mouse turns it, and it drifts back
    // behind the skater; `round` comes on top of it.
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = 0;
    this.shake = 0;
    this.punch = 0;
    this.clear = 1;
    this.pull = 0; // how fast that changes, in shares of the way a second
    this.wide = 0.9; // so much of the way over the shoulder there is room for
    this.rise = 1; // less under a ceiling, where it cannot be lifted
    this.y = 0;
    this.dist = CAMERA.distance;
    this.fov = CAMERA.fov;
    this.fight = 0;
    this.side = 1;
    this.fx = this.fz = 0;
    this.spin = 0; // how fast it turns to watch somebody
    this.up = this.goUp = 0; // radians it looks up after them, and is to
    this.zoom = 1;
    this.down = 1; // 0 while it watches somebody, who is not down there
    this.watching = false;
    this.ease = 1; // back behind the skater, slowly at first
    this.hands = 0; // seconds left before the camera may move by itself
    this.round.set(0);
    this.lift.set(0);
    this.tilt.set(0);
    this.over.set(0);
    this.ox.set(0);
    this.oz.set(0);
    this.pair.set(0);
    this.swing.set(0);
    this.shut.set(0);
    this.goal = 0; // where `round` is going
    this.soon = 9; // metres of room there will be in a moment
    this.got = 9; // and how many there were in the last picture
    this.roomFor = 0; // seconds there has been room behind him again
    this.held = null; // where stick or keys point, from the way it looks
    this.push = 0; // how far a hand has turned it against its own way
    this.leave = 0; // seconds it does not go round after that
    this.postT = 0; // seconds a post has been in the way
    this.last = 9; // seconds since the last exchange
    this.shy = 0; // seconds it does not look over a shoulder, for want of room
    this.prey = null; // who goes down
    this.preyT = 0;
    this.veer = 0; // how far round it goes to see that
    this.far = CAMERA.distance; // and how near it stands then
    this.near = 0; // 0 to 1: somebody to fight is close by
    this.ending = 0; // 1 won, 2 lost
    this.endT = 0;
    this.from = this.arc = 0; // where it goes round from, and how far
    this.facing = 0; // where the winner looks
    this.beside = FINALE.aside; // how far to the right he stands
    this.lies = 0; // 1 if he is on the floor
    this.going = false;
    this.again = 0; // seconds until it may look for a better place
    this.lain = null; // who went down last
    this.tall = CHEST; // how high the skater's chest is, less if he lies there
  }
  hit(shake, punch = 0) {
    this.shake = max(this.shake, shake);
    this.punch = max(this.punch, punch);
  }
  // Which way it stands and looks, but for a glance to the side.
  get at() {
    return this.yaw + this.round.x;
  }
  // What the stick and the keys are measured from: the way it looks. But if it
  // goes round by itself while a way is held, that stays what it was, so that a
  // wall never steers anybody.
  get steer() {
    return this.held == null ? this.at : this.yaw;
  }
  // To be told where stick or keys point, null if nowhere, each time they were
  // read from `steer`. A new way is meant as it is seen, and what is seen is the
  // player's own view from then on. Returns by how much `aim` has to be turned.
  holds(aim) {
    if (aim == null) return ((this.held = null), 0);
    const way = wrap(aim - this.steer),
      was = this.held;
    if (was != null && abs(wrap(way - was)) < CAMERA.anew) return 0;
    const by = was == null ? 0 : this.round.x;
    this.held = way;
    this.take(this.round.x);
    return by;
  }
  // So much of what it has gone round is now the player's own view.
  take(by) {
    this.yaw = wrap(this.yaw + by);
    this.round.x -= by;
    this.goal -= by;
  }
  // Somebody goes down: both stay in the picture until it runs on again.
  fell(b, time = CAMERA.ko) {
    this.prey = this.lain = b;
    this.preyT = time;
    this.veer = null;
  }
  // The match is over. After a defeat it is calmer and waits for the body.
  // `report` is how much of the picture's width the report takes.
  finale(won, report = 0) {
    this.ending = won ? 1 : 2;
    this.beside = clamp(2 * report - 0.78, FINALE.aside, 0.7);
    this.endT = 0;
    this.going = false;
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
    this.swingTo(wrap(off), dt);
    const far = clamp((d - W.near) / (W.far - W.near), 0, 1);
    // Of two, by the nearer one: a fight stays whole.
    const e = b ? Math.hypot(b.rx - x, b.rz - z) : d,
      close = min(far, clamp((e - W.near) / (W.far - W.near), 0, 1));
    // It looks up after somebody in the air, and closes in only as far as that
    // leaves them in the picture.
    const o = this.camera.position,
      half = (this.fov * Math.PI) / 360,
      up = Math.atan2(a.ry + 1 - o.y, Math.hypot(a.rx - o.x, a.rz - o.z)),
      over = up + W.dip;
    this.goUp = clamp(over - half * this.zoom * W.high, 0, W.up);
    const least = min(1, (over - this.goUp) / (half * W.top));
    const zoom = max(least, lerp(1, W.zoom, close));
    this.zoom = damp(this.zoom, zoom, W.close, dt);
  }
  // Turns gently to look the way `yaw` points.
  face(yaw, dt) {
    this.swingTo(wrap(yaw - this.yaw), dt);
    this.zoom = damp(this.zoom, 1, WATCH.close, dt);
  }
  swingTo(off, dt) {
    const W = WATCH,
      // Faster when it has to turn right round: a showing is short.
      most = lerp(W.turn, W.round, min(1, abs(off) / Math.PI));
    this.take(this.round.x);
    this.spin = damp(this.spin, clamp(off * W.rate, -most, most), W.soft, dt);
    this.yaw = wrap(this.yaw + this.spin * dt);
    this.watching = true;
    this.ease = 0;
  }
  // How far to the right of the middle something is, in radians, from where
  // the camera is: a wall behind the skater pushes it in.
  aside(dx, dz) {
    const s = sin(this.at),
      c = cos(this.at);
    return Math.atan2(
      dz * s - dx * c,
      dx * s + dz * c + this.dist * this.clear,
    );
  }
  // `view` is how far the player turned it this frame. `own` is false in the
  // classic scheme, where it always stays behind the skater.
  update(p, x, y, z, dt, view, own) {
    // A picture without a place shows the last one, and leaves nothing behind.
    if (!Number.isFinite(x + y + z + p.yaw + p.speed)) return;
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
    this.hands = view.used ? C.free : max(0, this.hands - dt);
    // While a thumb slides from blow to blow it cannot steer the view: that
    // stays on whoever the blows are for.
    const held = p.lock?.hp ? p.lock : this.hold && p.tgt?.hp ? p.tgt : null;
    if (own && held) want = angle(p, held);
    const off = wrap(want - this.yaw);
    const rate = own
      ? held
        ? C.lockOn
        : this.hands > 0 || abs(off) > C.behind || p.speed < 3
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
    if (own) this.turned(view.x, dt);
    this.pitch = clamp(this.pitch + view.y, -0.45, 0.5);
    if (!this.hands) this.pitch = damp(this.pitch, 0, own ? 1.6 : 0.8, dt);
    const fast = clamp((p.speed - 13) / 13, 0, 1);
    this.dist = damp(this.dist, lerp(C.distance, C.distanceFast, fast), 5, dt);
    // Vertical follow is loose near the ground and tight on big moves.
    this.y = damp(this.y, y, abs(y - this.y) > 2 ? 14 : 9, dt);
    this.fight = damp(this.fight, foe && dist(foe, p) < 9 ? 1 : 0, 6, dt);
    if (foe) {
      this.fx = damp(this.fx, (foe.x - x) * 0.4, 8, dt);
      this.fz = damp(this.fz, (foe.z - z) * 0.4, 8, dt);
    }
    this.tall = damp(this.tall, p.hp > 0 ? CHEST : FINALE.low, 9, dt);
    const near = this.exchange(p, x, z, dt),
      ko = this.falling(x, z, dt),
      hx = x + this.fx * this.fight,
      hz = z + this.fz * this.fight,
      hy = this.y + 1.45,
      // Up a steep slope hy lags behind and can be in the ground.
      head = max(hy, y + 1),
      d = lerp(this.dist - C.close * near, this.far, ko),
      high = this.y + C.height + this.pitch * d + this.fight * 0.5,
      // Off the wall that he rides.
      rides = p.mode === "wall" ? C.offWall : 0,
      ox = this.ox.to(rides && p.wnx * rides, C.wallIn, dt),
      oz = this.oz.to(rides && p.wnz * rides, C.wallIn, dt);
    // Round to where there is room, if there is not enough behind him.
    if (watching || this.going) this.goal = 0;
    else this.seek(p, x, head, z, d, high, ox, oz, foe, dt);
    // Faster while it is squeezed: there is nothing to be seen from there.
    const tight = smooth((2 - min(this.dist * this.clear, this.soon)) / 1.2);
    this.round.to(
      this.goal,
      lerp(C.round, C.roundNow, tight),
      dt,
      lerp(C.fastest, C.fastestNow, tight),
    );
    const cam = this.camera,
      E = FINALE,
      shut = this.ending ? this.closing(p, x, y, z, view, dt, ko) : 0,
      a = this.going ? this.from + this.swing.x : this.at + ko * this.veer,
      s = sin(a),
      c = cos(a),
      back = lerp(d, E.far, shut);
    // First to the side, over a shoulder, and from there back, as far as both
    // are free. A post that is only passing by does not count.
    let sx = x,
      sz = z;
    const over = this.over.x * (1 - shut);
    if (abs(over) > 0.01) {
      const k =
        room(x, head, z, x - c * over, head, z + s * over, C.thin) * 0.9;
      // Past a corner there is room at once, but it takes its time.
      this.wide = k < this.wide ? k : damp(this.wide, k, C.widen, dt);
      sx -= c * over * this.wide;
      sz += s * over * this.wide;
    } else this.wide = 0.9;
    const cx = sx - s * back + ox * (1 - shut),
      cz = sz - c * back + oz * (1 - shut),
      cy = max(
        above(sx, head, sz, cx, lerp(high + ko * 0.35, y + E.high, shut), cz),
        lerp(head, 0, shut),
      ),
      t = this.reach(sx, head, sz, cx, cy, cz, dt),
      // It would rather not come so near to a wall, but there is no hurry.
      wide = min(t, room(sx, head, sz, cx, cy, cz, C.thin)),
      rush = this.comes(sx, head, sz, cx, cy, cz, dt);
    this.got = wide < 1 ? wide * back : 9;
    // No looking over a shoulder where there is no room for it.
    this.shy = abs(over) > 0.1 && this.got < C.near ? C.back : this.shy - dt;
    // In front of what is coming, off a wall that is near, or out again. It gets
    // going and stops softly, but what really is in the way stops it at once.
    const go = rush
      ? -rush
      : (wide - this.clear) *
        (wide < this.clear ? C.shies : lerp(10, 4, min(1, this.clear * 2)));
    this.pull = damp(this.pull, go, C.eases, dt);
    this.clear += this.pull * dt;
    if (this.clear > t) ((this.clear = t), (this.pull = min(0, this.pull)));
    if (this.clear < 0) this.clear = this.pull = 0;
    const px = lerp(sx, cx, this.clear),
      py = lerp(head, cy, this.clear),
      pz = lerp(sz, cz, this.clear),
      chest = y + this.tall,
      flat = hypot(px - x, pz - z),
      // Where it still is too near, it goes up, as far as nothing hangs there
      // and he stays in the picture.
      up =
        max(
          0,
          chest +
            min(sqrt(max(0, C.near * C.near - flat * flat)), flat * C.over) -
            py,
        ) *
        (1 - shut);
    this.lift.to(
      up,
      up > this.lift.x
        ? hurry(1.7 - hypot(flat, py + this.lift.x - chest))
        : C.liftOut,
      dt,
    );
    const top = room(px, py, pz, px, py + this.lift.x, pz);
    this.rise = top < this.rise ? top : damp(this.rise, top, 4, dt);
    cam.position.set(px, py + this.lift.x * this.rise, pz);
    this.shake = max(0, this.shake - dt * 2.4);
    const q = this.shake * this.shake * C.shake * (1 - shut) * this.steady;
    cam.position.x += (Math.random() - 0.5) * q;
    cam.position.y += (Math.random() - 0.5) * q;
    // It looks past the skater, at the gap between two in a fight. (Not down at
    // him while it watches somebody: they are not down there.)
    this.down = damp(this.down, watching ? 0 : 1, 5, dt);
    const fight = this.fight * 0.7 * smooth((flat - 0.8) / 1.4),
      lx = lerp(x + s * C.look, hx, fight),
      lz = lerp(z + c * C.look, hz, fight),
      ly = hy - 0.25 - this.pitch * 2,
      qx = cam.position.x,
      qy = cam.position.y,
      qz = cam.position.z;
    let way = atan2(lx - qx, lz - qz),
      dip = atan2(qy - ly, hypot(lx - qx, lz - qz));
    if (watching) dip = min(dip, WATCH.dip);
    // His chest stays in the picture, but never by looking down steeply.
    const chestAt = atan2(qy - chest, max(0.05, flat)),
      more = max(0, min(C.steep, chestAt - C.inside) - dip) * this.down;
    this.tilt.to(
      more,
      more > this.tilt.x
        ? hurry((chestAt - dip - this.tilt.x - C.inside) * 5)
        : C.liftOut,
      dt,
    );
    dip = min(dip + this.tilt.x, max(dip, C.steep));
    if (ko) {
      // Rather at the one who falls than at the one who stands.
      const mx = lerp(x, this.spot.x, 0.6) - qx,
        mz = lerp(z, this.spot.z, 0.6) - qz,
        my = lerp(chest, this.spot.y, 0.5);
      way += clamp(wrap(atan2(mx, mz) - way), -C.koTurn, C.koTurn) * ko;
      dip = lerp(dip, clamp(atan2(qy - my, hypot(mx, mz)), -0.3, C.steep), ko);
    }
    // Whatever it looks at, he stays in the picture.
    if (!watching && flat > 0.3) {
      const half = (this.fov * PI) / 360,
        wide = Math.atan(Math.tan(half) * cam.aspect) * C.hold,
        to = atan2(x - qx, z - qz);
      way = to + clamp(wrap(way - to), -wide, wide);
      dip = max(
        dip,
        lerp(dip, min(C.steep, chestAt - half * C.hold), this.down),
      );
    }
    if (shut) {
      // He stands to the right, where the report leaves room.
      const wide = Math.tan((E.fov * PI) / 360) * cam.aspect,
        left = cam.aspect > 1.3 ? Math.atan(this.beside * wide) : 0,
        ey = y + lerp(E.look, E.low, this.lies);
      way += wrap(atan2(x - qx, z - qz) + left - way) * shut;
      dip = lerp(dip, atan2(qy - ey, max(0.05, flat)), shut);
    }
    cam.lookAt(
      qx + sin(way) * cos(dip),
      qy - sin(dip),
      qz + cos(way) * cos(dip),
    );
    const lean =
      p.mode === "wall" && abs(p.wt) > 4
        ? sideOf(p) * C.wallRoll
        : -p.turn * C.roll * (0.4 + fast);
    this.roll = damp(this.roll, this.ending ? 0 : lean, 7, dt);
    cam.rotateZ(this.roll);
    this.punch = damp(this.punch, 0, 9, dt);
    this.up = damp(this.up, watching ? this.goUp : 0, WATCH.lift, dt);
    if (this.up > 1e-4) cam.rotateX(this.up);
    const fov = lerp(C.fov, C.fovFast, fast) + (p.dashT > 0 ? 5 : 0);
    this.fov = damp(this.fov, fov, 7, dt);
    cam.fov = lerp(this.fov * this.zoom - this.punch * 9, E.fov, shut);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  // The player's own hand comes first: the view turns by as much, at once. If
  // it had gone round by itself, that is his view now, all of it or, while he
  // holds a way to go, as much of it as he turns. And if he turns it back
  // against a wall, it stays there for a while.
  turned(by, dt) {
    const C = CAMERA;
    this.leave = max(0, this.leave - dt);
    this.push = max(0, this.push - (C.touch / 0.3) * dt);
    if (!by || this.ending) return;
    const left = this.goal - this.round.x;
    this.take(
      this.held == null ? this.round.x : clamp(this.round.x, -abs(by), abs(by)),
    );
    if (this.held == null) this.round.v = 0;
    this.yaw = wrap(this.yaw + by);
    if (by * left < 0) this.push += abs(by);
    if (this.push > C.touch) ((this.leave = C.free), (this.round.v = 0));
  }
  // How much of the way back it may go. A post is no wall: it only must not be
  // inside of one.
  reach(ax, ay, az, bx, by, bz, dt) {
    const { thin, skin } = CAMERA,
      t = free(ax, ay, az, bx, by, bz, thin),
      q = free(ax, ay, az, bx, by, bz, 0);
    this.postT = q < t - 1e-3 ? min(1, this.postT + dt) : 0;
    ONE[0] = inPost(lerp(ax, bx, t), lerp(ay, by, t), lerp(az, bz, t));
    // In front of that one, whatever other post is nearer.
    return ONE[0]
      ? min(t, clearance(ax, ay, az, bx, by, bz, skin, 0, ONE, 1, 0))
      : t;
  }
  // What will be between it and him in a moment, a corner or a post he goes
  // round, it is in front of by then. Returns how fast it has to draw in for that,
  // in shares of the way a second. He is taken to go on as he just did, which is
  // along the wall if he rides one, and the camera with him.
  comes(ax, ay, az, bx, by, bz, dt) {
    const { soon, sees, thin, skin } = CAMERA,
      a = this.was,
      f = 1 / max(dt, 1e-4),
      vx = (ax - a.x) * f,
      vy = (ay - a.y) * f,
      vz = (az - a.z) * f,
      v = hypot(vx, vz);
    ((a.x = ax), (a.y = ay), (a.z = az));
    let most = 0;
    // Neither for whoever stands nor for whoever was put somewhere else.
    if (v < 2 || hypot(v, vy) > 60) return 0;
    gather(ax, az, hypot(bx - ax, bz - az) + 1 + v * sees);
    for (let t = soon; t < sees + 0.001; t += soon) {
      const x = ax + vx * t,
        z = az + vz * t,
        // Neither into a ramp that he comes to nor, in a fall, into the ground.
        y = max(ay + vy * t, slopeTop(x, z) + 1),
        cx = bx + vx * t,
        cz = bz + vz * t,
        cy = above(x, y, z, cx, by + y - ay, cz);
      // He does not go through walls, and which way he goes there nobody knows.
      // (Whoever rides one touches it: only the narrow margin counts.)
      if (clearance(ax, ay, az, x, y, z, skin, thin, NEAR, nears, 0) < 1) break;
      most = max(
        most,
        (this.clear - free(x, y, z, cx, cy, cz, thin, NEAR, nears)) / t,
      );
    }
    return most;
  }
  // Metres free if it stands `a` round from where the player has it, for a head
  // that is at (x, head, z).
  behind(a, x, head, z, d, high, ox, oz, thin) {
    a += this.yaw;
    const bx = x - sin(a) * d + ox,
      bz = z - cos(a) * d + oz;
    return (
      d *
      rough(
        x,
        head,
        z,
        bx,
        max(above(x, head, z, bx, high, bz), head),
        bz,
        thin,
      )
    );
  }
  // Where the skater will be `t` seconds from now, on into PLACES: round a corner
  // or along a wall that he comes to, whichever way he gets furthest.
  goes(p, t) {
    const x = PLACES[0],
      y = PLACES[1],
      z = PLACES[2],
      fx = (thrown(p) ? p.kvx : p.vx || 0) * t,
      fy = p.mode === "air" ? (thrown(p) ? p.kvy : p.vy || 0) * t : 0,
      fz = (thrown(p) ? p.kvz : p.vz || 0) * t,
      far = hypot(fx, fz);
    let most = -1,
      bx = x,
      by = y,
      bz = z;
    for (let i = 0; i < 5 && most < 0.95; i++) {
      // Straight on, a step to either side of that, along x, along z.
      const aside = i === 1 ? 0.7 : i === 2 ? -0.7 : 0,
        sx = far > 1 ? (fz / far) * aside : 0,
        sz = far > 1 ? (-fx / far) * aside : 0;
      if (aside && rough(x, y, z, x + sx, y, z + sz, CAMERA.thin) < 1) continue;
      const gx = i === 4 ? 0 : fx,
        gz = i === 3 ? 0 : fz,
        ax = x + sx,
        az = z + sz,
        k = rough(ax, y, az, ax + gx, y + fy, az + gz, CAMERA.thin) * 0.98,
        on = far ? (k * (gx * fx + gz * fz)) / (far * far) : k;
      if (on > most + 0.05)
        ((most = on),
          (bx = ax + gx * k),
          (by = y + fy * k),
          (bz = az + gz * k));
    }
    PLACES[places++] = bx;
    PLACES[places++] = by;
    PLACES[places++] = bz;
  }
  // The same for where he is and where he will be, whatever is least.
  free(a, d, high, ox, oz, thin, n = places) {
    let f = d;
    for (let i = 0; i < n && f > 0.1; i += 3)
      f = min(
        f,
        this.behind(
          a,
          PLACES[i],
          PLACES[i + 1],
          PLACES[i + 2],
          d,
          high + PLACES[i + 1] - PLACES[1],
          ox,
          oz,
          thin,
        ),
      );
    return f;
  }
  // Which way round there is room, if there is too little behind the skater, or
  // will be in a moment: the shortest way, but to the side it is on already, and
  // rather to where he is going or fighting.
  seek(p, x, head, z, d, high, ox, oz, foe, dt) {
    const C = CAMERA,
      now = this.goal,
      need = min(C.room, d),
      n = C.tries,
      // A post counts if it stays in the way.
      thin = this.postT > C.post || p.speed < 4 ? 0 : C.thin;
    ((PLACES[0] = x), (PLACES[1] = head), (PLACES[2] = z), (places = 3));
    const v = thrown(p) ? hypot(p.kvx, p.kvz) : hypot(p.vx || 0, p.vz || 0);
    gather(x, z, d + 1 + v * C.ahead.at(-1));
    if (p.mode === "ground" || p.mode === "air")
      for (const t of C.ahead) this.goes(p, t);
    // The search is a rough one: where it stands, what it has seen counts.
    const at = this.round.x / C.step + n,
      here = ceil(at - 0.5),
      straight = min(
        this.free(0, d, high, ox, oz, thin),
        here === n ? this.got : 9,
      );
    this.soon =
      now || straight < need
        ? this.free(this.round.x, d, high, ox, oz, thin, min(places, 6))
        : 9;
    if (this.leave > 0) return void (this.goal = this.round.x);
    if (!now && straight >= need) return;
    this.roomFor = straight >= need + C.spare ? this.roomFor + dt : 0;
    if (now && this.roomFor > C.back) return void (this.goal = 0);
    // How much room there is all the way round. It does not go through a place
    // where there is none to get to one where there is.
    for (let k = 0; k <= 2 * n; k++)
      WAYS[k] =
        k === n ? straight : this.free((k - n) * C.step, d, high, ox, oz, thin);
    if (here >= 0 && here <= 2 * n) WAYS[here] = min(WAYS[here], this.got);
    const look = foe ? angle(p, foe) : p.yaw,
      looks = foe || (p.speed > 5 && p.mode !== "wall") ? 0.35 : 0;
    let most = -1e9;
    for (let k = 0; k <= 2 * n; k++) {
      const a = (k - n) * C.step;
      let least = need;
      for (let i = ceil(min(at, k)); i <= max(at, k); i++)
        if (i >= 0 && i <= 2 * n) least = min(least, WAYS[i]);
      const worth =
        min(WAYS[k], need) +
        least * 0.6 -
        abs(a) * 0.6 -
        (a * now < 0 ? 0.4 : 0) +
        (abs(a - now) < 0.1 ? 0.3 : 0) -
        abs(wrap(look - this.yaw - a)) * looks;
      if (worth > most) ((most = worth), (this.goal = a));
    }
  }
  // Somebody to fight close by: over the shoulder on the side where he is seen
  // already, else on that of the right arm, which strikes hardest. That side is
  // kept as long as the exchange lasts. Returns 0 to 1, how close it is.
  exchange(p, x, z, dt) {
    const C = CAMERA;
    let b = null,
      d = this.last < C.exchange ? C.fightEnd : C.fight;
    if (this.others && p.hp > 0 && !this.ending)
      for (const o of this.others) {
        // Whoever has just gone down is not hidden behind his back either.
        if (!against(p, o) && !(o === this.lain && o.ko > 0)) continue;
        if (abs(o.y - p.y) > 2) continue;
        const f = dist(p, o);
        if (f < d) ((d = f), (b = o));
      }
    this.last = b ? 0 : min(9, this.last + dt);
    if (!b) {
      this.over.to(0, C.fightOut, dt);
      return (this.near = damp(this.near, 0, 5, dt));
    }
    const s = sin(this.at),
      c = cos(this.at),
      dx = (b.rx ?? b.x) - x,
      dz = (b.rz ?? b.z) - z,
      right = dz * s - dx * c,
      deep = dx * s + dz * c,
      wide = atan2(right * (deep < 0 ? -1 : 1), abs(deep));
    // A new exchange, or the last one is long enough ago.
    if (abs(this.over.x) < 0.05) this.side = abs(wide) > 0.12 ? sign(wide) : 1;
    const need =
      1 - smooth((abs(wide) - C.apart[0]) / (C.apart[1] - C.apart[0]));
    if (this.shy > 0) this.over.to(0, C.roundNow, dt);
    else this.over.to(this.side * C.shoulder * need, C.fightIn, dt);
    return (this.near = damp(this.near, 1, 5, dt));
  }
  // Keeps count of who goes down and where he is drawn. Returns 0 to 1, how much
  // of the picture is about him.
  falling(x, z, dt) {
    const C = CAMERA,
      b = this.prey,
      at = this.spot;
    if (!b) return 0;
    this.preyT -= dt;
    const on = this.preyT > 0 && !this.going,
      k = this.pair.to(on ? 1 : 0, on ? C.koIn : C.koOut, dt);
    if (!on && k < 0.004) {
      this.prey = null;
      this.pair.set(0);
      return 0;
    }
    // Once he has vanished it goes by where he was.
    if (on || b.hp > 0 || b.ko > 0) {
      if (b.hips && b.root) {
        middle(b, at);
        at.y += min(0.9, b.hips.position.y);
      } else
        ((at.x = b.rx ?? b.x),
          (at.y = (b.ry ?? b.y) + 0.9),
          (at.z = b.rz ?? b.z));
    }
    const dx = at.x - x,
      dz = at.z - z,
      off = wrap(atan2(dx, dz) - this.at);
    if (this.veer == null)
      this.veer = sign(off) * clamp(abs(off) - C.koSide, 0, C.koTurn);
    // As near as both fit in, and nobody flies into the lens.
    const s = sin(this.at + this.veer),
      c = cos(this.at + this.veer);
    this.far = clamp(
      max((abs(dz * s - dx * c) + 1.4) / 1.6, C.koFree - dx * s - dz * c),
      C.koNear,
      C.koFar,
    );
    return clamp(k, 0, 1);
  }
  // The end: he comes down and to rest, then it goes round to his front, the way
  // that is free. Returns 0 to 1, how far it is there.
  closing(p, x, y, z, view, dt, ko) {
    const E = FINALE,
      lost = this.ending > 1,
      out = !p.hp;
    this.endT += dt;
    if (!this.going) {
      const rest = out
          ? hypot(p.kvx || 0, p.kvz || 0) < 1.5
          : p.mode === "ground",
        wait = lost ? E.rest : E.wait;
      if (!(
        (rest && this.endT > wait) ||
        this.endT > E.latest + (lost ? 0.6 : 0)
      ))
        return 0;
      this.going = true;
      // From where it stands, which may be turned aside for a knock-out.
      this.from = this.at + ko * (this.veer || 0);
      this.again = E.again;
      this.lies = out ? 1 : 0;
      // Whoever has won turns round to who has been behind him all the time.
      this.facing = p.yaw + (lost && !out ? 0 : PI);
      this.arc = this.front(this.facing, p, x, y, z);
    } else if (
      (this.again -= dt) < 0 &&
      (this.clear < 0.45 ||
        this.stands(this.from + this.swing.x, p, x, z, 1) > 0.5)
    ) {
      // Something is in the way after all, or somebody who stays there.
      this.again = E.again;
      this.from += this.swing.x;
      this.swing.x = 0;
      this.arc = this.front(this.facing, p, x, y, z);
    }
    // The hand still turns it.
    this.from += view.x;
    const time = lost ? E.calm : E.swing;
    this.swing.to(this.arc, time, dt);
    return this.shut.to(1, time * 0.9, dt);
  }
  // How much of him somebody else hides from there, 0 to 1. Whoever goes faster
  // than `pace` is not counted.
  stands(a, p, x, z, pace) {
    const { far, gap } = FINALE,
      s = -sin(a),
      c = -cos(a);
    let much = 0;
    if (this.others)
      for (const o of this.others) {
        if (o === p || !(o.hp > 0 || o.ko > 0)) continue;
        const vx = o.hp > 0 ? o.vx || 0 : 0,
          vz = o.hp > 0 ? o.vz || 0 : 0;
        if (hypot(vx, vz) > pace) continue;
        // He rolls on a little, too.
        const dx = (o.rx ?? o.x) + vx * 0.3 - x,
          dz = (o.rz ?? o.z) + vz * 0.3 - z,
          on = dx * s + dz * c;
        if (on > 0.3 && on < far + 0.4)
          much = max(much, 1 - abs(dx * c - dz * s) / gap);
      }
    return much;
  }
  // How far to go round to stand before somebody who looks along `yaw`, to the
  // side of his face where there is most room, and on the way there.
  front(yaw, p, x, y, z) {
    const E = FINALE,
      d = E.far + 0.2,
      head = y + 1.2,
      // He rolls on a little.
      fx = p.hp ? (p.vx || 0) * 0.3 : 0,
      fz = p.hp ? (p.vz || 0) * 0.3 : 0,
      k = room(x, head, z, x + fx, head, z + fz, 0) * 0.9,
      from = this.from - this.yaw;
    gather(x, z, d + 1 + hypot(fx, fz));
    ((PLACES[0] = x), (PLACES[1] = head), (PLACES[2] = z), (places = 6));
    ((PLACES[3] = x + fx * k), (PLACES[4] = head), (PLACES[5] = z + fz * k));
    let best = 0,
      most = -1e9;
    for (let k = 0; k < 10; k++) {
      const beside = (k & 1 ? -1 : 1) * (E.side + (k >> 1) * 0.35),
        to = wrap(yaw + PI + beside - this.from),
        f = min(E.far, this.free(from + to, d, y + E.high, 0, 0, 0));
      for (let far = 0; far < 2; far++) {
        const arc = far ? to - sign(to) * 2 * PI : to;
        let least = 2;
        for (let i = 1; i < 5; i++)
          least = min(
            least,
            this.free(from + (arc * i) / 5, d, y + E.high, 0, 0, 0),
          );
        const w =
          f * 2 +
          least * 2 -
          abs(arc) * 0.35 -
          (k >> 1) * 0.3 +
          // What he holds in his right hand hides his face from that side.
          (p.gear && beside > 0 ? E.free : 0) -
          this.stands(this.from + to, p, x, z, 99) * E.apart;
        if (w > most) ((most = w), (best = arc));
      }
    }
    return best;
  }
}
// Knocked out: the rules have let go of him, and falls.js says how he flies.
const thrown = (p) => !(p.hp > 0) && p.kvx != null;
// Seconds to go up or to look down, less the more there is need, 0 to 1.
const hurry = (k) => lerp(CAMERA.liftIn, CAMERA.liftNow, smooth(k));
// How much of the way from a to b the camera may go, just off the walls. `list`
// has the first `n` solids to look at, if they are known.
const free = (ax, ay, az, bx, by, bz, thin, list, n) =>
  min(
    clearance(ax, ay, az, bx, by, bz, CAMERA.skin, thin, list, n, 0),
    slopes(ax, ay, az, bx, by, bz),
  );
// The same well off the walls. Whoever stands within that wide margin already is
// held by the narrow one.
const room = (ax, ay, az, bx, by, bz, thin) =>
  min(
    clearance(ax, ay, az, bx, by, bz, undefined, thin, undefined, undefined, 0),
    free(ax, ay, az, bx, by, bz, thin),
  );
// The same, but only past what gather() has found, for many ways at once.
const NEAR = [],
  AROUND = [],
  RAMPS = [];
let nears = 0;
const gather = (x, z, r) => {
  nears = 0;
  for (const b of within(x - r, x + r, z - r, z + r, AROUND))
    if (abs(x - b.x) < b.hx + r && abs(z - b.z) < b.hz + r) NEAR[nears++] = b;
};
const rough = (ax, ay, az, bx, by, bz, thin) =>
  min(
    clearance(ax, ay, az, bx, by, bz, undefined, thin, NEAR, nears, 0),
    free(ax, ay, az, bx, by, bz, thin, NEAR, nears),
  );
// Which part of the way from a to b is over a ramp, from `enters` to `leaves`;
// false if none is.
let enters = 0,
  leaves = 1;
const crosses = (w, ax, az, dx, dz, pad) => {
  enters = 0;
  leaves = 1;
  for (let k = 0; k < 2; k++) {
    const o = k ? az - w.z : ax - w.x,
      d = k ? dz : dx,
      h = (k ? w.hz : w.hx) + pad;
    if (abs(d) < 1e-6) {
      if (abs(o) > h) return false;
      continue;
    }
    const p = (-h - o) / d,
      q = (h - o) / d;
    enters = max(enters, min(p, q));
    leaves = min(leaves, max(p, q));
  }
  return enters < leaves;
};
// How much of that way it may go until it is in a bank or a ramp. The sides of a
// ramp are walls.
const slopes = (ax, ay, az, bx, by, bz) => {
  const { skin, low } = CAMERA,
    dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  let t = 1;
  within(
    min(ax, bx) - skin,
    max(ax, bx) + skin,
    min(az, bz) - skin,
    max(az, bz) + skin,
    RAMPS,
    "wedges",
  );
  for (const w of RAMPS) {
    if (!crosses(w, ax, az, dx, dz, skin)) continue;
    // Whoever stands right at its side is held by the side itself.
    if (!enters && !crosses(w, ax, az, dx, dz, 0)) continue;
    const top = (f) => wedgeTop(w, ax + dx * f, az + dz * f) + low,
      p = ay + dy * enters - top(enters),
      q = ay + dy * leaves - top(leaves);
    if (p < 0) t = min(t, enters);
    else if (q < 0) t = min(t, enters + ((leaves - enters) * p) / (p - q));
  }
  // Banks have no edges: step along the way, and then look closer.
  for (let k = 1; k <= 8; k++) {
    let f = k / 8;
    if (f - 1 / 8 > t) break;
    if (ay + dy * f >= baseAt(ax + dx * f, az + dz * f) + low) continue;
    for (let s = 1 / 16; s > 0.008; s /= 2)
      f += ay + dy * f >= baseAt(ax + dx * f, az + dz * f) + low ? s : -s;
    return min(t, max(0, f));
  }
  return t;
};
// How high it has to be at b, `by` or more: over banks, and over a ramp that it
// gets to from above. One whose side is in the way is a wall, see above.
const above = (ax, ay, az, bx, by, bz) => {
  let h = max(by, baseAt(bx, bz) + 0.7);
  for (const w of near(bx, bz).wedges) {
    const deep = min(w.hx - abs(bx - w.x), w.hz - abs(bz - w.z));
    if (deep <= 0 || !crosses(w, ax, az, bx - ax, bz - az, 0)) continue;
    const at = wedgeTop(w, ax + (bx - ax) * enters, az + (bz - az) * enters);
    if (!enters || ay + (by - ay) * enters > at + CAMERA.low)
      h = max(h, wedgeTop(w, bx, bz) + CAMERA.low + min(0.5, deep));
  }
  return h;
};
// The post that a point is in, or null.
const ONE = [null];
const inPost = (x, y, z) => {
  const { thin, skin } = CAMERA;
  for (const b of near(x, z, skin).boxes)
    if (
      b.hx < thin &&
      b.hz < thin &&
      abs(x - b.x) < b.hx + skin &&
      abs(z - b.z) < b.hz + skin &&
      y > b.base - skin &&
      y < b.top + skin
    )
      return b;
  return null;
};
// +1 when the wall is on the skater's right.
const sideOf = (p) => (p.wnx * cos(p.yaw) - p.wnz * sin(p.yaw) > 0 ? 1 : -1);
// As much of a vector as middle() asks for.
function copy(v) {
  this.x = v.x;
  this.y = v.y;
  this.z = v.z;
  return this;
}
function add(v) {
  this.x += v.x;
  this.y += v.y;
  this.z += v.z;
  return this;
}
function setY(y) {
  this.y = y;
  return this;
}
function applyQuaternion(q) {
  const { x, y, z } = this,
    tx = 2 * (q.y * z - q.z * y),
    ty = 2 * (q.z * x - q.x * z),
    tz = 2 * (q.x * y - q.y * x);
  this.x = x + q.w * tx + q.y * tz - q.z * ty;
  this.y = y + q.w * ty + q.z * tx - q.x * tz;
  this.z = z + q.w * tz + q.x * ty - q.y * tx;
  return this;
}
