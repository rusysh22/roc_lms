// Copies the starting content into the database. Safe to repeat: rows that
// already exist, also edited or deleted ones, are left alone.
import "dotenv/config";
import pg from "pg";
import { seedCourses, seedExercises, seedSite } from "../src/content/seed";

const client = new pg.Client(process.env.DATABASE_URL);
await client.connect();
await client.query("BEGIN");
let added = 0;
for (const [i, c] of seedCourses.entries())
  added += (await client.query(`INSERT INTO "Course" (slug, position, status, data, "updatedAt") VALUES ($1, $2, 'PUBLISHED', $3, now()) ON CONFLICT DO NOTHING`, [c.slug, i, JSON.stringify(c)])).rowCount ?? 0;
for (const [i, e] of seedExercises.entries())
  added += (await client.query(`INSERT INTO "Exercise" (id, position, status, data, "updatedAt") VALUES ($1, $2, 'PUBLISHED', $3, now()) ON CONFLICT DO NOTHING`, [e.id, i, JSON.stringify(e)])).rowCount ?? 0;
await client.query(`INSERT INTO "Site" (id, data) VALUES (1, $1) ON CONFLICT DO NOTHING`, [JSON.stringify(seedSite)]);
if (added) await client.query(`UPDATE "Site" SET version = version + 1 WHERE id = 1`);
await client.query("COMMIT");
await client.end();
console.log(added ? `${added} isi awal ditambahkan` : "Isi awal sudah lengkap");
