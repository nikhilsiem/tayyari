// Entry point: node src/server.mjs  (env: see README.md)
import { createRelay, envConfig } from "./relay.mjs";

const cfg = envConfig();
let relay;
try {
  relay = createRelay(cfg);
} catch (e) {
  console.error(String(e.message ?? e));
  process.exit(1);
}
relay.server.listen(cfg.port, "0.0.0.0", () => console.log(JSON.stringify({ ev: "listening", port: cfg.port, silenceMs: cfg.silenceMs, streamType: cfg.streamType })));
const stop = () => {
  relay.close();
  setTimeout(() => process.exit(0), 500).unref();
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
