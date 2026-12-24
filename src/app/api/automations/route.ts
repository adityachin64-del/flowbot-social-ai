import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
const input=z.object({workspaceId:z.string().min(1),name:z.string().trim().min(1).max(120),type:z.enum(["RSS","EVERGREEN"]),config:z.record(z.string(),z.unknown()),enabled:z.boolean().default(true)});
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const automations=await prisma.socialAutomation.findMany({where:{workspaceId},orderBy:{createdAt:"desc"}});return NextResponse.json({automations});
}
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid automation",details:parsed.error.flatten()},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 const automation=await prisma.socialAutomation.create({data:{...d,config:d.config as Prisma.InputJsonValue,createdById:user.id}});return NextResponse.json({automation},{status:201});
}
