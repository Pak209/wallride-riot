import { COMBAT, POWER, FOE, STUNT } from "../core/config.js";
import {
  sin,
  cos,
  abs,
  min,
  max,
  hypot,
  exp,
  clamp,
  wrap,
  dist,
  angle,
  damp,
  against,
} from "../core/math.js";
import { groundAt, canReach } from "../core/world.js";
import { addFlow, leaveGround, speedOf, dashesOf } from "../movement/skate.js";
import { dropStunt, breakChain } from "../movement/stunts.js";
import { MOVES } from "./moves.js";
import {
  WEAPON,
  throwRing,
  fireSling,
  spendGear,
  tierDamage,
} from "../weapons/weapons.js";
import { ITEM, RUSH, TIERS } from "../core/config.js";
import { strikeDrones, droneNear } from "../core/rush.js";

// Best target by distance and by where the player is pointing.
export function acquire(a, sim, I) {
  if (a.lock && a.lock.hp > 0 && dist(a, a.lock) < COMBAT.targetRange + 3)
    return a.lock;
  const face = I && I.aim != null ? I.aim : a.yaw + (I ? I.steer * 0.5 : 0);
  let best = null,
    score = 1e9;
  for (const b of sim.team) {
    if (!against(a, b) || b.down > 0.15) continue;
    const d = dist(a, b),
      off = abs(wrap(angle(a, b) - face));
    if (
      d > COMBAT.targetRange ||
      abs(a.y - b.y) > 4 ||
      (off > COMBAT.targetArc && d > 2.4)
    )
      continue;
    const s = d + off * 1.8 - (b === a.tgt && a.hitT > 0 ? 2 : 0);
    if (s < score) ((score = s), (best = b));
  }
  return best;
}
export function startMove(a, id, sim, I) {
  const mv = MOVES[id];
  a.move = mv;
  a.mt = 0;
  a.hitMask = 0;
  a.landed = false;
  a.charge = 0;
  a.multi = 0;
  a.buf = "";
  a.parry = 0;
  a.sliding = false;
  if (mv.safe) a.inv = max(a.inv, mv.safe);
  a.tgt =
    (mv.gear && !mv.close) || mv.plunge || mv.wave || id === "spin"
      ? null
      : acquire(a, sim, I);
  const aim = I && I.aim != null ? I.aim : a.yaw;
  let prey = mv.plunge || mv.wave ? null : droneNear(sim, a, RUSH.assist, aim);
  if (prey && a.tgt) {
    if (a.tgt !== a.lock && dist(a, prey) < dist(a, a.tgt)) a.tgt = null;
    else prey = null;
  }
  // With nobody in reach, a swing goes where the stick points.
  if (!a.tgt && I && I.aim != null && (a.mode === "ground" || a.mode === "air"))
    a.yaw = I.aim;
  a.engage =
    a.tgt && !mv.drive && !mv.rise && a.mode !== "wall" && a.mode !== "grind"
      ? 1
      : 0;
  a.bank = max(a.engaged ? a.bank : 0, hypot(a.vx, a.vz));
  a.engaged = !!a.engage;
  if (!a.engage && a.tgt && a.mode !== "wall" && a.mode !== "grind") {
    const turn = clamp(wrap(angle(a, a.tgt) - a.yaw), -1, 1);
    a.yaw = wrap(a.yaw + turn);
  }
  if ((mv.gear || mv.shoot) && a.mode !== "wall" && a.mode !== "grind") {
    const t = acquire(a, sim, I);
    if (t) a.yaw = wrap(a.yaw + clamp(wrap(angle(a, t) - a.yaw), -0.6, 0.6));
  }
  // A drone is nearer than any rival: leap at it.
  if (prey && (a.mode === "ground" || a.mode === "air")) {
    const far = dist(a, prey),
      sp = clamp((far - 1) / max(mv.w, 0.06), 6, COMBAT.lunge);
    a.yaw = angle(a, prey);
    if (!mv.gear || mv.close || far > mv.reach) {
      a.vx = sin(a.yaw) * sp;
      a.vz = cos(a.yaw) * sp;
    }
  }
  if (mv.drive) {
    const sp = max(a.speed * mv.drive, 19);
    if (a.mode === "ground" || a.mode === "air")
      ((a.vx = sin(a.yaw) * sp), (a.vz = cos(a.yaw) * sp));
  }
  if (mv.rise) {
    leaveGround(a);
    a.vy = mv.rise;
    a.y += 0.02;
  }
  sim.emit("swing", a, null, mv);
}
export function endMove(a) {
  a.move = null;
  a.mt = 0;
  if (a.engage) a.engage = COMBAT.engageGrace;
}
export function release(a) {
  // Leaving an exchange hands back the speed carried into it.
  if (!a.engaged) return;
  a.engaged = false;
  a.engage = 0;
  if (a.stun || a.mode === "wall" || a.mode === "grind") return;
  const sp = max(a.bank, 9);
  a.vx = sin(a.yaw) * sp;
  a.vz = cos(a.yaw) * sp;
}
// Sticks an attacker to its target so chains connect at skating speed.
export function engageMove(a, dt) {
  const b = a.tgt;
  if (!b || !b.hp || (a.engage -= a.move ? 0 : dt) <= 0) {
    release(a);
    return false;
  }
  const d = dist(a, b) || 0.01,
    dirx = (b.x - a.x) / d,
    dirz = (b.z - a.z) / d;
  const left = a.move ? max(0.04, (a.move.w - a.mt) / a.windup) : 0.12;
  const go =
    a.landed && a.move && a.move.kb >= 8
      ? 0
      : clamp((d - COMBAT.gap) / left, -6, COMBAT.lunge);
  const follow = b.tumble ? 0.25 : 0.9;
  a.vx = damp(a.vx, dirx * go + b.mx * follow, 40, dt);
  a.vz = damp(a.vz, dirz * go + b.mz * follow, 40, dt);
  a.x += a.vx * dt;
  a.z += a.vz * dt;
  const face = Math.atan2(dirx, dirz);
  a.yaw = wrap(a.yaw + wrap(face - a.yaw) * (1 - exp(-28 * dt)));
  if (a.mode === "air") {
    if (a.move && a.move.air) {
      a.vy =
        b.mode === "air"
          ? damp(a.vy, clamp((b.y - a.y) * 9 + b.vy, -9, 9), 20, dt)
          : max(a.vy - 12 * dt, -6);
    } else a.vy -= 24 * dt;
    a.y += a.vy * dt;
    const h = groundAt(a.x, a.z, a.y - a.vy * dt);
    if (a.y <= h) {
      a.y = h;
      a.vy = 0;
      a.mode = "ground";
      a.dashes = dashesOf(a);
    }
  } else {
    const h = groundAt(a.x, a.z, a.y);
    if (h < a.y - 0.5) {
      leaveGround(a);
      release(a);
    } else a.y = h;
  }
  return true;
}

