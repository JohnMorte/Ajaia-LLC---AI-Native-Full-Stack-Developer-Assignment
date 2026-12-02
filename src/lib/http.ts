import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { firstIssue } from "./validation";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(err: unknown) {
  if (err instanceof ZodError) return jsonError(firstIssue(err), 400);
  console.error(err);
  return jsonError("Something went wrong. Please try again.", 500);
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ZodError([{ code: "custom", message: "Request body must be valid JSON", path: [] }]);
  }
}
