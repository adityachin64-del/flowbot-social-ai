import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string(),provider:z.enum(["instagram","facebook","linkedin","x","threads","tiktok","youtube","pinterest","reddit","bluesky"]),name:z.string().trim().min(1).max(100),username:z.string().max(100).optional(),providerUserId:z.string().max(200).optional()});
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Not found"},{status:404});
 const channels=await prisma.socialChannel.findMany({where:{workspaceId},select:{id:true,provider:true,providerUserId:true,name:true,username:true,avatarUrl:true,scopes:true,enabled:true,tokenExpiresAt:true,createdAt:true},orderBy:{createdAt:"desc"}});
 return NextResponse.json({channels});
}
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid channel data"},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Only workspace admins can add channels."},{status:403});
 const channel=await prisma.socialChannel.create({data:{workspaceId:d.workspaceId,provider:d.provider,name:d.name,username:d.username,providerUserId:d.providerUserId,scopes:[]},select:{id:true,provider:true,name:true,username:true,enabled:true,createdAt:true}});
 return NextResponse.json({channel},{status:201});
}
