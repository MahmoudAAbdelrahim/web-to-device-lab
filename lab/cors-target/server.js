// هدف مختبر محلي صغير لاختبار CORS وPrivate Network Access.
// بيشتغل جوه شبكة المختبر المعزولة أو على 127.0.0.1 بس. مش بيتصل بأي حاجة خارجية.
const http = require("http");
const PORT = Number(process.env.PORT || 8081);

const server = http.createServer((req, res) => {
  const origin = req.headers.origin || "";
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  // CORS: بيسمح لأصل واحد محدد فقط — جرّب تغيّره وتشوف الرفض
  const allowed = ["http://127.0.0.1:3000", "http://localhost:3000"];
  const allow = allowed.includes(origin);

  if (url.pathname === "/private") {
    // Private Network Access: المتصفح بيبعت Access-Control-Request-Private-Network
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": allow ? origin : "null",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "content-type",
        "Access-Control-Allow-Private-Network": "true",
        "Vary": "Origin",
      });
      return res.end();
    }
    res.writeHead(allow ? 200 : 403, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": allow ? origin : "null",
      "Vary": "Origin",
    });
    return res.end(JSON.stringify({ ok: allow, origin: origin || null, private: true }));
  }

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("lab cors target ok\n");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`cors-target listening on ${PORT}`);
});
