import { NextResponse } from "next/server";
import { z } from "zod";
import { createHash,randomBytes } from "node:crypto";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string(),email:z.string().email().max(254),role:z.enum(["ADMIN","EDITOR","APPROVER","VIEWER"]).default("EDITOR")});
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid invitation details."},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Only workspace admins can invite members."},{status:403});
 if(d.role==="ADMIN"&&member.role!=="OWNER")return NextResponse.json({error:"Only the workspace owner can invite another admin."},{status:403});
 const email=d.email.toLowerCase();const existing=await prisma.user.findUnique({where:{email},select:{id:true}});
 if(existing&&await prisma.membership.findUnique({where:{userId_workspaceId:{userId:existing.id,workspaceId:d.workspaceId}}}))return NextResponse.json({error:"This user is already a workspace member."},{status:409});
 const token=randomBytes(32).toString("base64url");const tokenHash=createHash("sha256").update(token).digest("hex");
 const invite=await prisma.workspaceInvite.create({data:{workspaceId:d.workspaceId,email,role:d.role,tokenHash,expiresAt:new Date(Date.now()+7*86400000)}});
 const base=process.env.NEXT_PUBLIC_APP_URL??new URL(request.url).origin;
 return NextResponse.json({invite:{id:invite.id,email:invite.email,role:invite.role,expiresAt:invite.expiresAt},inviteUrl:base+"/?invite="+token},{status:201});
}
