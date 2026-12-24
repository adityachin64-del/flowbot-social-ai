import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";
const input=z.object({body:z.string().trim().min(1).max(5000)});
export async function POST(request:Request,{params}:{params:Promise<{commentId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {commentId}=await params;const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Reply text is required"},{status:400});
 const comment=await prisma.socialComment.findUnique({where:{id:commentId},include:{channel:true}});if(!comment)return NextResponse.json({error:"Comment not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:comment.workspaceId}}});if(!member||!["OWNER","ADMIN","EDITOR","APPROVER"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 if(!comment.channel.accessToken)return NextResponse.json({error:"Reconnect this social account."},{status:409});
 const token=decryptSecret(comment.channel.accessToken);const graph="https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0");
 let response:Response;
 if(comment.channel.provider==="facebook"){
  response=await fetch(graph+"/"+encodeURIComponent(comment.providerCommentId)+"/comments",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:parsed.data.body,access_token:token}),signal:AbortSignal.timeout(20000)});
 }else if(comment.channel.provider==="instagram"){
  response=await fetch(graph+"/"+encodeURIComponent(comment.providerCommentId)+"/replies",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:parsed.data.body,access_token:token}),signal:AbortSignal.timeout(20000)});
 }else if(comment.channel.provider==="threads"){
  const create=await fetch("https://graph.threads.net/v1.0/"+encodeURIComponent(comment.channel.providerUserId??"")+"/threads",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({media_type:"TEXT",text:parsed.data.body,reply_to_id:comment.providerCommentId,access_token:token}),signal:AbortSignal.timeout(20000)});
  const container=await create.json().catch(()=>({}));if(!create.ok||!container.id)return NextResponse.json({error:"Threads reply creation failed",details:container},{status:502});
  response=await fetch("https://graph.threads.net/v1.0/"+encodeURIComponent(comment.channel.providerUserId??"")+"/threads_publish",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({creation_id:container.id,access_token:token}),signal:AbortSignal.timeout(20000)});
 }else if(comment.channel.provider==="x"){
  response=await fetch("https://api.x.com/2/tweets",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({text:parsed.data.body,reply:{in_reply_to_tweet_id:comment.providerCommentId}}),signal:AbortSignal.timeout(20000)});
 }else if(comment.channel.provider==="linkedin"){
  if(!comment.providerPostId)return NextResponse.json({error:"LinkedIn post reference is missing for this comment."},{status:409});
  response=await fetch("https://api.linkedin.com/rest/socialActions/"+encodeURIComponent(comment.providerPostId)+"/comments",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json","LinkedIn-Version":process.env.LINKEDIN_API_VERSION??"202601","X-Restli-Protocol-Version":"2.0.0"},body:JSON.stringify({actor:"urn:li:person:"+comment.channel.providerUserId,message:{text:parsed.data.body}}),signal:AbortSignal.timeout(20000)});
 }else return NextResponse.json({error:"Replies are not enabled for this provider."},{status:501});
 const result=await response.json().catch(()=>({}));if(!response.ok)return NextResponse.json({error:"Provider rejected the reply",details:result},{status:502});
 await prisma.socialComment.update({where:{id:commentId},data:{status:"RESOLVED"}});
 return NextResponse.json({ok:true,providerResult:result});
}
