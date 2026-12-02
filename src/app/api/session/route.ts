import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { loginSchema } from "@/lib/validation";
import { handleRouteError, jsonError, readJson } from "@/lib/http";

/** Mock login: select one of the seeded users. */
export async function POST(req: Request) {
  try {
    const { userId } = loginSchema.parse(await readJson(req));
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return jsonError("Unknown user", 404);

    const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
    res.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
