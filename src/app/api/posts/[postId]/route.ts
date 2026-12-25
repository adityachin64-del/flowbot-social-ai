import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const patchInput=z.object({
 body:z.string().max(30000).optional(),
 title:z.string().max(200).nullable().optional(),
 status:z.enum(["DRAFT","PENDING_APPROVAL","SCHEDULED","PUBLISHED","CANCELLED"]).optional(),
 scheduledAt:z.string().datetime().nullable().optional(),
 targetOverrides:z.array(z.object({channelId:z.string().min(1),bodyOverride:z.string().max(30000).nullable()})).max(20).optional()
});
export async function PATCH(request:Request,{params}:{params:Promise<{postId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {postId}=await params;const post=await prisma.post.findUnique({where:{id:postId},select:{id:true,workspaceId:true}});
 if(!post)return NextResponse.json({error:"Post not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:post.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 const parsed=patchInput.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid post data",details:parsed.error.flatten()},{status:400});
 const data=parsed.data;const date=data.scheduledAt?new Date(data.scheduledAt):data.scheduledAt===null?null:undefined;
 if(data.status==="SCHEDULED"&&(!date||date<=new Date()))return NextResponse.json({error:"Choose a future schedule time."},{status:400});
 const overrideIds=(data.targetOverrides??[]).map(item=>item.channelId);
 if(new Set(overrideIds).size!==overrideIds.length)return NextResponse.json({error:"Duplicate channel overrides are not allowed."},{status:400});
 if(overrideIds.length){
  const targets=await prisma.postTarget.findMany({where:{postId},select:{channelId:true}});
  const targetIds=new Set(targets.map(item=>item.channelId));
  if(overrideIds.some(id=>!targetIds.has(id)))return NextResponse.json({error:"Target override references a channel that is not attached to this post."},{status:400});
 }
 const updated=await prisma.$transaction(async tx=>{
  for(const item of data.targetOverrides??[])await tx.postTarget.update({where:{postId_channelId:{postId,channelId:item.channelId}},data:{bodyOverride:item.bodyOverride}});
  const value=await tx.post.update({where:{id:postId},data:{body:data.body,title:data.title,status:data.status,scheduledAt:date},include:{targets:{include:{channel:{select:{id:true,name:true,provider:true}}}}}});
  if(data.status==="SCHEDULED"&&date){
   const existing=await tx.publishJob.findFirst({where:{postId}});
   if(existing) await tx.publishJob.update({where:{id:existing.id},data:{status:"PENDING",runAt:date,attempts:0,lastError:null,lockedAt:null,completedAt:null}});
   else await tx.publishJob.create({data:{postId,runAt:date}});
  }
  if(data.status==="CANCELLED")await tx.publishJob.updateMany({where:{postId,status:{in:["PENDING","PROCESSING"]}},data:{status:"CANCELLED"}});
  return value;
 });
 await prisma.auditEvent.create({data:{workspaceId:post.workspaceId,actorId:user.id,action:"post.updated",entityType:"Post",entityId:postId,metadata:{targetOverrides:overrideIds.length}}});
 return NextResponse.json({post:updated});
}
export async function DELETE(_request:Request,{params}:{params:Promise<{postId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {postId}=await params;const post=await prisma.post.findUnique({where:{id:postId},select:{id:true,workspaceId:true}});
 if(!post)return NextResponse.json({error:"Post not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:post.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 await prisma.post.delete({where:{id:postId}});return NextResponse.json({ok:true});
}
