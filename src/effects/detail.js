// Who is drawn in how much detail. `list` has the nearest first, each with `far`,
// metres to the lens, and `level`, what he has now. A level holds for so many
// (`most`) within so many metres (`within`); the last takes the rest. One who has
// a level keeps it for `stay` times as far, or he would change to and fro.
// Calls `give(one, level, changed)` for each.
export function detail(list, levels, stay, give) {
  let n = 0,
    used = 0;
  for (const o of list) {
    const fits = (l) =>
      used < l.most && o.far < l.within * (o.level === l ? stay : 1);
    while (n < levels.length - 1 && !fits(levels[n])) (n++, (used = 0));
    used++;
    const l = levels[n],
      changed = o.level !== l;
    o.level = l;
    give(o, l, changed);
  }
}
