// The songs, made for the game by its owner: AAC at 96 kbit/s in music/, packed from
// MP3s with `afconvert -f m4af -d aac -b 96000 -q 127 -s 0`.
import pressPlay from "../../music/press-play.m4a";
import afterglow from "../../music/afterglow.m4a";
import wallChain from "../../music/wall-chain.m4a";
import violetMile from "../../music/violet-mile.m4a";
import sixHit from "../../music/six-hit.m4a";
import breakLock from "../../music/break-lock.m4a";
import splitSecond from "../../music/split-second.m4a";
import airTime from "../../music/air-time.m4a";
export const TRACKS = {
  "press-play": pressPlay,
  afterglow,
  "wall-chain": wallChain,
  "violet-mile": violetMile,
  "six-hit": sixHit,
  "break-lock": breakLock,
  "split-second": splitSecond,
  "air-time": airTime,
};
