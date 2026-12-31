import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fieldErrors } from "@/lib/schemas";
import { adminAuth, isBackendConfigured } from "./firebase-admin";

/** An error whose message is safe and useful to show to the customer. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export type User = { uid: string; email: string | null; emailVerified: boolean; name: string | null; isAdmin: boolean };

type Access = "public" | "user" | "admin";
type Handler<P> = (ctx: { req: NextRequest; user: User | null; params: P }) => Promise<unknown>;

async function readUser(req: NextRequest): Promise<User | null> {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  try {
    // "true" also rejects tokens of disabled accounts and revoked sessions.
    const token = await adminAuth().verifyIdToken(header.slice(7), true);
    return {
      uid: token.uid,
      email: token.email?.toLowerCase() ?? null,
      emailVerified: token.email_verified === true,
      name: (token.name as string | undefined) ?? null,
      isAdmin: token.admin === true,
    };
  } catch {
    throw new ApiError(401, "Your session has ended. Sign in again to continue.");
  }
}

/** Wraps every route: backend check, sign-in and role check, and consistent errors. */
export function route<P = Record<string, never>>(access: Access, handler: Handler<P>) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      if (!isBackendConfigured())
        throw new ApiError(503, "This store is not connected to its database yet, so this can't be completed.", {
          code: "not_configured",
        });
      const user = await readUser(req);
      if (access !== "public" && !user) throw new ApiError(401, "Sign in to continue.");
      if (access === "admin" && !user?.isAdmin) throw new ApiError(403, "This account does not have admin access.");
      const result = await handler({ req, user, params: await ctx.params });
      return NextResponse.json(result ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ApiError)
        return NextResponse.json({ error: error.message, ...error.extra }, { status: error.status });
      if (error instanceof z.ZodError)
        return NextResponse.json({ error: "Check the highlighted fields.", fields: fieldErrors(error) }, { status: 400 });
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, error);
      return NextResponse.json({ error: "Something went wrong on our side. Nothing was changed. Try again." }, { status: 500 });
    }
  };
}

export async function readJson(req: NextRequest, maxBytes = 100_000): Promise<unknown> {
  const raw = await req.text();
  if (raw.length > maxBytes) throw new ApiError(413, "That is too much data for one request.");
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError(400, "The request could not be read.");
  }
}
