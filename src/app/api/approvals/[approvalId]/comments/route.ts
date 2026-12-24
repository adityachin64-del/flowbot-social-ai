import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({body:z.string().trim().min(1).max(5000)});
export async function POST(request:Request,{params}:{params:Promise<{approvalId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {approvalId}=await params;const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Comment is required"},{status:400});
 const approval=await prisma.approvalRequest.findUnique({where:{id:approvalId},select:{workspaceId:true}});if(!approval)return NextResponse.json({error:"Approval not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:approval.workspaceId}}});if(!member)return NextResponse.json({error:"Not allowed"},{status:403});
 const comment=await prisma.approvalComment.create({data:{approvalId,authorId:user.id,body:parsed.data.body},include:{author:{select:{id:true,name:true,email:true}}}});
 return NextResponse.json({comment},{status:201});
}
