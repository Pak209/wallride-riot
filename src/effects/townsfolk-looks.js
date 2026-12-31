// The people whom models/townsfolk.glb holds, in its order. `cloth` is the hue of
// what they wear, 0 to 1, and how far around it still counts: that part takes
// each person's own colour, `coats`. `tall` is in metres. `walks`: also met in
// the streets, not only at a door.
export const LOOKS = {
  cook: { tall: 1.68, cloth: [0.63, 0.1], coats: [0x2b3560] },
  // Her legs are one in the model, so she only stands.
  clerk: {
    tall: 1.66,
    cloth: [0.43, 0.1],
    coats: [0x17805a, 0x7a4aa8],
  },
  mechanic: {
    tall: 1.8,
    cloth: [0.125, 0.035],
    walks: true,
    coats: [0xe0a02a, 0x2f8f9a, 0x4a5f9a, 0xa8553a, 0x5f7a45],
  },
  teacher: { tall: 1.64, cloth: [0.64, 0.1], coats: [0x23305a] },
  office: {
    tall: 1.77,
    cloth: [0.61, 0.1],
    walks: true,
    coats: [0x33456a, 0x4a4a55, 0x6a5240, 0x2f5a50, 0x5a3548],
  },
  boutique: {
    tall: 1.71,
    cloth: [0.92, 0.07],
    walks: true,
    coats: [0xff3f9a, 0x35a0c8, 0xe86a2a, 0x54a860, 0x7058c8],
  },
  city: {
    tall: 1.79,
    cloth: [0.74, 0.1],
    walks: true,
    coats: [0x7a48c8, 0xd84a24, 0x2f9a6a, 0x3a70c8, 0xc83a5a],
  },
  granny: {
    tall: 1.54,
    cloth: [0.49, 0.09],
    walks: true,
    coats: [0x2a8f8a, 0xb0504a, 0x5a70a8, 0x9a7a34, 0x80508a],
  },
};
