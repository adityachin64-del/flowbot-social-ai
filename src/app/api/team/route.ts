import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Not found"},{status:404});
 const members=await prisma.membership.findMany({where:{workspaceId},include:{user:{select:{id:true,email:true,name:true}}},orderBy:{createdAt:"asc"}});
 const invites=member.role==="OWNER"||member.role==="ADMIN"?await prisma.workspaceInvite.findMany({where:{workspaceId,acceptedAt:null,expiresAt:{gt:new Date()}},select:{id:true,email:true,role:true,expiresAt:true,createdAt:true},orderBy:{createdAt:"desc"}}):[];
 return NextResponse.json({members:members.map(m=>({id:m.id,role:m.role,user:m.user,createdAt:m.createdAt})),invites});
}
