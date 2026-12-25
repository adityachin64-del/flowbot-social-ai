import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";

export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const body=await request.json().catch(()=>({}));const workspaceId=typeof body.workspaceId==="string"?body.workspaceId:"";
 if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Only workspace admins can verify providers."},{status:403});
 const channels=await prisma.socialChannel.findMany({where:{workspaceId,enabled:true}});
 const results=await Promise.all(channels.map(async channel=>{
  const checkedAt=new Date().toISOString();if(!channel.accessToken)return {channelId:channel.id,provider:channel.provider,name:channel.name,ok:false,checkedAt,error:"No stored access token"};
  try{
   const token=decryptSecret(channel.accessToken);let endpoint="";
   if(channel.provider==="x")endpoint="https://api.x.com/2/users/me";
   else if(channel.provider==="linkedin")endpoint="https://api.linkedin.com/v2/userinfo";
   else if(channel.provider==="tiktok")endpoint="https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name";
   else if(channel.provider==="youtube")endpoint="https://youtube.googleapis.com/youtube/v3/channels?part=id&mine=true";
   else if(channel.provider==="threads")endpoint="https://graph.threads.net/v1.0/me?fields=id,username&access_token="+encodeURIComponent(token);
   else if(channel.provider==="facebook"||channel.provider==="instagram")endpoint="https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0")+"/"+encodeURIComponent(channel.providerUserId??"me")+"?fields=id";
   else return {channelId:channel.id,provider:channel.provider,name:channel.name,ok:false,checkedAt,error:"No verification adapter"};
   const response=await fetch(endpoint,{headers:{authorization:"Bearer "+token},signal:AbortSignal.timeout(15000)});
   const data=await response.json().catch(()=>({}));
   return {channelId:channel.id,provider:channel.provider,name:channel.name,ok:response.ok,checkedAt,...(!response.ok?{error:"Provider returned "+response.status,details:data}:{accountId:channel.providerUserId})};
  }catch(error){return {channelId:channel.id,provider:channel.provider,name:channel.name,ok:false,checkedAt,error:error instanceof Error?error.message:"Verification failed"};}
 }));
 return NextResponse.json({checkedAt:new Date().toISOString(),total:results.length,passed:results.filter(x=>x.ok).length,results});
}
