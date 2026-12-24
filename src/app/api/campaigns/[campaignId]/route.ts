import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function DELETE(_request:Request,{params}:{params:Promise<{campaignId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {campaignId}=await params;const campaign=await prisma.campaign.findUnique({where:{id:campaignId},select:{id:true,workspaceId:true}});
 if(!campaign)return NextResponse.json({error:"Campaign not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:campaign.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 await prisma.campaign.delete({where:{id:campaignId}});return NextResponse.json({ok:true});
}
