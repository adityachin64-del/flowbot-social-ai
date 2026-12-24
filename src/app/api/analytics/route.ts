import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const url=new URL(request.url);const workspaceId=url.searchParams.get("workspaceId");const channelId=url.searchParams.get("channelId");
 if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const where={workspaceId,...(channelId?{channelId}:{})};
 const [metrics,channels]=await Promise.all([
  prisma.socialMetric.findMany({where,orderBy:{capturedAt:"desc"},take:1000,include:{channel:{select:{id:true,name:true,provider:true,username:true}}}}),
  prisma.socialChannel.findMany({where:{workspaceId,enabled:true},select:{id:true,name:true,provider:true,username:true}})
 ]);
 const latestByChannel=new Map<string,typeof metrics[number]>();
 for(const metric of metrics){if(!latestByChannel.has(metric.channelId))latestByChannel.set(metric.channelId,metric);}
 const latest=[...latestByChannel.values()];
 const totals=latest.reduce((a,m)=>({followers:a.followers+(m.followers??0),impressions:a.impressions+(m.impressions??0),reach:a.reach+(m.reach??0),likes:a.likes+(m.likes??0),comments:a.comments+(m.comments??0),shares:a.shares+(m.shares??0),clicks:a.clicks+(m.clicks??0)}),{followers:0,impressions:0,reach:0,likes:0,comments:0,shares:0,clicks:0});
 return NextResponse.json({channels,metrics,totals,source:"official-provider-sync",note:"Metrics appear only after a connected provider's analytics sync has run."});
}
