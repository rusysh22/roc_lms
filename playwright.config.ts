import { defineConfig, devices } from "@playwright/test";

// Runs a production build on its own port, folder, and database.
const port = 3410;
const env = {
  DATABASE_URL: "postgresql://excelhack:local-only@127.0.0.1:55440/excelhack_test",
  BETTER_AUTH_URL: `http://localhost:${port}`,
  BETTER_AUTH_SECRET: "end-to-end-tests-only-not-a-real-secret",
  NEXT_DIST_DIR: ".next-test",
  AUTH_PROXY_IP_HEADER: "x-test-ip",
  GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", SMTP_HOST: "", SMTP_FROM: "",
  // tests/e2e/billing.spec.ts plays Berlanggan on this port.
  BERLANGGAN_URL: "http://127.0.0.1:3499", BERLANGGAN_WEBHOOK_SECRET: "webhook-tests-only", BERLANGGAN_PRODUCT_SECRET: "", BERLANGGAN_PUBLIC_KEY: "",
};
Object.assign(process.env, env);
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  use: { baseURL: process.env.BASE_URL ?? `http://localhost:${port}`, trace: "retain-on-failure", locale: "id-ID", // The tutorial has its own test and stays closed everywhere else.
    storageState: { cookies: [], origins: [{ origin: process.env.BASE_URL ?? "http://localhost:3410", localStorage: [{ name: "eh_tours", value: "off" }] }] },
    contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "desktop", testIgnore: /mobile|billing/, use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 860 } } },
    { name: "mobile", testMatch: /mobile/, use: { ...devices["Pixel 7"] } },
    // Changes how the whole site sells, so it runs after everything else.
    { name: "billing", testMatch: /billing/, dependencies: ["desktop", "mobile"], use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } } },
  ],
  webServer: process.env.BASE_URL ? undefined : {
    command: `npx prisma migrate deploy && npx tsx scripts/seed.ts && npx next build && npx next start -p ${port}`,
    url: `http://localhost:${port}/api/health`, env, timeout: 180_000, reuseExistingServer: true,
  },
});
