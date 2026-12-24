import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string(),name:z.string().trim().min(1).max(100),color:z.string().regex(/^#[0-9a-f]{6}$/i).optional(),startsAt:z.string().datetime().optional(),endsAt:z.string().datetime().optional()});
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Not found"},{status:404});
 const campaigns=await prisma.campaign.findMany({where:{workspaceId},include:{_count:{select:{posts:true}}},orderBy:{createdAt:"desc"}});return NextResponse.json({campaigns});
}
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid campaign data"},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 const campaign=await prisma.campaign.create({data:{workspaceId:d.workspaceId,name:d.name,color:d.color,startsAt:d.startsAt?new Date(d.startsAt):undefined,endsAt:d.endsAt?new Date(d.endsAt):undefined}});
 return NextResponse.json({campaign},{status:201});
}
