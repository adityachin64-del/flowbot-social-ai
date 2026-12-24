import { NextRequest, NextResponse } from "next/server";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
export function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/api/") || !MUTATING.has(request.method)) return NextResponse.next();
  if (request.nextUrl.pathname === "/api/worker/claim") return NextResponse.next();
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return NextResponse.json({ error: "A same-origin request is required." }, { status: 403 });
  try {
    const parsed = new URL(origin);
    if (parsed.host !== host || (parsed.protocol !== "https:" && parsed.hostname !== "localhost")) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"] };
