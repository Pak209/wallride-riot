// The faces of the eight who hold a crew, by the name they fight under. Made
// with tools/import-art.cjs; everybody else shows the face of their body.
import district from "../../faces/boss-district.webp";
import dome from "../../faces/boss-dome.webp";
import drain from "../../faces/boss-drain.webp";
import harbor from "../../faces/boss-harbor.webp";
import metro from "../../faces/boss-metro.webp";
import parking from "../../faces/boss-parking.webp";
import playhouse from "../../faces/boss-playhouse.webp";
import shrine from "../../faces/boss-shrine.webp";
import { CREW_LIST } from "../story/crews.js";
const ART = {
  district,
  dome,
  drain,
  harbor,
  metro,
  parking,
  playhouse,
  shrine,
};
const faces = new Map(CREW_LIST.map((k) => [k.boss, ART[k.id]]));
export const bossFace = (name) => faces.get(name);
