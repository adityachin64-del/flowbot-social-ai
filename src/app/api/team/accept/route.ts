import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({token:z.string().min(20).max(200)});
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Sign in before accepting an invitation."},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid invite token."},{status:400});
 const tokenHash=createHash("sha256").update(parsed.data.token).digest("hex");
 const invite=await prisma.workspaceInvite.findUnique({where:{tokenHash}});
 if(!invite||invite.acceptedAt||invite.expiresAt<=new Date())return NextResponse.json({error:"This invitation is invalid or has expired."},{status:410});
 if(invite.email!==user.email.toLowerCase())return NextResponse.json({error:"Sign in with the email address the invitation was sent to."},{status:403});
 await prisma.$transaction([
  prisma.membership.upsert({where:{userId_workspaceId:{userId:user.id,workspaceId:invite.workspaceId}},create:{userId:user.id,workspaceId:invite.workspaceId,role:invite.role},update:{role:invite.role}}),
  prisma.workspaceInvite.update({where:{id:invite.id},data:{acceptedAt:new Date()}})
 ]);
 return NextResponse.json({ok:true,workspaceId:invite.workspaceId});
}
