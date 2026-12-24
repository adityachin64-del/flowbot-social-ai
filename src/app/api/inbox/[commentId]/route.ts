import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({status:z.enum(["OPEN","IN_PROGRESS","RESOLVED","HIDDEN"]).optional(),assignedToId:z.string().nullable().optional(),internalNote:z.string().max(5000).optional()});
export async function PATCH(request:Request,{params}:{params:Promise<{commentId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {commentId}=await params;const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid inbox update"},{status:400});
 const comment=await prisma.socialComment.findUnique({where:{id:commentId}});if(!comment)return NextResponse.json({error:"Comment not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:comment.workspaceId}}});if(!member)return NextResponse.json({error:"Not allowed"},{status:403});
 if(parsed.data.assignedToId){const assignee=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:parsed.data.assignedToId,workspaceId:comment.workspaceId}}});if(!assignee)return NextResponse.json({error:"Assignee is not a workspace member"},{status:400});}
 const updated=await prisma.socialComment.update({where:{id:commentId},data:{status:parsed.data.status,assignedToId:parsed.data.assignedToId}});
 if(parsed.data.internalNote)await prisma.inboxNote.create({data:{commentId,authorId:user.id,body:parsed.data.internalNote}});
 return NextResponse.json({comment:updated});
}
