import { prisma } from "../src/lib/prisma";
import { decryptSecret } from "../src/lib/crypto";

const graph="https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0");
async function graphGet(path:string,token:string){
 const response=await fetch(graph+path+(path.includes("?")?"&":"?")+"access_token="+encodeURIComponent(token),{signal:AbortSignal.timeout(20000)});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error("Meta Graph API "+response.status+": "+JSON.stringify(data).slice(0,350));return data;
}
async function syncFacebook(channel:any,token:string){
 const data=await graphGet("/"+encodeURIComponent(channel.providerUserId)+"/published_posts?limit=15&fields=id,message,permalink_url,created_time,comments.limit(50){id,message,from,created_time,permalink_url}",token);
 for(const post of data.data??[])for(const comment of post.comments?.data??[]){
  if(!comment.id||!comment.message)continue;
  await prisma.socialComment.upsert({where:{channelId_providerCommentId:{channelId:channel.id,providerCommentId:String(comment.id)}},create:{workspaceId:channel.workspaceId,channelId:channel.id,providerCommentId:String(comment.id),providerPostId:String(post.id),authorName:comment.from?.name??"Facebook user",body:comment.message,permalink:comment.permalink_url,publishedAt:new Date(comment.created_time??Date.now())},update:{body:comment.message,permalink:comment.permalink_url}});
 }
 try{
  const insights=await graphGet("/"+encodeURIComponent(channel.providerUserId)+"/insights?metric=page_impressions,page_post_engagements,page_follows&period=day",token);
  const values=new Map<string,number>();for(const metric of insights.data??[]){const value=metric.values?.at(-1)?.value;if(typeof value==="number")values.set(metric.name,value);}
  if(values.size)await prisma.socialMetric.create({data:{workspaceId:channel.workspaceId,channelId:channel.id,capturedAt:new Date(),impressions:values.get("page_impressions"),likes:values.get("page_post_engagements"),followers:values.get("page_follows"),raw:insights}});
 }catch(error){console.warn("Facebook insights unavailable for",channel.id,error instanceof Error?error.message:error);}
}
async function syncInstagram(channel:any,token:string){
 const data=await graphGet("/"+encodeURIComponent(channel.providerUserId)+"/media?limit=20&fields=id,caption,permalink,timestamp,comments.limit(50){id,text,username,timestamp,permalink}",token);
 for(const post of data.data??[])for(const comment of post.comments?.data??[]){
  if(!comment.id||!comment.text)continue;
  await prisma.socialComment.upsert({where:{channelId_providerCommentId:{channelId:channel.id,providerCommentId:String(comment.id)}},create:{workspaceId:channel.workspaceId,channelId:channel.id,providerCommentId:String(comment.id),providerPostId:String(post.id),authorName:comment.username??"Instagram user",authorHandle:comment.username,body:comment.text,permalink:comment.permalink,publishedAt:new Date(comment.timestamp??Date.now())},update:{body:comment.text,permalink:comment.permalink}});
 }
 try{
  const insights=await graphGet("/"+encodeURIComponent(channel.providerUserId)+"/insights?metric=reach,views,total_interactions&period=day",token);
  const values=new Map<string,number>();for(const metric of insights.data??[]){const value=metric.values?.at(-1)?.value;if(typeof value==="number")values.set(metric.name,value);}
  if(values.size)await prisma.socialMetric.create({data:{workspaceId:channel.workspaceId,channelId:channel.id,capturedAt:new Date(),reach:values.get("reach"),impressions:values.get("views"),likes:values.get("total_interactions"),raw:insights}});
 }catch(error){console.warn("Instagram insights unavailable for",channel.id,error instanceof Error?error.message:error);}
}
async function syncThreads(channel:any,token:string){
 const response=await fetch("https://graph.threads.net/v1.0/"+encodeURIComponent(channel.providerUserId)+"/threads?fields=id,text,permalink,timestamp,username&limit=20&access_token="+encodeURIComponent(token),{signal:AbortSignal.timeout(20000)});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error("Threads API "+response.status+": "+JSON.stringify(data).slice(0,350));
 for(const post of data.data??[]){
  const repliesResponse=await fetch("https://graph.threads.net/v1.0/"+encodeURIComponent(post.id)+"/replies?fields=id,text,username,timestamp&access_token="+encodeURIComponent(token),{signal:AbortSignal.timeout(15000)});
  if(!repliesResponse.ok)continue;const replies=await repliesResponse.json().catch(()=>({}));
  for(const comment of replies.data??[]){if(!comment.id||!comment.text)continue;await prisma.socialComment.upsert({where:{channelId_providerCommentId:{channelId:channel.id,providerCommentId:String(comment.id)}},create:{workspaceId:channel.workspaceId,channelId:channel.id,providerCommentId:String(comment.id),providerPostId:String(post.id),authorName:comment.username??"Threads user",authorHandle:comment.username,body:comment.text,publishedAt:new Date(comment.timestamp??Date.now())},update:{body:comment.text}});}
 }
}
async function sync(){
 const channels=await prisma.socialChannel.findMany({where:{enabled:true,provider:{in:["facebook","instagram","threads"]},accessToken:{not:null}}});
 for(const channel of channels){
  try{const token=decryptSecret(channel.accessToken!);if(channel.provider==="facebook")await syncFacebook(channel,token);else if(channel.provider==="instagram")await syncInstagram(channel,token);else await syncThreads(channel,token);}
  catch(error){console.error("Provider sync failed",channel.provider,channel.id,error instanceof Error?error.message:error);}
 }
}
async function main(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required.");
 console.log("FlowBot Social provider sync worker started.");
 while(true){await sync().catch(error=>console.error("Provider sync cycle failed",error));await new Promise(resolve=>setTimeout(resolve,15*60_000));}
}
main().catch(error=>{console.error(error);process.exit(1);});
