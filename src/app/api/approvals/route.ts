import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const input=z.object({workspaceId:z.string().min(1),postId:z.string().min(1),note:z.string().max(2000).optional()});
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const approvals=await prisma.approvalRequest.findMany({where:{workspaceId},include:{post:{select:{id:true,title:true,body:true,status:true,scheduledAt:true,creator:{select:{name:true,email:true}}}},requestedBy:{select:{id:true,name:true,email:true}},decidedBy:{select:{id:true,name:true,email:true}},comments:{include:{author:{select:{name:true,email:true}}},orderBy:{createdAt:"asc"}}},orderBy:{createdAt:"desc"},take:100});
 return NextResponse.json({approvals});
}
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid approval request"},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 const post=await prisma.post.findFirst({where:{id:d.postId,workspaceId:d.workspaceId}});if(!post)return NextResponse.json({error:"Post not found"},{status:404});
 const approval=await prisma.approvalRequest.upsert({where:{postId:d.postId},create:{workspaceId:d.workspaceId,postId:d.postId,requestedById:user.id,note:d.note},update:{status:"PENDING",requestedById:user.id,decidedById:null,decidedAt:null,note:d.note}});
 await prisma.post.update({where:{id:post.id},data:{status:"PENDING_APPROVAL"}});
 const approvers=await prisma.membership.findMany({where:{workspaceId:d.workspaceId,role:{in:["OWNER","ADMIN","APPROVER"]},userId:{not:user.id}},select:{userId:true}});
 if(approvers.length)await prisma.notification.createMany({data:approvers.map(item=>({workspaceId:d.workspaceId,userId:item.userId,type:"APPROVAL_REQUESTED",title:"Post needs approval",body:"A post was submitted for review: "+(post.title??post.body.slice(0,120))}))});
 return NextResponse.json({approval},{status:201});
}
