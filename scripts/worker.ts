import { prisma } from "../src/lib/prisma";
import { claimDueJobs, retryDelayMs } from "../src/lib/publishing/queue";
import { decryptSecret, encryptSecret } from "../src/lib/crypto";

type XToken = { access_token:string; refresh_token?:string; expires_in?:number };
async function getXAccessToken(channel:{id:string;accessToken:string|null;refreshToken:string|null;tokenExpiresAt:Date|null}):Promise<string>{
 if(!channel.accessToken)throw new Error("X account has no stored access token.");
 if(channel.tokenExpiresAt&&channel.tokenExpiresAt.getTime()>Date.now()+5*60_000)return decryptSecret(channel.accessToken);
 if(!channel.refreshToken)throw new Error("X access token expired and no refresh token is available. Reconnect the account.");
 const clientId=process.env.X_CLIENT_ID;if(!clientId)throw new Error("X_CLIENT_ID is missing.");
 const clientSecret=process.env.X_CLIENT_SECRET;
 const form=new URLSearchParams({grant_type:"refresh_token",refresh_token:decryptSecret(channel.refreshToken),client_id:clientId});
 const headers:Record<string,string>={"content-type":"application/x-www-form-urlencoded"};
 if(clientSecret)headers.authorization="Basic "+Buffer.from(clientId+":"+clientSecret).toString("base64");
 const response=await fetch("https://api.x.com/2/oauth2/token",{method:"POST",headers,body:form,signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error("X token refresh failed with status "+response.status);
 const token=await response.json() as XToken;
 await prisma.socialChannel.update({where:{id:channel.id},data:{accessToken:encryptSecret(token.access_token),refreshToken:token.refresh_token?encryptSecret(token.refresh_token):undefined,tokenExpiresAt:token.expires_in?new Date(Date.now()+token.expires_in*1000):null}});
 return token.access_token;
}
async function publishX(channel:{id:string;accessToken:string|null;refreshToken:string|null;tokenExpiresAt:Date|null},text:string){
 if(!text.trim())throw new Error("X posts must contain text.");
 if(text.length>280)throw new Error("X text posts must be 280 characters or fewer in this initial adapter.");
 const accessToken=await getXAccessToken(channel);
 const response=await fetch("https://api.x.com/2/tweets",{method:"POST",headers:{authorization:"Bearer "+accessToken,"content-type":"application/json"},body:JSON.stringify({text}),signal:AbortSignal.timeout(25000)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error("X publish failed ("+response.status+"): "+JSON.stringify(result).slice(0,500));
 const id=result?.data?.id;if(typeof id!=="string")throw new Error("X did not return a post ID.");
 return id;
}

async function getProviderAccessToken(channel:{id:string;provider:string;accessToken:string|null;refreshToken:string|null;tokenExpiresAt:Date|null}):Promise<string>{
 if(!channel.accessToken)throw new Error("Connected account has no access token.");
 const current=decryptSecret(channel.accessToken);
 if(!channel.tokenExpiresAt||channel.tokenExpiresAt.getTime()>Date.now()+5*60_000)return current;
 if(["facebook","instagram"].includes(channel.provider))throw new Error("Meta Page token expired. Reconnect the Meta account.");
 if(channel.provider==="linkedin"&&!channel.refreshToken)throw new Error("LinkedIn token expired. Reconnect the account.");
 const clientId=process.env[channel.provider==="tiktok"?"TIKTOK_CLIENT_KEY":channel.provider==="youtube"?"GOOGLE_CLIENT_ID":channel.provider==="threads"?"THREADS_CLIENT_ID":"LINKEDIN_CLIENT_ID"];
 const clientSecret=process.env[channel.provider==="tiktok"?"TIKTOK_CLIENT_SECRET":channel.provider==="youtube"?"GOOGLE_CLIENT_SECRET":channel.provider==="threads"?"THREADS_CLIENT_SECRET":"LINKEDIN_CLIENT_SECRET"];
 let accessToken="",refreshToken=channel.refreshToken?decryptSecret(channel.refreshToken):undefined,expiresIn:number|undefined;
 if(channel.provider==="threads"){
  const url=new URL("https://graph.threads.net/refresh_access_token");url.searchParams.set("grant_type","th_refresh_token");url.searchParams.set("access_token",current);
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});const data=await response.json().catch(()=>({}));if(!response.ok||!data.access_token)throw new Error("Threads token refresh failed.");accessToken=data.access_token;expiresIn=data.expires_in;
 }else{
  if(!clientId||!clientSecret||!refreshToken)throw new Error(channel.provider+" refresh credentials are unavailable.");
  const form=new URLSearchParams({grant_type:"refresh_token",refresh_token:refreshToken,client_secret:clientSecret});
  if(channel.provider==="tiktok")form.set("client_key",clientId);else form.set("client_id",clientId);
  const endpoint=channel.provider==="tiktok"?"https://open.tiktokapis.com/v2/oauth/token/":channel.provider==="youtube"?"https://oauth2.googleapis.com/token":"https://www.linkedin.com/oauth/v2/accessToken";
  const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:form,signal:AbortSignal.timeout(20000)});
  const data=await response.json().catch(()=>({}));if(!response.ok||!data.access_token)throw new Error(channel.provider+" token refresh failed: "+JSON.stringify(data).slice(0,300));
  accessToken=data.access_token;refreshToken=data.refresh_token??refreshToken;expiresIn=data.expires_in;
 }
 await prisma.socialChannel.update({where:{id:channel.id},data:{accessToken:encryptSecret(accessToken),refreshToken:refreshToken?encryptSecret(refreshToken):undefined,tokenExpiresAt:expiresIn?new Date(Date.now()+expiresIn*1000):null}});
 return accessToken;
}
async function publishProvider(channel:{id:string;provider:string;providerUserId:string|null;accessToken:string|null;refreshToken:string|null;tokenExpiresAt:Date|null},text:string,mediaUrls:string[]=[]):Promise<string>{
 if(channel.provider==="x")return publishX(channel,text);
 const token=await getProviderAccessToken(channel);
 if(channel.provider==="facebook"){
  if(!channel.providerUserId)throw new Error("Facebook Page ID is missing.");
  const response=await fetch("https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0")+"/"+encodeURIComponent(channel.providerUserId)+"/feed",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:text,access_token:token}),signal:AbortSignal.timeout(30000)});
  const data=await response.json().catch(()=>({}));if(!response.ok||!data.id)throw new Error("Facebook publishing failed ("+response.status+"): "+JSON.stringify(data).slice(0,400));return String(data.id);
 }
 if(channel.provider==="linkedin"){
  if(!channel.providerUserId)throw new Error("LinkedIn member ID is missing.");
  const response=await fetch("https://api.linkedin.com/rest/posts",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json","LinkedIn-Version":process.env.LINKEDIN_API_VERSION??"202601","X-Restli-Protocol-Version":"2.0.0"},body:JSON.stringify({author:"urn:li:person:"+channel.providerUserId,commentary:text,visibility:"PUBLIC",distribution:{feedDistribution:"MAIN_FEED",targetEntities:[]},lifecycleState:"PUBLISHED",isReshareDisabledByAuthor:false}),signal:AbortSignal.timeout(30000)});
  const data=await response.json().catch(()=>({}));const id=response.headers.get("x-restli-id")??data.id;if(!response.ok||!id)throw new Error("LinkedIn publishing failed ("+response.status+"): "+JSON.stringify(data).slice(0,400));return String(id);
 }
 if(channel.provider==="instagram"){
  if(!channel.providerUserId)throw new Error("Instagram professional account ID is missing.");
  const media=mediaUrls.filter(url=>/^https:\/\//i.test(url));
  if(!media.length)throw new Error("Instagram requires at least one publicly accessible HTTPS image or video URL.");
  const graph="https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0");
  let containerId="";
  const isVideo=(url:string)=>/\.(mp4|mov|m4v)(?:$|\?)/i.test(url);
  if(media.length>1){
   if(media.some(isVideo))throw new Error("Instagram carousel currently accepts image-only items; publish Reels separately.");
   const children:string[]=[];
   for(const imageUrl of media.slice(0,10)){
    const child=await fetch(graph+"/"+encodeURIComponent(channel.providerUserId)+"/media",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({image_url:imageUrl,is_carousel_item:true,access_token:token}),signal:AbortSignal.timeout(30000)});
    const data=await child.json().catch(()=>({}));if(!child.ok||!data.id)throw new Error("Instagram carousel child failed ("+child.status+"): "+JSON.stringify(data).slice(0,350));children.push(String(data.id));
   }
   const create=await fetch(graph+"/"+encodeURIComponent(channel.providerUserId)+"/media",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({media_type:"CAROUSEL",children:children.join(","),caption:text,access_token:token}),signal:AbortSignal.timeout(30000)});
   const data=await create.json().catch(()=>({}));if(!create.ok||!data.id)throw new Error("Instagram carousel container failed ("+create.status+"): "+JSON.stringify(data).slice(0,350));containerId=String(data.id);
  }else if(isVideo(media[0])){
   const create=await fetch(graph+"/"+encodeURIComponent(channel.providerUserId)+"/media",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({media_type:"REELS",video_url:media[0],caption:text,share_to_feed:true,access_token:token}),signal:AbortSignal.timeout(30000)});
   const data=await create.json().catch(()=>({}));if(!create.ok||!data.id)throw new Error("Instagram Reel container failed ("+create.status+"): "+JSON.stringify(data).slice(0,350));containerId=String(data.id);
   let ready=false;
   for(let attempt=0;attempt<20;attempt++){await new Promise(resolve=>setTimeout(resolve,3000));const status=await fetch(graph+"/"+encodeURIComponent(containerId)+"?fields=status_code&access_token="+encodeURIComponent(token),{signal:AbortSignal.timeout(15000)});const statusData=await status.json().catch(()=>({}));if(statusData.status_code==="FINISHED"){ready=true;break;}if(statusData.status_code==="ERROR"||statusData.status_code==="EXPIRED")throw new Error("Instagram Reel processing failed: "+JSON.stringify(statusData));}
   if(!ready)throw new Error("Instagram Reel is still processing; retry after the media is ready.");
  }else{
   const create=await fetch(graph+"/"+encodeURIComponent(channel.providerUserId)+"/media",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({image_url:media[0],caption:text,access_token:token}),signal:AbortSignal.timeout(30000)});
   const data=await create.json().catch(()=>({}));if(!create.ok||!data.id)throw new Error("Instagram media container failed ("+create.status+"): "+JSON.stringify(data).slice(0,350));containerId=String(data.id);
  }
  const publish=await fetch(graph+"/"+encodeURIComponent(channel.providerUserId)+"/media_publish",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({creation_id:containerId,access_token:token}),signal:AbortSignal.timeout(30000)});
  const result=await publish.json().catch(()=>({}));if(!publish.ok||!result.id)throw new Error("Instagram publish failed ("+publish.status+"): "+JSON.stringify(result).slice(0,400));return String(result.id);
 }
 if(channel.provider==="threads"){
  if(!channel.providerUserId)throw new Error("Threads profile ID is missing.");
  const create=await fetch("https://graph.threads.net/v1.0/"+encodeURIComponent(channel.providerUserId)+"/threads",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({media_type:"TEXT",text,access_token:token}),signal:AbortSignal.timeout(25000)});
  const container=await create.json().catch(()=>({}));if(!create.ok||!container.id)throw new Error("Threads container failed ("+create.status+"): "+JSON.stringify(container).slice(0,400));
  const publish=await fetch("https://graph.threads.net/v1.0/"+encodeURIComponent(channel.providerUserId)+"/threads_publish",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({creation_id:container.id,access_token:token}),signal:AbortSignal.timeout(25000)});
  const result=await publish.json().catch(()=>({}));if(!publish.ok||!result.id)throw new Error("Threads publish failed ("+publish.status+"): "+JSON.stringify(result).slice(0,400));return String(result.id);
 }
 if(channel.provider==="tiktok"){
  const videoUrl=mediaUrls.find(url=>/^https:\/\//i.test(url));if(!videoUrl)throw new Error("TikTok publishing requires a publicly accessible HTTPS video URL.");
  const init=await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({post_info:{title:text.slice(0,2200),privacy_level:"PUBLIC_TO_EVERYONE",disable_duet:false,disable_comment:false,disable_stitch:false},source_info:{source:"PULL_FROM_URL",video_url:videoUrl}}),signal:AbortSignal.timeout(30000)});
  const data=await init.json().catch(()=>({}));if(!init.ok||data.error?.code&&data.error.code!=="ok"||!data.data?.publish_id)throw new Error("TikTok video init failed ("+init.status+"): "+JSON.stringify(data).slice(0,500));
  const publishId=String(data.data.publish_id);
  for(let attempt=0;attempt<20;attempt++){
   await new Promise(resolve=>setTimeout(resolve,3000));
   const status=await fetch("https://open.tiktokapis.com/v2/post/publish/status/fetch/",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({publish_id:publishId}),signal:AbortSignal.timeout(15000)});
   const statusData=await status.json().catch(()=>({}));if(!status.ok)throw new Error("TikTok publish status failed ("+status.status+").");
   if(statusData.data?.status==="PUBLISH_COMPLETE")return String(statusData.data.publicaly_available_post_id?.[0]??publishId);
   if(statusData.data?.status==="FAILED")throw new Error("TikTok rejected the video: "+JSON.stringify(statusData.data).slice(0,400));
  }
  throw new Error("TikTok upload is still processing; check the creator account before retrying.");
 }
 if(channel.provider==="youtube"){
  const videoUrl=mediaUrls.find(url=>/^https:\/\//i.test(url));if(!videoUrl)throw new Error("YouTube publishing requires a publicly accessible HTTPS video URL.");
  const download=await fetch(videoUrl,{signal:AbortSignal.timeout(60000),redirect:"error"});if(!download.ok)throw new Error("Could not download the video for YouTube upload.");
  const bytes=await download.arrayBuffer();if(bytes.byteLength===0||bytes.byteLength>128*1024*1024)throw new Error("YouTube worker upload accepts video files up to 128 MB in this release.");
  const contentType=download.headers.get("content-type")??"video/mp4";if(!contentType.startsWith("video/"))throw new Error("YouTube media URL must return a video content type.");
  const metadata={snippet:{title:(text.trim()||"New video").slice(0,100),description:text.slice(0,5000)},status:{privacyStatus:"private"}};
  const initiate=await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json; charset=UTF-8","x-upload-content-type":contentType,"x-upload-content-length":String(bytes.byteLength)},body:JSON.stringify(metadata),signal:AbortSignal.timeout(30000)});
  if(!initiate.ok)throw new Error("YouTube upload initialization failed ("+initiate.status+"): "+(await initiate.text()).slice(0,400));
  const uploadUrl=initiate.headers.get("location");if(!uploadUrl)throw new Error("YouTube did not return a resumable upload URL.");
  const uploaded=await fetch(uploadUrl,{method:"PUT",headers:{"content-type":contentType,"content-length":String(bytes.byteLength)},body:bytes,signal:AbortSignal.timeout(120000)});
  const video=await uploaded.json().catch(()=>({}));if(!uploaded.ok||!video.id)throw new Error("YouTube video upload failed ("+uploaded.status+"): "+JSON.stringify(video).slice(0,500));return String(video.id);
 }
 throw new Error("No publishing adapter is enabled for "+channel.provider+".");
}
async function processJob(jobId:string){
 const job=await prisma.publishJob.findUnique({where:{id:jobId},include:{post:{include:{targets:{include:{channel:true}}}}}});
 if(!job||job.status!=="PROCESSING")return;
 const targets=job.post.targets;
 if(!targets.length){await prisma.publishJob.update({where:{id:jobId},data:{status:"FAILED",lastError:"No social channels are attached to this post."}});await prisma.post.update({where:{id:job.postId},data:{status:"FAILED",errorMessage:"No social channels are attached to this post."}});return;}
 for(const target of targets){
  if(target.status==="PUBLISHED")continue;
  try{
   const providerPostId=await publishProvider(target.channel, target.bodyOverride??job.post.body,job.post.mediaUrls??[]);
   await prisma.postTarget.update({where:{id:target.id},data:{status:"PUBLISHED",providerPostId,publishedAt:new Date(),errorMessage:null}});
  }catch(error){
   const message=error instanceof Error?error.message:"Unknown provider error";
   await prisma.postTarget.update({where:{id:target.id},data:{status:"FAILED",errorMessage:message.slice(0,1000)}});
  }
 }
 const refreshed=await prisma.postTarget.findMany({where:{postId:job.postId}});
 const failed=refreshed.filter(t=>t.status!=="PUBLISHED");
 if(failed.length===0){
  await prisma.$transaction([
   prisma.publishJob.update({where:{id:jobId},data:{status:"COMPLETED",completedAt:new Date(),lastError:null}}),
   prisma.post.update({where:{id:job.postId},data:{status:"PUBLISHED",publishedAt:new Date(),errorMessage:null}})
  ]);
  return;
 }
 const summary=failed.map(t=>t.errorMessage??"Publishing did not complete").join("; ").slice(0,1000);
 if(job.attempts<job.maxAttempts){
  await prisma.publishJob.update({where:{id:jobId},data:{status:"PENDING",runAt:new Date(Date.now()+retryDelayMs(job.attempts)),lastError:summary,lockedAt:null}});
  await prisma.post.update({where:{id:job.postId},data:{status:"SCHEDULED",errorMessage:summary}});
 }else{
  await prisma.$transaction([
   prisma.publishJob.update({where:{id:jobId},data:{status:"FAILED",lastError:summary,lockedAt:null}}),
   prisma.post.update({where:{id:job.postId},data:{status:"FAILED",errorMessage:summary}})
  ]);
 }
}
async function main(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required.");
 console.log("FlowBot Social publishing worker started.");
 while(true){
  try{
   const jobs=await claimDueJobs(5);
   if(!jobs.length){await new Promise(resolve=>setTimeout(resolve,3000));continue;}
   await Promise.all(jobs.map(job=>processJob(job.id).catch(async error=>{
    const message=error instanceof Error?error.message:"Worker failure";
    await prisma.publishJob.updateMany({where:{id:job.id,status:"PROCESSING"},data:{status:"PENDING",runAt:new Date(Date.now()+retryDelayMs(job.attempts)),lastError:message.slice(0,1000),lockedAt:null}});
   })));
  }catch(error){console.error("Worker loop error",error);await new Promise(resolve=>setTimeout(resolve,5000));}
 }
}
main().catch(error=>{console.error(error);process.exit(1);});
