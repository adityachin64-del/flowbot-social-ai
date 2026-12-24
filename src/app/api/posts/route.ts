import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const createInput = z.object({ workspaceId: z.string().min(1), body: z.string().max(30000), title: z.string().max(200).optional(), channelIds: z.array(z.string()).max(20).default([]), scheduledAt: z.string().datetime().optional(), campaignId: z.string().optional(), status: z.enum(["DRAFT","PENDING_APPROVAL","SCHEDULED"]).default("DRAFT") });
export async function GET(request: Request) {
  const user = await getAuthUser(); if (!user) return NextResponse.json({error:"Unauthenticated"},{status:401});
  const { searchParams } = new URL(request.url); const workspaceId = searchParams.get("workspaceId");
  if (!workspaceId) return NextResponse.json({error:"workspaceId is required"},{status:400});
  const member = await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});
  if (!member) return NextResponse.json({error:"Workspace not found"},{status:404});
  const posts = await prisma.post.findMany({where:{workspaceId},include:{targets:{include:{channel:{select:{id:true,name:true,provider:true,username:true}}}},campaign:true},orderBy:{createdAt:"desc"},take:100});
  return NextResponse.json({posts});
}
export async function POST(request: Request) {
  const user = await getAuthUser(); if (!user) return NextResponse.json({error:"Unauthenticated"},{status:401});
  const parsed = createInput.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({error:"Invalid post data",details:parsed.error.flatten()},{status:400});
  const data=parsed.data;
  const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:data.workspaceId}}});
  if (!member || !["OWNER","ADMIN","EDITOR"].includes(member.role)) return NextResponse.json({error:"Not allowed"},{status:403});
  if(data.channelIds.length){const count=await prisma.socialChannel.count({where:{id:{in:data.channelIds},workspaceId:data.workspaceId,enabled:true}});if(count!==data.channelIds.length)return NextResponse.json({error:"One or more channels do not belong to this workspace."},{status:400});}
  const scheduledAt=data.scheduledAt?new Date(data.scheduledAt):null;
  if(data.status==="SCHEDULED" && (!scheduledAt || scheduledAt<=new Date()))return NextResponse.json({error:"Scheduled posts must have a future date."},{status:400});
  const post=await prisma.post.create({data:{workspaceId:data.workspaceId,creatorId:user.id,body:data.body,title:data.title,status:data.status,scheduledAt,campaignId:data.campaignId,targets:{create:data.channelIds.map(channelId=>({channelId,status:data.status}))},...(data.status==="SCHEDULED"?{jobs:{create:{runAt:scheduledAt!}}}:{})},include:{targets:true}});
  await prisma.auditEvent.create({data:{workspaceId:data.workspaceId,actorId:user.id,action:"post.created",entityType:"Post",entityId:post.id}});
  return NextResponse.json({post},{status:201});
}
