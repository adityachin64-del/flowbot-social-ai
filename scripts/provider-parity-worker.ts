import { prisma } from "../src/lib/prisma";
import { decryptSecret } from "../src/lib/crypto";

const linkedinVersion=process.env.LINKEDIN_API_VERSION??"202601";
async function requestJson(url:string,token:string,provider:string,init:RequestInit={}){
 const response=await fetch(url,{...init,headers:{authorization:"Bearer "+token,"content-type":"application/json","LinkedIn-Version":linkedinVersion,"X-Restli-Protocol-Version":"2.0.0",...(init.headers??{})},signal:AbortSignal.timeout(20000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(provider+" API "+response.status+": "+JSON.stringify(data).slice(0,350));
 return data;
}
async function saveMetric(channel:any,values:Record<string,unknown>,raw:unknown){
 const metric=(key:string)=>typeof values[key]==="number"&&Number.isFinite(values[key] as number)?Math.max(0,Math.floor(values[key] as number)):undefined;
 if(!Object.values(values).some(v=>typeof v==="number"&&Number.isFinite(v)))return;
 await prisma.socialMetric.create({data:{workspaceId:channel.workspaceId,channelId:channel.id,capturedAt:new Date(),followers:metric("followers"),impressions:metric("impressions"),reach:metric("reach"),likes:metric("likes"),comments:metric("comments"),shares:metric("shares"),clicks:metric("clicks"),raw:raw as any}});
}
async function upsertComment(channel:any,input:{id:string;postId?:string;author?:string;handle?:string;body:string;url?:string;createdAt?:string}){
 if(!input.id||!input.body)return;
 await prisma.socialComment.upsert({where:{channelId_providerCommentId:{channelId:channel.id,providerCommentId:input.id}},create:{workspaceId:channel.workspaceId,channelId:channel.id,providerCommentId:input.id,providerPostId:input.postId,authorName:input.author??"Social user",authorHandle:input.handle,body:input.body,permalink:input.url,publishedAt:input.createdAt?new Date(input.createdAt):new Date()},update:{body:input.body,permalink:input.url}});
}
async function syncX(channel:any,token:string){
 const profile=await requestJson("https://api.x.com/2/users/"+encodeURIComponent(channel.providerUserId)+"?user.fields=public_metrics",token,"X");
 const pm=profile.data?.public_metrics??{};
 const recent=await requestJson("https://api.x.com/2/users/"+encodeURIComponent(channel.providerUserId)+"/tweets?max_results=20&tweet.fields=public_metrics",token,"X").catch(()=>({data:[]}));
 const aggregate=(key:string)=> (recent.data??[]).reduce((sum:number,item:any)=>sum+(Number(item.public_metrics?.[key])||0),0);
 await saveMetric(channel,{followers:pm.followers_count,impressions:aggregate("impression_count"),likes:aggregate("like_count"),comments:aggregate("reply_count"),shares:aggregate("retweet_count")}, {profile,recent});
 const mentions=await requestJson("https://api.x.com/2/users/"+encodeURIComponent(channel.providerUserId)+"/mentions?max_results=50&tweet.fields=author_id,created_at,conversation_id,public_metrics",token,"X");
 for(const item of mentions.data??[]){
  const author=await requestJson("https://api.x.com/2/users/"+encodeURIComponent(item.author_id),token,"X").catch(()=>({}));
  await upsertComment(channel,{id:String(item.id),postId:item.conversation_id,author:author.data?.name??"X user",handle:author.data?.username,body:item.text,createdAt:item.created_at,url:"https://x.com/i/web/status/"+item.id});
 }
}
async function syncLinkedIn(channel:any,token:string){
 const author="urn:li:person:"+channel.providerUserId;
 const posts=await requestJson("https://api.linkedin.com/rest/posts?q=author&author="+encodeURIComponent(author)+"&count=20",token,"LinkedIn");
 for(const post of posts.elements??[]){
  const urn=String(post.id??post.urn??"");if(!urn)continue;
  const actions=await requestJson("https://api.linkedin.com/rest/socialActions/"+encodeURIComponent(urn)+"/comments?count=50",token,"LinkedIn").catch(()=>({elements:[]}));
  for(const item of actions.elements??[]){
   const actor=String(item.actor??"").split(":").pop()??"LinkedIn member";
   await upsertComment(channel,{id:String(item.id),postId:urn,author:actor,body:item.message?.text??"",createdAt:item.created?.time?new Date(item.created.time).toISOString():undefined});
  }
 }
 const analytics=await requestJson("https://api.linkedin.com/rest/memberCreatorPostAnalytics?q=me&aggregation=TOTAL&queryType=AUTHOR",token,"LinkedIn").catch(error=>{console.warn("LinkedIn analytics scope/endpoint unavailable",channel.id,error instanceof Error?error.message:error);return null;});
 if(analytics)await saveMetric(channel,{impressions:analytics.totalImpressions,likes:analytics.totalLikes,comments:analytics.totalComments,shares:analytics.totalShares},analytics);
}
async function syncTikTok(channel:any,token:string){
 const data=await requestJson("https://open.tiktokapis.com/v2/user/info/?fields=follower_count,following_count,likes_count,video_count",token,"TikTok");
 const user=data.data?.user??{};
 // video_count is a count of published videos, not views/impressions. Do not
 // put it into the impressions column; video-level analytics need video.list
 // permission and a separate /video/list sync.
 await saveMetric(channel,{followers:user.follower_count,likes:user.likes_count},data);
}
async function syncYouTube(channel:any,token:string){
 const data=await requestJson("https://youtube.googleapis.com/youtube/v3/channels?part=statistics&id="+encodeURIComponent(channel.providerUserId),token,"YouTube");
 const stats=data.items?.[0]?.statistics??{};await saveMetric(channel,{followers:Number(stats.subscriberCount),impressions:Number(stats.viewCount),comments:Number(stats.commentCount)},data);
}
async function syncThreads(channel:any,token:string){
 const url=new URL("https://graph.threads.net/v1.0/"+encodeURIComponent(channel.providerUserId)+"/threads_insights");
 url.searchParams.set("metric","views,likes,replies,reposts,quotes");url.searchParams.set("period","day");url.searchParams.set("access_token",token);
 const data=await requestJson(url.toString(),token,"Threads");
 const values:Record<string,unknown>={};for(const item of data.data??[]){const value=item.values?.at(-1)?.value;if(typeof value==="number")values[item.name==="views"?"impressions":item.name==="replies"?"comments":item.name==="reposts"?"shares":item.name]=value;}
 await saveMetric(channel,values,data);
}
async function cycle(){
 const channels=await prisma.socialChannel.findMany({where:{enabled:true,provider:{in:["x","linkedin","tiktok","youtube","threads"]},accessToken:{not:null}}});
 for(const channel of channels){try{const token=decryptSecret(channel.accessToken!);switch(channel.provider){case"x":await syncX(channel,token);break;case"linkedin":await syncLinkedIn(channel,token);break;case"tiktok":await syncTikTok(channel,token);break;case"youtube":await syncYouTube(channel,token);break;case"threads":await syncThreads(channel,token);break;}}catch(error){console.error("Provider parity sync failed",channel.provider,channel.id,error instanceof Error?error.message:error);}}
}
async function main(){if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required.");console.log("FlowBot Social extended provider sync worker started.");while(true){await cycle().catch(console.error);await new Promise(resolve=>setTimeout(resolve,15*60_000));}}
main().catch(error=>{console.error(error);process.exit(1);});
