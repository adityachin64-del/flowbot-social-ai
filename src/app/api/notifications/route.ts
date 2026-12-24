import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const patchInput=z.object({notificationIds:z.array(z.string()).min(1).max(100)});
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const notifications=await prisma.notification.findMany({where:{userId:user.id,workspaceId},orderBy:{createdAt:"desc"},take:100});
 return NextResponse.json({notifications,unread:notifications.filter(n=>!n.readAt).length});
}
export async function PATCH(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=patchInput.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"notificationIds required"},{status:400});
 const updated=await prisma.notification.updateMany({where:{id:{in:parsed.data.notificationIds},userId:user.id},data:{readAt:new Date()}});
 return NextResponse.json({updated:updated.count});
}
