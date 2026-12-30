// What people in Kagari Ward say. No DOM: the game shows it.
// Friends by who they are; each has a few lines that take turns.
export const FRIEND_LINES = [
  [
    "The best view is from the railway. The best loot is above it.",
    "Two walls and a gap: kick off one, catch the other, and you are on the roof before anybody looks up.",
    "Nobody fights down here. The old folks would never let us hear the end of it.",
  ],
  [
    "I carry the crates, they feed me noodles. It is the best deal in the ward.",
    "Hold boost and jump together. Even I get off the ground that way.",
    "They say a capsule sits on the tallest roof of the Electric Block. I am not built for that one.",
  ],
  [
    "Keep moving! If a street is boring, there is a cable over it.",
    "I have been round the whole ward since you got here. Twice.",
    "Boost straight at a wall and hold jump. At the top you fly.",
  ],
  [
    "The pagoda is three walls, one on top of the other. Take them one breath at a time.",
    "Light moves slowly on wet stone. So should you, now and then.",
    "Behind the shrine hall there is something that nobody has picked up.",
  ],
];
// Who keeps which door: a name, coat and hair for the portrait, a greeting.
export const KEEPERS = {
  noodle: ["Old Hoshi", "#f2f2ea", "#b9b4b8"],
  arena: ["Gatekeeper", "#3a4464", "#15121a"],
};
export const NOODLES = {
  ask: "A bowl, and I tell you what I saw from my window. Deal?",
  full: "You have found every one of them. This bowl is on the house!",
  poor: "Come back with volts. Hot broth is not free, not even for skaters.",
  tell: (where, high) =>
    "I saw something shine " +
    (high > 1 ? "up high in " : "in ") +
    where +
    ". Follow the marker.",
};
export const WELCOME = [
  "This is Kagari Ward. Nobody fights here: the four gates lead to the arenas, and the marker shows where the story goes on.",
  "Shops open with one button. But look up! Thirty capsules are hidden on the roofs. Skate at a wall, hold jump and ride it to the top.",
];
export const GATE = {
  shrine: "Beyond the mist: the cloud shrine. Mind the edges.",
  district: "Through here is the night district. It never closes.",
  harbor: "The iron harbor. Cranes, cargo and no manners.",
  drain: "The storm drain. When it rains, you skate faster.",
};
export const face = ([, coat, hair]) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${coat}" d="M8 64q2-20 24-20t24 20z"/><path fill="#0003" d="M27 44l5 8 5-8z"/><rect x="26" y="34" width="12" height="13" fill="#c98f6c"/><ellipse cx="32" cy="25" rx="13" ry="15" fill="#e2ab86"/><path fill="${hair}" d="M18 25q-3-18 14-18t14 18q-3-9-9-10-10 4-19 10z"/><path stroke="#2a1a16" stroke-width="2" stroke-linecap="round" fill="none" d="M24 26h5M35 26h5M28 34q4 3 8 0"/></svg>`,
  );
