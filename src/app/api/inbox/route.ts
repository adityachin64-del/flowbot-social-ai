import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { InboxCommentStatus } from "@prisma/client";
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const url=new URL(request.url);const workspaceId=url.searchParams.get("workspaceId");const status=url.searchParams.get("status");
 const validStatuses=Object.values(InboxCommentStatus);
 if(status&&!validStatuses.includes(status as InboxCommentStatus))return NextResponse.json({error:"Invalid status"},{status:400});
 if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const comments=await prisma.socialComment.findMany({where:{workspaceId,...(status?{status:status as InboxCommentStatus}:{})},include:{channel:{select:{name:true,provider:true,username:true}},assignedTo:{select:{name:true,email:true}}},orderBy:{publishedAt:"desc"},take:200});
 return NextResponse.json({comments});
}
