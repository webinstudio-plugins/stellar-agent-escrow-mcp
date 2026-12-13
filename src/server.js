/**
 * Local Node.js HTTP Server Adapter for OrbitEscrow
 * Runs the exact same Cloudflare Worker fetch() handler locally on Node.js 20+ without Wrangler login.
 */

import http from "node:http";
import worker from "./index.js";

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";

const env = {
  STELLAR_NETWORK: process.env.STELLAR_NETWORK || "testnet",
  STELLAR_HORIZON_URL: process.env.STELLAR_HORIZON_URL || "https://horizon-testnet.stellar.org",
  STELLAR_FRIENDBOT_URL: process.env.STELLAR_FRIENDBOT_URL || "https://friendbot.stellar.org",
  STELLAR_EXPERT_BASE_URL: process.env.STELLAR_EXPERT_BASE_URL || "https://stellar.expert/explorer/testnet",
  PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL || `http://${HOST}:${PORT}`,
};

const server = http.createServer(async (req, res) => {
  try {
    const url = `http://${req.headers.host || `${HOST}:${PORT}`}${req.url || "/"}`;
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const body = chunks.length > 0 && req.method !== "GET" && req.method !== "HEAD" ? Buffer.concat(chunks) : undefined;
    const request = new Request(url, {
      method: req.method,
      headers: req.headers,
      body,
    });

    const response = await worker.fetch(request, env, {});
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    const outBuf = Buffer.from(await response.arrayBuffer());
    res.end(outBuf);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`OrbitEscrow local server running at http://${HOST}:${PORT}`);
  console.log(`  UI:   http://${HOST}:${PORT}/`);
  console.log(`  MCP:  http://${HOST}:${PORT}/mcp`);
  console.log(`  API:  http://${HOST}:${PORT}/api/health`);
});
