import "dotenv/config";
import pg from "pg";
const email = process.argv[2]?.toLowerCase();
if (!email) throw new Error("Pemakaian: npm run admin:grant -- email@contoh.com");
const client = new pg.Client(process.env.DATABASE_URL);
await client.connect();
const done = await client.query(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]);
console.log(done.rowCount ? `${email} sekarang admin` : `Akun ${email} tidak ditemukan`);
await client.end();
