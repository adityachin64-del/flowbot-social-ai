import { NextResponse } from "next/server";
import { z } from "zod";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

const input = z.object({ email: z.string().email().max(254), password: z.string().min(12).max(128), name: z.string().trim().min(1).max(80).optional(), workspaceName: z.string().trim().min(2).max(80).optional() });
export async function POST(request: Request) {
  try {
    const parsed = input.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and a password of at least 12 characters." }, { status: 400 });
    const email = parsed.data.email.toLowerCase();
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    const user = await prisma.user.create({ data: {
      email, name: parsed.data.name, passwordHash: await hash(parsed.data.password, 12),
      memberships: { create: { role: "OWNER", workspace: { create: { name: parsed.data.workspaceName ?? "My workspace", slug: `${crypto.randomUUID().slice(0,8)}-${Date.now().toString(36)}` } } }
    }, select: { id: true, email: true, name: true } });
    await createSession(user);
    return NextResponse.json({ user }, { status: 201 });
  } catch { return NextResponse.json({ error: "Unable to create account." }, { status: 500 }); }
}
