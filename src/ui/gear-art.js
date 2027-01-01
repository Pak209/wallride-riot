// Pictures of things to wear, made by tools/gear-art.cjs.
import backCoils from "../../items/gear/back-coils.webp";
import backPack from "../../items/gear/back-pack.webp";
import backRibbons from "../../items/gear/back-ribbons.webp";
import backTube from "../../items/gear/back-tube.webp";
import backWings from "../../items/gear/back-wings.webp";
import faceGoggles from "../../items/gear/face-goggles.webp";
import faceMask from "../../items/gear/face-mask.webp";
import faceShades from "../../items/gear/face-shades.webp";
import faceStripe from "../../items/gear/face-stripe.webp";
import faceVisor from "../../items/gear/face-visor.webp";
import headBeanie from "../../items/gear/head-beanie.webp";
import headCap from "../../items/gear/head-cap.webp";
import headEars from "../../items/gear/head-ears.webp";
import headLid from "../../items/gear/head-lid.webp";
import headPhones from "../../items/gear/head-phones.webp";
const ART = {
  "back-coils": backCoils,
  "back-pack": backPack,
  "back-ribbons": backRibbons,
  "back-tube": backTube,
  "back-wings": backWings,
  "face-goggles": faceGoggles,
  "face-mask": faceMask,
  "face-shades": faceShades,
  "face-stripe": faceStripe,
  "face-visor": faceVisor,
  "head-beanie": headBeanie,
  "head-cap": headCap,
  "head-ears": headEars,
  "head-lid": headLid,
  "head-phones": headPhones,
};
// Undefined for what is not worn.
export const wornArt = (kind, id) => ART[kind + "-" + id];
