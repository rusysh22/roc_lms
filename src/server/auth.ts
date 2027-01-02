import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db";
import { noteOwner } from "./guard";
import { mailReady, sendMail } from "./mail";

export const googleReady = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function create() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!secret || secret.length < 32 || !baseURL)
    throw new Error("BETTER_AUTH_URL and a 32 character BETTER_AUTH_SECRET are required");
  const origin = new URL(baseURL);
  const ipHeader = process.env.AUTH_PROXY_IP_HEADER;
  if (!ipHeader && process.env.NODE_ENV === "production")
    console.warn("AUTH_PROXY_IP_HEADER is empty. All visitors share one sign-in rate limit.");
  return betterAuth({
    appName: "ExcelHack Academy",
    baseURL: origin.origin,
    secret,
    database: prismaAdapter(db(), { provider: "postgresql", transaction: true }),
    trustedOrigins: [origin.origin],
    verification: { storeIdentifier: "hashed" },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: mailReady(),
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendMail({
          to: user.email,
          subject: "Atur ulang kata sandi / Reset your password",
          text: `Buka tautan ini untuk membuat kata sandi baru.\nOpen this link to choose a new password.\n\n${url}`,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: mailReady(),
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendMail({
          to: user.email,
          subject: "Konfirmasi email / Confirm your email",
          text: `Buka tautan ini untuk mengaktifkan akun.\nOpen this link to activate your account.\n\n${url}`,
        });
      },
    },
    socialProviders: googleReady()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            prompt: "select_account",
          },
        }
      : {},
    // Every way of signing in ends here, Google included.
    databaseHooks: {
      session: {
        create: {
          after: async (session, context) => {
            const from = context?.headers ?? context?.request?.headers;
            if (from && (await db().user.count({ where: { id: session.userId, role: "ADMIN" } }))) await noteOwner(session.userId, new Headers(from));
          },
        },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-up/email": { window: 60, max: 5 },
        "/sign-in/email": { window: 60, max: 10 },
        "/request-password-reset": { window: 60, max: 3 },
      },
    },
    advanced: {
      useSecureCookies: origin.protocol === "https:",
      ipAddress: { ipAddressHeaders: ipHeader ? [ipHeader] : [] },
    },
  });
}
let instance: ReturnType<typeof create> | undefined;
export const auth = () => (instance ??= create());
