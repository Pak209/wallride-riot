// The faces of the crews, by the name they fight under, and the places they live
// in. Made with tools/import-art.cjs; everybody else shows the face of their body.
import district from "../../faces/boss-district.webp";
import dome from "../../faces/boss-dome.webp";
import drain from "../../faces/boss-drain.webp";
import harbor from "../../faces/boss-harbor.webp";
import metro from "../../faces/boss-metro.webp";
import parking from "../../faces/boss-parking.webp";
import playhouse from "../../faces/boss-playhouse.webp";
import shrine from "../../faces/boss-shrine.webp";
import pim from "../../faces/district-pim.webp";
import dash from "../../faces/district-dash.webp";
import swift from "../../faces/district-swift.webp";
import usher from "../../faces/dome-usher.webp";
import flash from "../../faces/dome-flash.webp";
import understudy from "../../faces/dome-understudy.webp";
import silt from "../../faces/drain-silt.webp";
import newt from "../../faces/drain-newt.webp";
import moss from "../../faces/drain-moss.webp";
import clamp from "../../faces/harbor-clamp.webp";
import anvil from "../../faces/harbor-anvil.webp";
import vesper from "../../faces/harbor-vesper.webp";
import transfer from "../../faces/metro-transfer.webp";
import token from "../../faces/metro-token.webp";
import turnstile from "../../faces/metro-turnstile.webp";
import ticket from "../../faces/parking-ticket.webp";
import spare from "../../faces/parking-spare.webp";
import kerb from "../../faces/parking-kerb.webp";
import marbles from "../../faces/playhouse-marbles.webp";
import pogo from "../../faces/playhouse-pogo.webp";
import tattle from "../../faces/playhouse-tattle.webp";
import stone from "../../faces/shrine-stone.webp";
import wren from "../../faces/shrine-wren.webp";
import lark from "../../faces/shrine-lark.webp";
import districtHome from "../../hideouts/district.webp";
import domeHome from "../../hideouts/dome.webp";
import drainHome from "../../hideouts/drain.webp";
import harborHome from "../../hideouts/harbor.webp";
import metroHome from "../../hideouts/metro.webp";
import parkingHome from "../../hideouts/parking.webp";
import playhouseHome from "../../hideouts/playhouse.webp";
import shrineHome from "../../hideouts/shrine.webp";
import { CREW_LIST } from "../story/crews.js";
const BOSSES = {
  district,
  dome,
  drain,
  harbor,
  metro,
  parking,
  playhouse,
  shrine,
};
const GANGS = {
  pim,
  dash,
  swift,
  usher,
  flash,
  understudy,
  silt,
  newt,
  moss,
  clamp,
  anvil,
  vesper,
  transfer,
  token,
  turnstile,
  ticket,
  spare,
  kerb,
  marbles,
  pogo,
  tattle,
  stone,
  wren,
  lark,
};
const HOMES = {
  district: districtHome,
  dome: domeHome,
  drain: drainHome,
  harbor: harborHome,
  metro: metroHome,
  parking: parkingHome,
  playhouse: playhouseHome,
  shrine: shrineHome,
};
const faces = new Map(
  CREW_LIST.flatMap((k) => [
    [k.boss, BOSSES[k.id]],
    ...k.gang.map(([, name]) => [name, GANGS[name.toLowerCase()]]),
  ]),
);
// Undefined for anybody who has none.
export const portrait = (name) => faces.get(name);
export const homeOf = (crew) => HOMES[crew];
