import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
export async function GET() { const user = await getAuthUser(); return user ? NextResponse.json({ user }) : NextResponse.json({ error: "Unauthenticated" }, { status: 401 }); }
