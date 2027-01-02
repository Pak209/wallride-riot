// Pictures of skate parts, fitted by tools/import-art.cjs: one for each part, and
// one of the street part of each slot.
import bootsCloudstep from "../../items/parts/boots-cloudstep.webp";
import bootsHammers from "../../items/parts/boots-hammers.webp";
import bootsSprings from "../../items/parts/boots-springs.webp";
import boots from "../../items/parts/boots.webp";
import frameFeather from "../../items/parts/frame-feather.webp";
import frameGirder from "../../items/parts/frame-girder.webp";
import frameTramline from "../../items/parts/frame-tramline.webp";
import frame from "../../items/parts/frame.webp";
import motorCoolers from "../../items/parts/motor-coolers.webp";
import motorJets from "../../items/parts/motor-jets.webp";
import motorStorm from "../../items/parts/motor-storm.webp";
import motor from "../../items/parts/motor.webp";
import wheelsClimbers from "../../items/parts/wheels-climbers.webp";
import wheelsSlicks from "../../items/parts/wheels-slicks.webp";
import wheelsTarmac from "../../items/parts/wheels-tarmac.webp";
import wheels from "../../items/parts/wheels.webp";
import { SLOTS } from "../progress/parts.js";
const ART = {
  "boots-cloudstep": bootsCloudstep,
  "boots-hammers": bootsHammers,
  "boots-springs": bootsSprings,
  boots: boots,
  "frame-feather": frameFeather,
  "frame-girder": frameGirder,
  "frame-tramline": frameTramline,
  frame: frame,
  "motor-coolers": motorCoolers,
  "motor-jets": motorJets,
  "motor-storm": motorStorm,
  motor: motor,
  "wheels-climbers": wheelsClimbers,
  "wheels-slicks": wheelsSlicks,
  "wheels-tarmac": wheelsTarmac,
  wheels: wheels,
};
// `id` may be empty: the street part of that slot.
export const artOf = (slot, id = "") => ART[slot + (id && "-" + id)];
export const slots = Object.keys(SLOTS);
