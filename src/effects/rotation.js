// Which song is next. Every place has its own, and remembers the last one, so that
// coming back does not begin the same song again. A place with one song begins with
// it and takes turns with a guest if it goes on for longer.
export const PLACES = {
  menu: { own: ["press-play", "afterglow"] },
  town: { own: ["wall-chain", "violet-mile"] },
  fight: { own: ["six-hit", "break-lock"] },
  race: { own: ["split-second"], guest: "air-time" },
  event: { own: ["air-time"], guest: "split-second" },
};
export class Rotation {
  constructor(random = Math.random) {
    this.random = random;
    this.last = {};
  }
  // `on`: the place goes on and its song is over. Otherwise somebody has come there.
  next(place, on = false) {
    const { own, guest } = PLACES[place],
      last = this.last[place];
    let song;
    if (own.length === 1) song = on && last !== guest ? guest : own[0];
    else if (last == null) song = own[Math.floor(this.random() * own.length)];
    else song = own[(own.indexOf(last) + 1) % own.length];
    return (this.last[place] = song);
  }
  // `song` was heard last there: the one after it was chosen but never begun.
  back(place, song) {
    this.last[place] = song;
  }
}
