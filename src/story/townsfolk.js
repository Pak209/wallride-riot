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
// And what they say when one finds them.
export const FOUND_LINES = [
  "There you are. I have been skating this block alone all night. Room for one more?",
  "You skate like somebody who needs a wall behind them. I can be that.",
  "Took you long enough! I was about to do another round. Where are we going?",
  "I heard your wheels two streets ago. I will come along, if you like.",
];
export const COOK = "Old Hoshi";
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
  "This is Kagari Ward. Everything starts from these streets: skate to it. Four gates lead to the open arenas, four big halls hold a fight inside, and the star shows where the story goes on.",
  "Shops open with one button. But look up! A hundred and forty capsules are hidden, most of them on roofs, in the old town and in the eight wards round it. Skate at a wall, hold jump and ride it to the top.",
];
