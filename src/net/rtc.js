// Joins two browsers directly. There is no game server: the players swap two
// short codes by chat, which hold what the browsers need to find each other.
const ICE = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
];
// ?stun=off keeps everything on the local network.
const servers = () =>
  new URLSearchParams(location.search).get("stun") === "off" ? [] : ICE;
export const supported = () => typeof RTCPeerConnection === "function";

const line = (sdp, key) =>
  (sdp.match(new RegExp("^a=" + key + ":(.*)$", "m")) || [])[1]?.trim();
export function squeeze(type, sdp) {
  const hex = line(sdp, "fingerprint").replace(/^sha-256 /i, "");
  const c = [...sdp.matchAll(/^a=candidate:(.*)$/gm)]
    .map((m) => m[1].trim().split(" "))
    .filter((f) => f[2].toLowerCase() === "udp")
    .slice(0, 8)
    .map((f) => [f[4], +f[5], f[7][0], +f[3]].join(" "));
  const text = [
    type === "offer" ? "O" : "A",
    line(sdp, "ice-ufrag"),
    line(sdp, "ice-pwd"),
    hex.replace(/:/g, ""),
    ...c,
  ].join("|");
  return (
    "WR1." +
    btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  );
}
export function expand(code) {
  const m = String(code)
    .replace(/\s+/g, "")
    .match(/WR1\.([\w-]+)/);
  if (!m) throw Error("That is not a room code");
  let f;
  try {
    f = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")).split("|");
  } catch {
    throw Error("The code is damaged. Copy all of it");
  }
  const [kind, ufrag, pwd, hex, ...list] = f,
    safe = /^[A-Za-z0-9+/]+$/;
  if (
    !/^[OA]$/.test(kind) ||
    !safe.test(ufrag || "") ||
    !safe.test(pwd || "") ||
    !/^[0-9A-F]{64}$/i.test(hex || "")
  )
    throw Error("The code is damaged. Copy all of it");
  const found = list
    .map((c) => c.match(/^([\w.:-]+) (\d{1,5}) ([hsr]) (\d{1,10})$/))
    .filter(Boolean)
    .map(
      (c, i) =>
        `a=candidate:${i + 1} 1 udp ${c[4]} ${c[1]} ${c[2]} typ ` +
        {
          h: "host",
          s: "srflx raddr 0.0.0.0 rport 0",
          r: "prflx raddr 0.0.0.0 rport 0",
        }[c[3]],
    );
  return {
    type: kind === "O" ? "offer" : "answer",
    sdp:
      [
        "v=0",
        "o=- 1 2 IN IP4 127.0.0.1",
        "s=-",
        "t=0 0",
        "a=group:BUNDLE 0",
        "m=application 9 UDP/DTLS/SCTP webrtc-datachannel",
        "c=IN IP4 0.0.0.0",
        ...found,
        "a=ice-ufrag:" + ufrag,
        "a=ice-pwd:" + pwd,
        "a=fingerprint:sha-256 " + hex.toUpperCase().match(/../g).join(":"),
        "a=setup:" + (kind === "O" ? "actpass" : "active"),
        "a=mid:0",
        "a=sctp-port:5000",
        "a=max-message-size:262144",
      ].join("\r\n") + "\r\n",
  };
}
function open(onopen, onfail) {
  const pc = new RTCPeerConnection({ iceServers: servers() }),
    sure = pc.createDataChannel("sure", { negotiated: true, id: 0 }),
    fast = pc.createDataChannel("fast", {
      negotiated: true,
      id: 1,
      ordered: false,
      maxRetransmits: 0,
    });
  sure.binaryType = fast.binaryType = "arraybuffer";
  let up = 0,
    gone = false;
  const link = {
    onmessage() {},
    onfast() {},
    onclose() {},
    send(m) {
      if (sure.readyState === "open") sure.send(m);
    },
    fast(m) {
      // A full line gets newer packets later instead of old ones now.
      if (fast.readyState === "open" && fast.bufferedAmount < 60000)
        fast.send(m);
    },
    close() {
      gone = true;
      pc.close();
    },
  };
  const lost = () => {
    if (gone) return;
    gone = true;
    pc.close();
    if (up < 2) onfail("Could not connect. Check both codes and try again");
    else link.onclose();
  };
  const bytes = (d) => (typeof d === "string" ? d : new Uint8Array(d));
  sure.onmessage = (e) => link.onmessage(bytes(e.data));
  fast.onmessage = (e) =>
    typeof e.data !== "string" && link.onfast(bytes(e.data));
  sure.onopen = fast.onopen = () => ++up === 2 && onopen(link);
  sure.onclose = lost;
  pc.onconnectionstatechange = () => pc.connectionState === "failed" && lost();
  return { pc, cancel: link.close };
}
// Waits until the browser knows its addresses, but not for a slow server.
async function settled(pc) {
  if (pc.iceGatheringState !== "complete")
    await new Promise((done) => {
      const t = setTimeout(done, 4000);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") (clearTimeout(t), done());
      };
    });
  return squeeze(pc.localDescription.type, pc.localDescription.sdp);
}
// For the host: a code to send, and what to do with the reply.
export async function invite(onopen, onfail) {
  const { pc, cancel } = open(onopen, onfail);
  await pc.setLocalDescription(await pc.createOffer());
  return {
    code: await settled(pc),
    cancel,
    async accept(reply) {
      const d = expand(reply);
      if (d.type !== "answer")
        throw Error(
          "That is an invite. Paste the reply your friend sends back",
        );
      await pc.setRemoteDescription(d);
    },
  };
}
// For a friend: turns the invite into a reply.
export async function join(code, onopen, onfail) {
  const d = expand(code);
  if (d.type !== "offer")
    throw Error("That is a reply. Paste the invite from the host");
  const { pc, cancel } = open(onopen, onfail);
  await pc.setRemoteDescription(d);
  await pc.setLocalDescription(await pc.createAnswer());
  return { code: await settled(pc), cancel };
}
