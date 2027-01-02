// One symbol for each thing to do in town: the same on the radar, on the map
// and on the sign that floats over the place itself. Paths are 24 by 24.
const ARENA = {
  district: "#ff4fa0",
  drain: "#35c9ff",
  shrine: "#5affc8",
  harbor: "#ff9a3c",
  dome: "#5aa8ff",
  parking: "#ffd23a",
  playhouse: "#f2c430",
  metro: "#2fd0a8",
};
const SPOTS = {
  // Somebody of a crew, who can be fought: a face behind a mask.
  gang: [
    "#ff5a6e",
    "M12 1.500C6 1.500 3 5.500 3 10v5l4 3v4h10v-4l4-3v-5c0-4.500-3-8.500-9-8.500zM6 9.500l5 1.800v2.400H6.800zM18 9.500l-5 1.800v2.400h4.200zM9 17h1.500v3H9zM13.500 17H15v3h-1.500z",
  ],
  // Where a crew is at home: a flag on a roof.
  hideout: [
    "#ffc029",
    "M5 1h2.500v1.500H21L17.500 7 21 11.500H7.500V17H23v5H1v-5h4z",
  ],
  chapter: [
    "#ffc029",
    "M12 1.500l3.200 7.200 7.800.8-5.900 5.200 1.700 7.700L12 18.400l-6.800 4 1.700-7.700L1 9.500l7.800-.8z",
  ],
  arena: ["#ffffff", "M1 3h22v3h-3v15h-4V10H8v11H4V6H1z"],
  // An arena inside a building: a roof over two who face each other.
  hall: [
    "#ffffff",
    "M12 1L0 8v3h2v11h20V11h2V8zM8 10.500a2 2 0 110 4 2 2 0 010-4zM16 10.500a2 2 0 110 4 2 2 0 010-4zM4.800 20c0-6 6.400-6 6.400 0zM12.800 20c0-6 6.400-6 6.400 0z",
  ],
  story: [
    "#ffe2a0",
    "M2 5c4-1.500 7-1.200 9 1v14c-2-2-5-2.300-9-1zM22 5c-4-1.500-7-1.200-9 1v14c2-2 5-2.300 9-1z",
  ],
  wars: ["#ff5a6e", "M3 9h11V4l8 6.500H3zM21 15H10v5l-8-6.500h19z"],
  cups: [
    "#ffc029",
    "M6 2h12v2h4v3a5 5 0 01-5 5 5 5 0 01-4 3v3h4v4H7v-4h4v-3a5 5 0 01-4-3 5 5 0 01-5-5V4h4zM6 6H4v1a3 3 0 002 2.800zM18 6v3.800A3 3 0 0020 7V6z",
  ],
  course: [
    "#19e3f2",
    "M12 3L0 9l12 6 9-4.500V17h2V9zM5 13.500V18c4 3 10 3 14 0v-4.500l-7 3.500z",
  ],
  practice: [
    "#b6ff3c",
    "M12 1a11 11 0 100 22 11 11 0 000-22zm0 4a7 7 0 110 14 7 7 0 010-14zm0 4a3 3 0 100 6 3 3 0 000-6z",
  ],
  jam: [
    "#b98bff",
    "M12 1a11 11 0 1011 11h-4a7 7 0 11-7-7v4l7-6-7-6zM12 9l1.200 2.500 2.800.300-2.100 1.900.600 2.700-2.500-1.400-2.500 1.400.600-2.700L8 11.800l2.800-.300z",
  ],
  friends: [
    "#c98bff",
    "M8 3a4 4 0 110 8 4 4 0 010-8zM0 21c0-11 16-11 16 0zM17.500 5a3.200 3.200 0 110 6.400 3.200 3.200 0 010-6.400zM18 21c0-3-.8-5.500-2.400-7.300C20 12 24 15 24 21z",
  ],
  workshop: [
    "#ffbb19",
    "M22 6a6 6 0 01-8 7L7 20.500A2.500 2.500 0 013.500 17L11 10a6 6 0 017-8l-4 4 1 3 3 1z",
  ],
  shop: [
    "#7dffb0",
    "M4 8h16l1.500 14h-19zM7 8a5 5 0 0110 0h-2.500a2.500 2.500 0 00-5 0z",
  ],
  loadout: [
    "#ff8fd0",
    "M8 2l4 3 4-3 7 4-3.500 5.500L17 10v12H7V10l-2.500 1.500L1 6z",
  ],
  skills: ["#9fb7ff", "M12 2l10 10h-5l-5-5-5 5H2zM12 11l10 10h-5l-5-5-5 5H2z"],
  noodle: [
    "#ff9a5c",
    "M1 11h22c0 5-3 8-7 9.500V22H8v-1.500C4 19 1 16 1 11zM12 9l7-8 2 1.500L15 9z",
  ],
  vend: ["#8fd8ff", "M8 2h8l1.500 3v14L16 22H8l-1.500-3V5z"],
};
export const colorOf = (q) =>
  q.color || (q.act === "arena" && ARENA[q.id]) || SPOTS[q.act][0];
const paths = {};
// The symbol of a place on a dark disc of radius `r`, its middle at x, y.
export function drawSpot(g, q, x, y, r) {
  const c = colorOf(q),
    k = r / 17;
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fillStyle = q.act === "chapter" ? c : "#101726";
  g.fill();
  g.lineWidth = r * 0.16;
  g.strokeStyle = q.act === "chapter" ? "#101726" : c;
  g.stroke();
  g.scale(k, k);
  g.translate(-12, -12);
  g.fillStyle = q.act === "chapter" ? "#101726" : c;
  const kind = q.venue ? "hall" : q.act;
  g.fill((paths[kind] ||= new Path2D(SPOTS[kind][1])), "evenodd");
  g.restore();
}
