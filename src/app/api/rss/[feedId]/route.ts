import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function DELETE(_request:Request,{params}:{params:Promise<{feedId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {feedId}=await params;const feed=await prisma.rssFeed.findUnique({where:{id:feedId}});if(!feed)return NextResponse.json({error:"Feed not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:feed.workspaceId}}});if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 await prisma.rssFeed.delete({where:{id:feedId}});return NextResponse.json({ok:true});
}
