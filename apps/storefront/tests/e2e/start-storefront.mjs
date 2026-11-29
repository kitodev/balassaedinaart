// Builds the storefront, waits until the e2e backend has written its publishable key, then starts it.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const env = process.env;
const build = spawnSync("npx", ["next", "build"], { env, stdio: "inherit" });
if (build.status !== 0) process.exit(build.status ?? 1);

for (let waited = 0; !existsSync(env.E2E_KEY_FILE); waited += 1) {
  if (waited > 600) throw new Error("The e2e backend did not start.");
  await sleep(1000);
}
const key = readFileSync(env.E2E_KEY_FILE, "utf8").trim();

const server = spawn("npx", ["next", "start", "-p", env.APP_PORT], {
  env: { ...env, MEDUSA_PUBLISHABLE_KEY: key },
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
