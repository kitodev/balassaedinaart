// Starts the Medusa backend for the e2e tests on a fresh database:
// drop + create the database, migrate (runs the store setup), add the demo paintings and an admin user,
// write the publishable key for the storefront, then run the server.
import { spawn, spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const env = process.env;
const backend = path.resolve(import.meta.dirname, "../../../backend");
rmSync(env.E2E_KEY_FILE, { force: true });

const admin = new pg.Client({ connectionString: `${env.E2E_DATABASE_SERVER_URL}/postgres` });
await admin.connect();
if (!/_e2e$/.test(env.E2E_DATABASE)) throw new Error("Only a database ending in _e2e may be dropped.");
await admin.query(`DROP DATABASE IF EXISTS "${env.E2E_DATABASE}" WITH (FORCE)`);
await admin.query(`CREATE DATABASE "${env.E2E_DATABASE}"`);
await admin.end();

function medusa(...args) {
  const result = spawnSync("npx", ["medusa", ...args], { cwd: backend, env, stdio: "inherit" });
  if (result.status !== 0) throw new Error(`medusa ${args.join(" ")} failed`);
}
medusa("db:migrate");
medusa("exec", "./src/scripts/seed-paintings.ts");
medusa("user", "-e", env.E2E_ADMIN_EMAIL, "-p", env.E2E_ADMIN_PASSWORD);

const db = new pg.Client({ connectionString: env.DATABASE_URL });
await db.connect();
const { rows } = await db.query("SELECT token FROM api_key WHERE type = 'publishable' LIMIT 1");
await db.end();
writeFileSync(env.E2E_KEY_FILE, rows[0].token);

const server = spawn("npx", ["medusa", "develop"], { cwd: backend, env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
