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
 if(channel.provider==="meta"||channel.provider==="facebook"||channel.provider==="instagram")throw new Error("Meta Page token expired. Reconnect the Meta account.");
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
 if(channel.provider==="x")return publishX(channel,text);
 if(channel.provider==="facebook"){
  if(!channel.providerUserId)throw new Error("Facebook Page ID is missing.");
  const response=await fetch("https://graph.facebook.com/v23.0/"+encodeURIComponent(channel.providerUserId)+"/feed",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:text,access_token:token}),signal:AbortSignal.timeout(25000)});
  const data=await response.json().catch(()=>({}));if(!response.ok||!data.id)throw new Error("Facebook publishing failed ("+response.status+"): "+JSON.stringify(data).slice(0,400));return String(data.id);
 }
 if(channel.provider==="linkedin"){
  if(!channel.providerUserId)throw new Error("LinkedIn member ID is missing.");
  const response=await fetch("https://api.linkedin.com/rest/posts",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json","LinkedIn-Version":process.env.LINKEDIN_API_VERSION??"202601","X-Restli-Protocol-Version":"2.0.0"},body:JSON.stringify({author:"urn:li:person:"+channel.providerUserId,commentary:text,visibility:"PUBLIC",distribution:{feedDistribution:"MAIN_FEED",targetEntities:[]},lifecycleState:"PUBLISHED",isReshareDisabledByAuthor:false}),signal:AbortSignal.timeout(25000)});
  const data=await response.json().catch(()=>({}));const id=response.headers.get("x-restli-id")??data.id;if(!response.ok||!id)throw new Error("LinkedIn publishing failed ("+response.status+"): "+JSON.stringify(data).slice(0,400));return String(id);
 }
 if(channel.provider==="instagram")throw new Error("Instagram publishing requires an image/video asset URL. Add media support before scheduling this post.");
 if(channel.provider==="tiktok"||channel.provider==="youtube"||channel.provider==="threads")throw new Error(channel.provider+" requires its provider-specific media or publishing flow; text-only publishing is not supported by this worker yet.");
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
   if(target.channel.provider!=="x")throw new Error("Publishing adapter is not enabled for "+target.channel.provider+".");
   const providerPostId=await publishX(target.channel, target.bodyOverride??job.post.body);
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
