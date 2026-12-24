import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  const memberships = await prisma.membership.findMany({ where: { userId: user.id }, include: { workspace: true } });
  return NextResponse.json({ workspaces: memberships.map(m => ({ ...m.workspace, role: m.role })) });
}
