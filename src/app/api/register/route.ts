import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";
import { jsonError, parseBody, serverError } from "../profiles/_lib";

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.-]{3,32}$/, "3-32 characters: letters, numbers, _ . -"),
  password: z.string().min(8, "At least 8 characters").max(128),
});

// shortcut: per-IP limit only, no captcha; add one if sign-ups get abused
const isRegisterRateLimited = createRateLimiter(5, 60 * 60 * 1000);

export async function POST(req: NextRequest) {
  if (isRegisterRateLimited(clientIp(req.headers))) {
    return jsonError("Too many sign-ups, try again later", 429);
  }
  const parsed = await parseBody(req, registerSchema);
  if ("error" in parsed) return parsed.error;
  const data = parsed.data;
  try {
    await prisma.user.create({
      data: {
        username: data.username,
        name: data.username,
        passwordHash: await hashPassword(data.password),
      },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return jsonError("Username already taken", 409);
    }
    return serverError("register", e);
  }
}
