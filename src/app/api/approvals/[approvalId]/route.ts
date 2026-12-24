import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({decision:z.enum(["APPROVED","REJECTED"]),comment:z.string().max(2000).optional()});
export async function PATCH(request:Request,{params}:{params:Promise<{approvalId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {approvalId}=await params;const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Choose APPROVED or REJECTED"},{status:400});
 const approval=await prisma.approvalRequest.findUnique({where:{id:approvalId}});if(!approval)return NextResponse.json({error:"Approval not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:approval.workspaceId}}});
 if(!member||!["OWNER","ADMIN","APPROVER"].includes(member.role))return NextResponse.json({error:"Only workspace approvers can decide."},{status:403});
 if(approval.status!=="PENDING")return NextResponse.json({error:"This approval has already been decided."},{status:409});
 const updated=await prisma.$transaction(async tx=>{
  const result=await tx.approvalRequest.update({where:{id:approvalId},data:{status:parsed.data.decision,decidedById:user.id,decidedAt:new Date()}});
  await tx.post.update({where:{id:approval.postId},data:{status:parsed.data.decision==="APPROVED"?"DRAFT":"DRAFT"}});
  if(parsed.data.comment)await tx.approvalComment.create({data:{approvalId,authorId:user.id,body:parsed.data.comment}});
  await tx.auditEvent.create({data:{workspaceId:approval.workspaceId,actorId:user.id,action:"approval."+parsed.data.decision.toLowerCase(),entityType:"ApprovalRequest",entityId:approvalId}});
  await tx.notification.create({data:{workspaceId:approval.workspaceId,userId:approval.requestedById,type:"APPROVAL_DECIDED",title:"Approval "+parsed.data.decision.toLowerCase(),body:"Your post was "+parsed.data.decision.toLowerCase()+" by "+(user.name??user.email)+"."}});
  return result;
 });
 return NextResponse.json({approval:updated});
}
