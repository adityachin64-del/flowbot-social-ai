import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string().min(1),url:z.string().url(),automationId:z.string().optional()});
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 return NextResponse.json({feeds:await prisma.rssFeed.findMany({where:{workspaceId},orderBy:{createdAt:"desc"}})});
}
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Valid RSS URL required"},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 const url=new URL(d.url);if(!["http:","https:"].includes(url.protocol))return NextResponse.json({error:"Only HTTP(S) feed URLs are supported."},{status:400});
 const feed=await prisma.rssFeed.create({data:{workspaceId:d.workspaceId,url:d.url,automationId:d.automationId}});return NextResponse.json({feed},{status:201});
}
