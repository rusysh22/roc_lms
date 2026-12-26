// Vitest fails when the terminal reports a lower-case drive letter (c:\),
// which VS Code does on Windows. Normalise the folder first.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
const cwd = realpathSync.native(process.cwd()).replace(/^[a-z]:/, (d) => d.toUpperCase());
const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(run.status ?? 1);
