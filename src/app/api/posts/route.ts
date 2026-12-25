import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const createInput = z.object({
 workspaceId: z.string().min(1),
 body: z.string().max(30000),
 title: z.string().max(200).optional(),
 channelIds: z.array(z.string()).max(20).default([]),
 targetOverrides: z.array(z.object({channelId:z.string().min(1),bodyOverride:z.string().max(30000)})).max(20).default([]),
 mediaUrls:z.array(z.string().url()).max(10).default([]),
 scheduledAt: z.string().datetime().optional(),
 campaignId: z.string().optional(),
 status: z.enum(["DRAFT","PENDING_APPROVAL","SCHEDULED"]).default("DRAFT")
});
export async function GET(request: Request) {
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId is required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const posts=await prisma.post.findMany({where:{workspaceId},include:{targets:{include:{channel:{select:{id:true,name:true,provider:true,username:true}}}},campaign:true},orderBy:{createdAt:"desc"},take:100});
 return NextResponse.json({posts});
}
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=createInput.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid post data",details:parsed.error.flatten()},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 if(d.channelIds.length){const count=await prisma.socialChannel.count({where:{id:{in:d.channelIds},workspaceId:d.workspaceId,enabled:true}});if(count!==d.channelIds.length)return NextResponse.json({error:"Invalid channel selection"},{status:400});}
 const overrideIds=d.targetOverrides.map(item=>item.channelId);
 if(new Set(overrideIds).size!==overrideIds.length||overrideIds.some(id=>!d.channelIds.includes(id)))return NextResponse.json({error:"Each target override must reference one selected channel, without duplicates."},{status:400});
 if(d.campaignId){const campaign=await prisma.campaign.findFirst({where:{id:d.campaignId,workspaceId:d.workspaceId}});if(!campaign)return NextResponse.json({error:"Campaign not found in this workspace"},{status:400});}
 const scheduledAt=d.scheduledAt?new Date(d.scheduledAt):null;
 if(d.status==="SCHEDULED"&&(!scheduledAt||scheduledAt<=new Date()))return NextResponse.json({error:"Scheduled posts must have a future date."},{status:400});
 const overrides=new Map(d.targetOverrides.map(item=>[item.channelId,item.bodyOverride]));
 const post=await prisma.post.create({data:{workspaceId:d.workspaceId,creatorId:user.id,body:d.body,title:d.title,mediaUrls:d.mediaUrls,status:d.status,scheduledAt,campaignId:d.campaignId,targets:{create:d.channelIds.map(channelId=>({channelId,status:d.status,bodyOverride:overrides.get(channelId)}))},...(d.status==="SCHEDULED"?{jobs:{create:{runAt:scheduledAt!}}}:{})},include:{targets:true}});
 await prisma.auditEvent.create({data:{workspaceId:d.workspaceId,actorId:user.id,action:"post.created",entityType:"Post",entityId:post.id,metadata:{targetOverrides:overrideIds.length}}});
 return NextResponse.json({post},{status:201});
}
