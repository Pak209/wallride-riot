// WebSockets for the game server, without a package: what browsers use of
// RFC 6455, and nothing else. `accept(req, socket, on)` answers an upgrade and
// returns { send(text | bytes), close(), ping(), full, ip }; `on` takes
// message(text | Buffer) and close().
import { createHash } from "node:crypto";
const MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
  MOST = 1 << 16; // bytes in a message; a save is the largest thing sent

function frame(op, data) {
  const n = data.length,
    head = n < 126 ? 2 : n < 65536 ? 4 : 10,
    out = Buffer.allocUnsafe(head + n);
  out[0] = 0x80 | op;
  if (head === 2) out[1] = n;
  else if (head === 4) ((out[1] = 126), out.writeUInt16BE(n, 2));
  else ((out[1] = 127), out.writeBigUInt64BE(BigInt(n), 2));
  out.set(data, head);
  return out;
}
export function accept(req, socket, on) {
  const key = req.headers["sec-websocket-key"];
  if (
    !/websocket/i.test(req.headers.upgrade || "") ||
    req.headers["sec-websocket-version"] !== "13" ||
    !/^[A-Za-z0-9+/]{22}==$/.test(key || "")
  ) {
    socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
    return null;
  }
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n" +
      "Connection: Upgrade\r\nSec-WebSocket-Accept: " +
      createHash("sha1")
        .update(key + MAGIC)
        .digest("base64") +
      "\r\n\r\n",
  );
  socket.setNoDelay(true);
  let have = Buffer.alloc(0),
    parts = [],
    size = 0,
    kind = 0,
    over = false;
  const line = {
    alive: true,
    get full() {
      return socket.writableLength > 60000;
    },
    send(m) {
      if (over) return;
      // Somebody who reads nothing must not fill the memory.
      if (socket.writableLength > 1 << 20) return end();
      socket.write(
        typeof m === "string" ? frame(1, Buffer.from(m)) : frame(2, m),
      );
    },
    ping: () => over || socket.write(frame(9, Buffer.alloc(0))),
    close() {
      if (over) return;
      over = true;
      socket.end(frame(8, Buffer.from([0x03, 0xe8])));
      setTimeout(() => socket.destroy(), 2000).unref();
      on.close();
    },
  };
  const end = () => {
    if (over) return;
    over = true;
    socket.destroy();
    on.close();
  };
  socket.on("error", end);
  socket.on("close", end);
  socket.on("end", end);
  socket.on("data", (d) => {
    have = have.length ? Buffer.concat([have, d]) : d;
    while (!over) {
      if (have.length < 2) return;
      const op = have[0] & 15,
        last = have[0] & 128;
      let n = have[1] & 127,
        at = 2;
      // Browsers always mask, and nothing here was agreed on that uses RSV.
      if (!(have[1] & 128) || have[0] & 0x70) return end();
      if (n === 127) return end();
      if (n === 126) {
        if (have.length < 4) return;
        n = have.readUInt16BE(2);
        at = 4;
      }
      if (op > 7 ? n > 125 || !last : size + n > MOST) return end();
      if (have.length < at + 4 + n) return;
      const mask = have.subarray(at, at + 4),
        data = Buffer.from(have.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
      have = have.subarray(at + 4 + n);
      line.alive = true;
      if (op === 8) return line.close();
      if (op === 9) socket.write(frame(10, data));
      if (op > 7) continue;
      if (op > 2 || !op === !parts.length) return end();
      if (op) kind = op;
      parts.push(data);
      size += n;
      if (!last) continue;
      const all = parts.length > 1 ? Buffer.concat(parts) : data;
      parts = [];
      size = 0;
      on.message(kind === 1 ? all.toString() : all);
    }
  });
  return line;
}
