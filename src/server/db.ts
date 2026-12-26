import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const store = globalThis as unknown as { db?: PrismaClient };
export function db() {
  if (store.db) return store.db;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const url = new URL(process.env.DATABASE_URL);
  // The pg adapter needs UTC sessions for exact timestamp round trips.
  url.searchParams.set("options", "-c timezone=UTC");
  store.db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url.toString(), connectionTimeoutMillis: 5000 }),
  });
  return store.db;
}
export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
