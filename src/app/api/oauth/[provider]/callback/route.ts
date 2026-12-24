import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthUser } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

async function storeChannel(input:{workspaceId:string;provider:string;id:string;name:string;username?:string;avatarUrl?:string;accessToken:string;refreshToken?:string;expiresIn?:number;scopes:string[]}){
 await prisma.socialChannel.upsert({
  where:{workspaceId_provider_providerUserId:{workspaceId:input.workspaceId,provider:input.provider,providerUserId:input.id}},
  create:{workspaceId:input.workspaceId,provider:input.provider,providerUserId:input.id,name:input.name,username:input.username,avatarUrl:input.avatarUrl,accessToken:encryptSecret(input.accessToken),refreshToken:input.refreshToken?encryptSecret(input.refreshToken):null,tokenExpiresAt:input.expiresIn?new Date(Date.now()+input.expiresIn*1000):null,scopes:input.scopes},
  update:{name:input.name,username:input.username,avatarUrl:input.avatarUrl,accessToken:encryptSecret(input.accessToken),refreshToken:input.refreshToken?encryptSecret(input.refreshToken):undefined,tokenExpiresAt:input.expiresIn?new Date(Date.now()+input.expiresIn*1000):null,scopes:input.scopes,enabled:true}
 });
}
export async function GET(request:Request,{params}:{params:Promise<{provider:string}>}){
 const {provider}=await params;
 const supported=["meta","linkedin","tiktok","youtube","threads"];
 if(!supported.includes(provider))return NextResponse.json({error:"Unsupported provider"},{status:404});
 const user=await getAuthUser();if(!user)return NextResponse.redirect(new URL("/?oauth=login_required",request.url));
 const url=new URL(request.url);const code=url.searchParams.get("code");const state=url.searchParams.get("state");const jar=await cookies();
 const stateCookie=jar.get(provider+"_oauth_state")?.value;const workspaceId=jar.get(provider+"_oauth_workspace")?.value;
 const clear=()=>{jar.delete(provider+"_oauth_state");jar.delete(provider+"_oauth_workspace");};
 if(url.searchParams.get("error")){clear();return NextResponse.redirect(new URL("/?oauth="+provider+"_denied",request.url));}
 if(!code||!state||!stateCookie||state!==stateCookie||!workspaceId){clear();return NextResponse.redirect(new URL("/?oauth=invalid_state",request.url));}
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role)){clear();return NextResponse.redirect(new URL("/?oauth=forbidden",request.url));}
 const clientIdKey=provider==="meta"?"META_CLIENT_ID":provider==="linkedin"?"LINKEDIN_CLIENT_ID":provider==="tiktok"?"TIKTOK_CLIENT_KEY":provider==="youtube"?"GOOGLE_CLIENT_ID":"THREADS_CLIENT_ID";
 const clientSecretKey=provider==="meta"?"META_CLIENT_SECRET":provider==="linkedin"?"LINKEDIN_CLIENT_SECRET":provider==="tiktok"?"TIKTOK_CLIENT_SECRET":provider==="youtube"?"GOOGLE_CLIENT_SECRET":"THREADS_CLIENT_SECRET";
 const redirectKey=provider==="meta"?"META_REDIRECT_URI":provider==="linkedin"?"LINKEDIN_REDIRECT_URI":provider==="tiktok"?"TIKTOK_REDIRECT_URI":provider==="youtube"?"GOOGLE_REDIRECT_URI":"THREADS_REDIRECT_URI";
 const clientId=process.env[clientIdKey],clientSecret=process.env[clientSecretKey],redirectUri=process.env[redirectKey];
 if(!clientId||!clientSecret||!redirectUri){clear();return NextResponse.redirect(new URL("/?oauth=not_configured",request.url));}
 try{
  const form=new URLSearchParams({client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,code});
  let tokenUrl="",method:"GET"|"POST"="POST";
  if(provider==="meta"){tokenUrl="https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0")+"/oauth/access_token";method="GET";form.set("grant_type","authorization_code");}
  if(provider==="linkedin"){tokenUrl="https://www.linkedin.com/oauth/v2/accessToken";form.set("grant_type","authorization_code");}
  if(provider==="tiktok"){tokenUrl="https://open.tiktokapis.com/v2/oauth/token/";form.delete("client_id");form.set("client_key",clientId);form.set("grant_type","authorization_code");}
  if(provider==="youtube"){tokenUrl="https://oauth2.googleapis.com/token";form.set("grant_type","authorization_code");}
  if(provider==="threads"){tokenUrl="https://graph.threads.net/oauth/access_token";form.set("grant_type","authorization_code");}
  const tokenResponse=await fetch(method==="GET"?tokenUrl+"?"+form.toString():tokenUrl,{method,headers:method==="GET"?{}:{"content-type":"application/x-www-form-urlencoded"},...(method==="GET"?{}:{body:form}),signal:AbortSignal.timeout(25000)});
  const token=await tokenResponse.json().catch(()=>({})) as {access_token?:string;refresh_token?:string;expires_in?:number;scope?:string;open_id?:string;error?:unknown};
  if(!tokenResponse.ok||!token.access_token)throw new Error("Token exchange failed ("+tokenResponse.status+"): "+JSON.stringify(token).slice(0,400));
  const accessToken=token.access_token;const expiresIn=token.expires_in;
  if(provider==="meta"){
   const graph="https://graph.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0");
   const exchangeUrl=new URL(graph+"/oauth/access_token");exchangeUrl.searchParams.set("grant_type","fb_exchange_token");exchangeUrl.searchParams.set("client_id",clientId);exchangeUrl.searchParams.set("client_secret",clientSecret);exchangeUrl.searchParams.set("fb_exchange_token",accessToken);
   const longResponse=await fetch(exchangeUrl,{signal:AbortSignal.timeout(20000)});const longToken=await longResponse.json().catch(()=>({})) as {access_token?:string;expires_in?:number};if(!longResponse.ok||!longToken.access_token)throw new Error("Could not exchange Meta token for a long-lived token.");
   const userAccessToken=longToken.access_token;const pageTokenExpiry=longToken.expires_in;
   const pagesResponse=await fetch(graph+"/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token="+encodeURIComponent(userAccessToken),{signal:AbortSignal.timeout(20000)});
   const pages=await pagesResponse.json().catch(()=>({})) as {data?:Array<{id:string;name:string;access_token:string;instagram_business_account?:{id:string;username?:string}}>};
   if(!pagesResponse.ok||!pages.data?.length)throw new Error("No Facebook Pages were returned. Grant Page access and retry.");
   for(const page of pages.data){
    await storeChannel({workspaceId,provider:"facebook",id:page.id,name:page.name,accessToken:page.access_token,expiresIn:pageTokenExpiry,scopes:(token.scope??"").split(",").filter(Boolean)});
    const ig=page.instagram_business_account;
    if(ig)await storeChannel({workspaceId,provider:"instagram",id:ig.id,name:ig.username??"Instagram account",username:ig.username,accessToken:page.access_token,expiresIn,scopes:(token.scope??"").split(",").filter(Boolean)});
   }
  }else if(provider==="linkedin"){
   const response=await fetch("https://api.linkedin.com/v2/userinfo",{headers:{authorization:"Bearer "+accessToken},signal:AbortSignal.timeout(15000)});
   const profile=await response.json().catch(()=>({})) as {sub?:string;name?:string;picture?:string};
   if(!response.ok||!profile.sub)throw new Error("LinkedIn profile lookup failed.");
   await storeChannel({workspaceId,provider:"linkedin",id:profile.sub,name:profile.name??"LinkedIn member",username:profile.name,avatarUrl:profile.picture,accessToken,refreshToken:token.refresh_token,expiresIn,scopes:(token.scope??"").split(" ").filter(Boolean)});
  }else if(provider==="tiktok"){
   const response=await fetch("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url",{headers:{authorization:"Bearer "+accessToken},signal:AbortSignal.timeout(15000)});
   const profile=await response.json().catch(()=>({})) as {data?:{user?:{open_id:string;display_name:string;avatar_url?:string}}};
   if(!response.ok||!profile.data?.user?.open_id)throw new Error("TikTok profile lookup failed.");
   const account=profile.data.user;await storeChannel({workspaceId,provider:"tiktok",id:account.open_id,name:account.display_name,username:account.display_name,avatarUrl:account.avatar_url,accessToken,refreshToken:token.refresh_token,expiresIn,scopes:(token.scope??"").split(",").filter(Boolean)});
  }else if(provider==="youtube"){
   const response=await fetch("https://youtube.googleapis.com/youtube/v3/channels?part=snippet&mine=true",{headers:{authorization:"Bearer "+accessToken},signal:AbortSignal.timeout(15000)});
   const profile=await response.json().catch(()=>({})) as {items?:Array<{id:string;snippet:{title:string;thumbnails?:{default?:{url:string}}}}>} ;
   if(!response.ok||!profile.items?.length)throw new Error("No YouTube channel was found for this Google account.");
   for(const account of profile.items)await storeChannel({workspaceId,provider:"youtube",id:account.id,name:account.snippet.title,username:account.snippet.title,avatarUrl:account.snippet.thumbnails?.default?.url,accessToken,refreshToken:token.refresh_token,expiresIn,scopes:(token.scope??"").split(" ").filter(Boolean)});
  }else{
   const longUrl=new URL("https://graph.threads.net/access_token");longUrl.searchParams.set("grant_type","th_exchange_token");longUrl.searchParams.set("client_secret",clientSecret);longUrl.searchParams.set("access_token",accessToken);const longResponse=await fetch(longUrl,{signal:AbortSignal.timeout(20000)});const longToken=await longResponse.json().catch(()=>({})) as {access_token?:string;expires_in?:number};if(longResponse.ok&&longToken.access_token){token.access_token=longToken.access_token;token.expires_in=longToken.expires_in;}
   const response=await fetch("https://graph.threads.net/v1.0/me?fields=id,username&access_token="+encodeURIComponent(token.access_token),{signal:AbortSignal.timeout(15000)});
   const profile=await response.json().catch(()=>({})) as {id?:string;username?:string};
   if(!response.ok||!profile.id)throw new Error("Threads profile lookup failed.");
   await storeChannel({workspaceId,provider:"threads",id:profile.id,name:profile.username??"Threads account",username:profile.username,accessToken:token.access_token,expiresIn:token.expires_in,scopes:(token.scope??"").split(",").filter(Boolean)});
  }
  clear();return NextResponse.redirect(new URL("/?oauth="+provider+"_connected",request.url));
 }catch(error){console.error(provider+" OAuth callback failed",error);clear();return NextResponse.redirect(new URL("/?oauth="+provider+"_failed",request.url));}
}
