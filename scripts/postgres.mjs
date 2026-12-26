// Local PostgreSQL without Docker. Data lives in .local-db (ignored by git).
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";

const port = 55440;
const databaseDir = path.resolve(".local-db");

const listening = () =>
  new Promise((resolve) => {
    const socket = net.connect(port, "127.0.0.1");
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
  });

/** Starts the database, or returns null when it is already running. */
export async function startPostgres() {
  if (await listening()) return null;
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: "excelhack",
    password: "local-only",
    port,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: ["-h", "127.0.0.1"],
    onLog: () => {},
    onError: () => {},
  });
  if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  for (const name of ["excelhack", "excelhack_test"]) {
    const found = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!found.rowCount) await client.query(`CREATE DATABASE ${name}`);
  }
  await client.end();
  return pg;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pg = await startPostgres();
  console.log(`PostgreSQL siap di 127.0.0.1:${port}`);
  if (pg) {
    const stop = async () => (await pg.stop(), process.exit(0));
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
    setInterval(() => {}, 60000);
  }
}
