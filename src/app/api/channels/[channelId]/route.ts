import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function DELETE(_request:Request,{params}:{params:Promise<{channelId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {channelId}=await params;const channel=await prisma.socialChannel.findUnique({where:{id:channelId},select:{id:true,workspaceId:true}});
 if(!channel)return NextResponse.json({error:"Channel not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:channel.workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 await prisma.socialChannel.delete({where:{id:channelId}});return NextResponse.json({ok:true});
}