// All damage from blows and walls goes through here: the shell takes it first.
function hurt(b, dmg, sim) {
  const soak = min(b.shield, dmg);
  if (soak > 0) {
    b.shield -= soak;
    if (b.shield <= 0) sim.emit("shellBreak", b);
  }
  b.hp = max(0, b.hp - (dmg - soak));
}
function credit(a) {
  a.kos++;
  // A pellet can land after its owner is out; that must not revive them.
  if (a.hp > 0) a.hp = min(a.maxHp, a.hp + a.mods.drain);
}
export function hit(a, b, mv, sim, opt) {
  const power = opt ? opt.power : 1;
  if (b.inv > 0) {
    if (b.dodgeT > 0 && !b.slipped) {
      b.slipped = true;
      b.power = min(POWER.max, b.power + 12);
      b.counter = COMBAT.counterTime * b.mods.counter;
      sim.emit("slip", b, a);
    }
    return false;
  }
  const facing = abs(wrap(angle(b, a) - b.yaw)) < COMBAT.guardArc;
  if (b.parry > 0) {
    const perfect = b.parryAge <= COMBAT.perfect;
    a.stun = perfect ? 0.95 : 0.6;
    a.stunMax = a.stun;
    cancelAttack(a);
    if (a.plate > 0) breakPlate(a, b, sim);
    a.vx *= -0.3;
    a.vz *= -0.3;
    b.power = min(POWER.max, b.power + (perfect ? 25 : 15));
    b.counter = COMBAT.counterTime * b.mods.counter;
    b.cool = 0;
    b.hp = min(b.maxHp, b.hp + b.mods.parryHeal);
    sim.emit(perfect ? "perfect" : "parry", b, a);
    return "parried";
  }
  const fast = opt
    ? 0
    : clamp((a.bankSpeed - COMBAT.speedDamageFrom) / 20, 0, 1) *
      COMBAT.speedDamageMax *
      a.mods.speedHit;
  const charge = 1 + a.charge * 0.6;
  const crush = mv.heavy && (a.charge > 0.6 || a.bankSpeed > 19);
  const guarded =
    (b.guard || (b.cover && !mv.heavy && covered(b))) && facing && !crush;
  const special = mv.id === a.prof.signature,
    m = a.mods;
  let dmg =
    mv.dmg *
    (a.mode === "air" ? m.airDamage : 1) *
    (mv.heavy ? m.heavy : 1) *
    (mv.id === "counter" ? m.riposte : 1) *
    (mv.gear || opt ? m.weapon : 1) *
    (mv.gear && !opt && a.uses === 1 ? m.lastUse : 1) *
    (b.hp <= b.maxHp * COMBAT.closerHp ? m.closer : 1) *
    a.prof.damage *
    (mv.gear || opt ? 1 / a.prof.damage : 1) *
    (mv.gear ? tierDamage(a) : 1) *
    a.mods.damage *
    (special ? m.sigPower : 1) *
    (a.rageT > 0 ? ITEM.rage : 1) *
    (1 + fast) *
    charge *
    power *
    (a.bot ? (a.wits || sim.level).damage * (b.bot ? COMBAT.botVsBot : 1) : 1);
  dmg = max(
    guarded && !b.mods.guard ? 0 : 1,
    Math.round(dmg * (guarded ? COMBAT.guardChip * m.chip * b.mods.guard : 1)),
  );
  // Plating takes the sting out of blows until it cracks. It only grows back
  // once its wearer has been left alone.
  if (b.plateMax && !guarded) b.plateT = FOE.rest;
  const plated = b.plate > 0 && !guarded;
  if (plated) {
    if (!mv.heavy) dmg *= b.soft;
    b.plate -= dmg * (mv.heavy ? FOE.crack : 1);
    dmg = max(1, Math.round(dmg * FOE.soak));
  }
  hurt(b, dmg, sim);
  b.sore = STUNT.hurt;
  const dir =
    mv.arc >= 3 || opt
      ? opt
        ? opt.yaw
        : angle(a, b)
      : wrap(a.yaw + clamp(wrap(angle(a, b) - a.yaw), -0.5, 0.5));
  a.hits++;
  a.combo = a.comboT > 0 ? a.combo + 1 : 1;
  a.comboT = 1.6;
  a.hitT = 0.5;
  a.bestCombo = max(a.bestCombo, a.combo);
  a.power = min(POWER.max, a.power + (mv.heavy ? 8 : 4) + a.mods.comboPower);
  // Paid once per special, on its first hit.
  if (special && !a.landed) {
    a.power = min(POWER.max, a.power + m.sigRefund);
    if (a.hp > 0) a.hp = min(a.maxHp, a.hp + m.sigHeal);
  }
  if (mv.gear || opt) b.power = max(0, b.power - m.sap);
  // A blow that empties the bar is a knockout even through a guard.
  if (guarded && b.hp) {
    b.vx += sin(dir) * 5;
    b.vz += cos(dir) * 5;
    sim.emit("block", a, b, dmg);
    return true;
  }
  b.power = max(0, b.power - 3);
  // Blows that plating shrugs off lock nobody down, so they do not count
  // towards bursting free.
  const shrugged = plated && b.plate > 0 && !mv.heavy;
  if (!shrugged) {
    b.string = b.stringT > 0 ? b.string + 1 : 1;
    b.stringT = 0.9;
  }
  const wasAir = b.mode === "air" || mv.up > 0;
  const armored = shrugged || (b.move && b.move.armor && !mv.heavy);
  if (!armored || !b.hp) {
    cancelAttack(b);
    b.engaged = false;
    b.engage = 0;
    b.lastHit = a;
    dropStunt(b);
    breakChain(b);
    const tired = Math.pow(0.88, b.string - 1);
    const push =
      ((mv.kb >= COMBAT.tumble
        ? mv.kb + a.bankSpeed * COMBAT.speedKnock * (opt ? 0 : 1)
        : mv.kb) *
        a.prof.knock *
        charge) /
      b.prof.weight;
    const keep = mv.kb < COMBAT.tumble ? 0.25 : 0;
    b.vx = b.vx * keep + sin(dir) * push;
    b.vz = b.vz * keep + cos(dir) * push;
    b.stun = max(
      b.stun,
      mv.stun * (special ? m.sigStun : 1) * tired * (0.9 + charge * 0.1),
    );
    b.stunMax = b.stun;
    b.hurtSide = wrap(dir - b.yaw);
    b.tumble = b.tumble || mv.kb >= COMBAT.tumble || mv.up >= 7 || mv.up < 0;
    if (mv.up || wasAir) {
      leaveGround(b);
      b.vy =
        mv.up < 0
          ? mv.up
          : max(mv.up * (0.7 + tired * 0.3), 3) * (b.y > 5 ? 0.35 : 1);
      b.y += 0.03;
      b.juggled = true;
    } else if (b.mode !== "air") b.mode = "ground";
    b.wall = 0;
    b.rail = null;
    if (b.string >= COMBAT.lockBreak && b.hp) {
      b.inv = 0.8;
      b.stun = 0.18;
      b.string = 0;
      b.vx = sin(dir) * 16;
      b.vz = cos(dir) * 16;
      a.combo = a.comboT = a.hitT = 0;
      sim.emit("burstFree", b, a);
    }
  }
  if (!b.hp) {
    credit(a);
    b.koDir = dir;
  }
  if (plated && b.plate <= 0 && b.hp) breakPlate(b, a, sim);
  sim.emit(b.hp ? "hit" : "ko", a, b, mv, dmg);
  return true;
}
// On its feet, and not yet recovering from a blow of its own.
const covered = (b) =>
  !b.stun &&
  !b.down &&
  b.mode === "ground" &&
  !(b.move && b.mt > b.move.w + b.move.a);
