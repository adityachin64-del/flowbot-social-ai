import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string().min(1),channelId:z.string().min(1),metrics:z.array(z.object({capturedAt:z.string().datetime(),followers:z.number().int().nonnegative().optional(),impressions:z.number().int().nonnegative().optional(),reach:z.number().int().nonnegative().optional(),likes:z.number().int().nonnegative().optional(),comments:z.number().int().nonnegative().optional(),shares:z.number().int().nonnegative().optional(),clicks:z.number().int().nonnegative().optional(),raw:z.record(z.string(),z.unknown()).optional()})).max(100)});
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid metrics payload"},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Only workspace admins can sync analytics."},{status:403});
 const channel=await prisma.socialChannel.findFirst({where:{id:d.channelId,workspaceId:d.workspaceId}});if(!channel)return NextResponse.json({error:"Channel not found"},{status:404});
 const rows=await prisma.$transaction(d.metrics.map(m=>prisma.socialMetric.create({data:{workspaceId:d.workspaceId,channelId:d.channelId,...m,capturedAt:new Date(m.capturedAt)}})));
 return NextResponse.json({inserted:rows.length},{status:201});
}
