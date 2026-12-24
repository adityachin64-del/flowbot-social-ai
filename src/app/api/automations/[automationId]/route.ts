import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
const input=z.object({name:z.string().trim().min(1).max(120).optional(),config:z.record(z.string(),z.unknown()).optional(),enabled:z.boolean().optional()});
export async function PATCH(request:Request,{params}:{params:Promise<{automationId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {automationId}=await params;const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid automation"},{status:400});
 const item=await prisma.socialAutomation.findUnique({where:{id:automationId}});if(!item)return NextResponse.json({error:"Automation not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:item.workspaceId}}});if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 const {config,...fields}=parsed.data;
 const data:Prisma.SocialAutomationUpdateInput={...fields,...(config!==undefined?{config:config as unknown as Prisma.InputJsonValue}:{})};
 const automation=await prisma.socialAutomation.update({where:{id:automationId},data});return NextResponse.json({automation});
}
export async function DELETE(_request:Request,{params}:{params:Promise<{automationId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {automationId}=await params;const item=await prisma.socialAutomation.findUnique({where:{id:automationId}});if(!item)return NextResponse.json({error:"Automation not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:item.workspaceId}}});if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 await prisma.socialAutomation.delete({where:{id:automationId}});return NextResponse.json({ok:true});
}
