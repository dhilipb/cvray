import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { NextAuthOptions, Session, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;
// Failed logins only, so a wrong-password flood can't lock the real user out after they succeed.
// Per username blunts guessing one account; per IP blunts spraying one password across many.
const isUserLoginLimited = createRateLimiter(10, 15 * 60 * 1000);
const isIpLoginLimited = createRateLimiter(50, 15 * 60 * 1000);

/* --------- Auth Configuration --------- */

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.username || !credentials.password) return null;
        // Register caps passwords at 128; longer input only costs us hashing time
        if (credentials.password.length > 128 || credentials.username.length > 64) return null;
        const username = credentials.username.trim().toLowerCase();
        const ip = clientIp(req?.headers);
        if (isUserLoginLimited(username, false) || isIpLoginLimited(ip, false)) {
          throw new Error("Too many attempts, try again later");
        }
        const user = await prisma.user.findUnique({
          where: { username },
          select: { id: true, username: true, passwordHash: true },
        });
        // Always run scrypt so unknown usernames are not distinguishable by response time
        const ok = await verifyPassword(credentials.password, user?.passwordHash ?? DUMMY_HASH);
        if (!user?.passwordHash || !ok) {
          isUserLoginLimited(username);
          isIpLoginLimited(ip);
          return null;
        }
        return { id: user.id, name: user.username };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub as string;
      }
      return session;
    },
    async jwt({ token }) {
      return token;
    },
  },
  pages: {
    signIn: "/",
  },
  // debug logs tokens and secrets; never enable in production
  debug: process.env.NODE_ENV === "development",
};

/* --------- Passwords --------- */

// scrypt from node:crypto, stored as "salt:hash" (hex)
// Async so a burst of logins does not block the event loop
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptAsync(password, salt, 64)).toString("hex")}`;
}

const DUMMY_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await scryptAsync(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}

/* --------- Temporary auth bypass --------- */

// Set AUTH_DISABLED=true in .env to skip login locally; ignored in production builds
export const AUTH_DISABLED =
  process.env.AUTH_DISABLED === "true" && process.env.NODE_ENV !== "production";

const GUEST_EMAIL = "guest@localhost";

export async function getAuthSession(): Promise<Session | null> {
  if (!AUTH_DISABLED) return getServerSession(authOptions);
  const user = await prisma.user.upsert({
    where: { email: GUEST_EMAIL },
    update: {},
    create: { email: GUEST_EMAIL, name: "Guest" },
  });
  return { user: { id: user.id, name: user.name, email: user.email }, expires: "" };
}