function breakPlate(b, a, sim) {
  const firm = b.plateFirm;
  b.plate = 0;
  b.plateT = FOE.rest;
  b.plateFirm = false;
  // A sliver that had only just started to grow back flakes off quietly.
  if (!firm) return;
  b.stun = b.stunMax = max(b.stun, FOE.stagger);
  sim.emit("plateBreak", a, b);
}
export function wallSplat(b, c, sim) {
  const dmg =
    COMBAT.splatDamage *
    (b.lastHit && b.lastHit !== b ? b.lastHit.mods.splat : 1);
  hurt(b, dmg, sim);
  if (!b.hp && b.lastHit) credit(b.lastHit);
  b.vx = c.nx * 1.5;
  b.vz = c.nz * 1.5;
  b.vy = 1.5;
  b.stun = b.stunMax = COMBAT.splatStun;
  b.splat = COMBAT.splatStun;
  b.tumble = true;
  b.yaw = Math.atan2(c.nx, c.nz);
  sim.emit(b.hp ? "splat" : "ko", b.lastHit || b, b, MOVES.shove, dmg);
}
export function knockDown(a) {
  a.tumble = a.juggled = false;
  a.stun = 0;
  a.splat = 0;
  a.down = COMBAT.down;
  a.downMax = COMBAT.down;
  a.vx *= 0.45;
  a.vz *= 0.45;
}
export function cancelAttack(a) {
  a.move = null;
  a.mt = a.charge = 0;
  release(a);
}

