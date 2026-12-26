// One command for local work: env file, database, migrations, web server.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { startPostgres } from "./postgres.mjs";

if (!existsSync(".env")) {
  const example = readFileSync(".env.example", "utf8");
  writeFileSync(".env", example.replace("replace-me", randomBytes(32).toString("hex")));
  console.log("Berkas .env dibuat dari .env.example");
}
const pg = await startPostgres();
const prisma = (...args) => {
  const run = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", ...args], { stdio: "inherit" });
  if (run.status) process.exit(run.status);
};
prisma("generate");
prisma("migrate", "deploy");
spawnSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/seed.ts"], { stdio: "inherit" });
const web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", "3400"], { stdio: "inherit" });
const stop = () => web.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
web.on("exit", async (code) => {
  await pg?.stop();
  process.exit(code ?? 0);
});