// The last signature skill: each skater's special gains its own bonus.
function ultimate(a, sim) {
  const k = a.prof.ultimate;
  if (k === "turbo") a.turboT = max(a.turboT, 3);
  else if (k === "shell") a.shield = max(a.shield, 25);
  else if (k === "updraft") {
    a.dashes = dashesOf(a);
    a.skyUsed = false;
    a.boostCool = 0;
  } else if (k === "encore") a.hp = min(a.maxHp, a.hp + 12);
  sim.emit("ultimate", a);
}
function choose(a, key, I, sim) {
  const low = (b) =>
    b &&
    b.hp <= COMBAT.finisherHp &&
    (b.stun > 0 || b.down > 0) &&
    dist(a, b) < 5;
  if (a.counter > 0 && a.mode === "ground") return ((a.counter = 0), "counter");
  if (key === "light") {
    if (a.kickT > 0) return ((a.kickT = 0), "elbow");
    if (a.sliding || a.slideFresh > 0) return "crescent";
    if (a.mode === "air") {
      a.step = a.hitT > 0 ? a.step + 1 : 0;
      return a.step % 4 === 3 ? "airEnd" : "airLight";
    }
    if (a.speed > 18.5 && a.mode === "ground" && a.comboT <= 0)
      return "shoulder";
    if (abs(I.steer) > 0.6 && a.step === 0 && I.aim == null && a.comboT <= 0)
      return "side";
    // Air hits count past three, so a string that lands starts over.
    if (a.step > 2) a.step = 0;
    const id = ["light1", "light2", a.prof.third][a.step];
    a.step = (a.step + 1) % 3;
    a.stepT = 0.6;
    return id;
  }
  if (a.mode === "air")
    return a.y > 1 && !(a.hitT > 0) ? "dive" : a.hitT > 0 ? "airEnd" : "dive";
  if (a.hitT > 0 && a.tgt && low(a.tgt)) return "finisher";
  if (I.brake || a.step === 2) return ((a.step = 0), "upper");
  if (a.gear && WEAPON[a.gear].heavy) return WEAPON[a.gear].heavy;
  return "heavy";
}
export function combatTick(a, I, dt, sim) {
  if (I.light) ((a.buf = "light"), (a.bufT = COMBAT.buffer));
  if (I.heavy) ((a.buf = "heavy"), (a.bufT = COMBAT.buffer));
  if (I.gear) ((a.buf = "gear"), (a.bufT = COMBAT.buffer));
  if (a.sliding && a.slideT > 0.12) a.slideFresh = 0.22;
  a.bankSpeed = max(a.engaged ? a.bank : 0, a.speed);
  if (a.parry > 0) a.parryAge += dt;
  // Movement cancels: skating out of an exchange always works.
  const away =
    I.aim != null && (!a.tgt || abs(wrap(I.aim - angle(a, a.tgt))) > 1);
  if (
    a.engage &&
    !a.move &&
    (I.boost || I.jump || abs(I.steer) > 0.7 || away)
  ) {
    if (away) a.yaw = I.aim;
    release(a);
  }
  if (
    a.move &&
    a.landed &&
    I.jump &&
    a.mt > a.move.w + 0.03 &&
    !a.move.plunge
  ) {
    if (a.move.id === "upper" && a.tgt) {
      // Follow a launcher into the air.
      leaveGround(a);
      a.vy = a.move.hop;
      a.y += 0.02;
      a.move = null;
      a.engage = 0.3;
      a.jumpBuf = 0;
      I.jump = false;
    } else cancelAttack(a);
  }
  const free = !a.stun && !a.down;
  if (free && !a.move && a.cool <= 0) {
    if (I.parry && a.mode !== "wall") {
      a.parry = COMBAT.parry * a.mods.parry;
      a.parryAge = 0;
      a.cool = COMBAT.parryRecover;
      sim.emit("guard", a);
    } else if (I.spin && a.power >= COMBAT.spinCost) {
      a.power -= COMBAT.spinCost;
      startMove(a, "spin", sim, I);
    } else if (
      I.signature &&
      a.power >= COMBAT.signatureCost - a.mods.sigCost &&
      a.mode !== "wall" &&
      a.mode !== "grind"
    ) {
      a.power -= COMBAT.signatureCost - a.mods.sigCost;
      startMove(a, a.prof.signature, sim, I);
      addFlow(a, sim, a.prof.signatureName);
      a.inv += a.mods.sigSafe;
      if (a.mods.ultimate) ultimate(a, sim);
    }
  }
  const mv = a.move;
  const chain = mv && a.landed && a.mt >= mv.w + mv.next;
  if (free && a.buf && a.bufT > 0 && a.cool <= 0 && (!mv || chain)) {
    if (a.buf === "gear") {
      a.buf = "";
      if (a.shot.live) a.shot.back = true;
      else if (a.gear) {
        startMove(a, WEAPON[a.gear].light, sim, I);
        if (a.gear === "BOOMERANG") throwRing(a, sim);
      }
    } else startMove(a, choose(a, a.buf, I, sim), sim, I);
  }
  a.guard = free && !a.move && I.brake && !a.sliding && a.mode === "ground";
  if (a.move) attackTick(a, I, dt, sim);
}
function attackTick(a, I, dt, sim) {
  const mv = a.move;
  if (a.stun) return cancelAttack(a);
  if (
    mv.charge &&
    a.mt >= mv.w * 0.6 &&
    a.mt < mv.w &&
    I.heavyHeld &&
    a.charge < 1
  ) {
    a.charge = min(1, a.charge + dt / mv.charge);
    return;
  }
  const before = a.mt;
  a.mt += dt * (a.mt < mv.w ? a.windup : 1);
  if (mv.plunge && a.mt >= mv.w) {
    if (a.mode === "ground") return startMove(a, "slam", sim, I);
    if (before < mv.w) {
      const sp = max(9, a.speed * 0.8),
        t = acquire(a, sim, I);
      if (t) a.yaw = wrap(a.yaw + clamp(wrap(angle(a, t) - a.yaw), -1.2, 1.2));
      a.vx = sin(a.yaw) * sp;
      a.vz = cos(a.yaw) * sp;
      a.vy = -mv.plunge;
    }
  }
  if (a.mt >= mv.w && a.mt <= mv.w + mv.a + dt) {
    if (before < mv.w) {
      sim.emit("contact", a, null, mv);
      if (mv.shoot) fireSling(a, sim);
    }
    // Throws and shots hurt through what they launch, not by touch.
    if (!mv.dmg) return void (a.mt >= mv.w + mv.a + mv.r && endMove(a));
    const reach =
      mv.id === "slam" && a.mods.slam ? mv.reach * COMBAT.quake : mv.reach;
    if (mv.multi) {
      a.multi -= dt;
      if (a.multi <= 0) ((a.hitMask = 0), (a.multi = mv.multi));
    }
    let any = false;
    for (const b of sim.team) {
      if (
        !against(a, b) ||
        a.hitMask & (1 << b.id) ||
        (b.down > 0 && !b.stun && mv.id !== "slam" && mv.id !== "finisher")
      )
        continue;
      const d = dist(a, b);
      if (
        d > reach ||
        abs(a.y - b.y) > (mv.plunge ? 2.6 : 2.3) ||
        (d > 0.8 && abs(wrap(angle(a, b) - a.yaw)) > mv.arc) ||
        !canReach(a, b)
      )
        continue;
      a.hitMask |= 1 << b.id;
      const r = hit(a, b, mv, sim);
      if (r === "parried") return;
      if (r) {
        any = a.landed = true;
        if (!a.tgt) a.tgt = b;
        if (!mv.all) break;
      }
    }
    const tool = mv.gear ? TIERS[a.tier].damage : 1;
    if (strikeDrones(sim, a, a.x, a.y, a.z, reach, mv.dmg * tool, mv.arc, a))
      any = a.landed = true;
    if (any) {
      // The course's guide (holo 2) never draws on the match's luck.
      if (mv.gear && (a.holo === 2 || !(sim.random() < a.mods.thrift)))
        spendGear(a, sim);
      if (mv.plunge) {
        a.vy = 9.5;
        a.dashes = dashesOf(a);
        a.step = 0;
        return endMove(a);
      }
    }
  }
  if (a.move && a.mt >= mv.w + mv.a + mv.r) endMove(a);
}
