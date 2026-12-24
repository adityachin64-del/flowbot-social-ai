import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthUser } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

async function storeChannel(input:{workspaceId:string;provider:string;id:string;name:string;username?:string;accessToken:string;expiresIn?:number;scopes:string[]}){
 await prisma.socialChannel.upsert({
  where:{workspaceId_provider_providerUserId:{workspaceId:input.workspaceId,provider:input.provider,providerUserId:input.id}},
  create:{workspaceId:input.workspaceId,provider:input.provider,providerUserId:input.id,name:input.name,username:input.username,accessToken:encryptSecret(input.accessToken),tokenExpiresAt:input.expiresIn?new Date(Date.now()+input.expiresIn*1000):null,scopes:input.scopes},
  update:{name:input.name,username:input.username,accessToken:encryptSecret(input.accessToken),tokenExpiresAt:input.expiresIn?new Date(Date.now()+input.expiresIn*1000):null,scopes:input.scopes,enabled:true}
 });
}
export async function GET(request:Request,{params}:{params:Promise<{provider:string}>}){
 const {provider}=await params;if(!["meta","linkedin","tiktok","youtube","threads"].includes(provider))return NextResponse.json({error:"Unsupported provider"},{status:404});
 const user=await getAuthUser();if(!user)return NextResponse.redirect(new URL("/?oauth=login_required",request.url));
 const url=new URL(request.url);const code=url.searchParams.get("code");const state=url.searchParams.get("state");const jar=await cookies();
 const stateCookie=jar.get(provider+"_oauth_state")?.value;const workspaceId=jar.get(provider+"_oauth_workspace")?.value;
 const clear=()=>{jar.delete(provider+"_oauth_state");jar.delete(provider+"_oauth_workspace");};
 if(!code||!state||!stateCookie||state!==stateCookie||!workspaceId){clear();return NextResponse.redirect(new URL("/?oauth=invalid_state",request.url));}
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member||!["OWNER","ADMIN"].includes(member.role)){clear();return NextResponse.redirect(new URL("/?oauth=forbidden",request.url));}
 const meta=provider==="meta";const key=provider==="tiktok"?"TIKTOK_CLIENT_KEY":provider==="youtube"?"GOOGLE_CLIENT_ID":provider==="threads"?"THREADS_CLIENT_ID":meta?"META_CLIENT_ID":"LINKEDIN_CLIENT_ID";const secretKey=provider==="tiktok"?"TIKTOK_CLIENT_SECRET":provider==="youtube"?"GOOGLE_CLIENT_SECRET":provider==="threads"?"THREADS_CLIENT_SECRET":meta?"META_CLIENT_SECRET":"LINKEDIN_CLIENT_SECRET";const redirectKey=provider==="tiktok"?"TIKTOK_REDIRECT_URI":provider==="youtube"?"GOOGLE_REDIRECT_URI":provider==="threads"?"THREADS_REDIRECT_URI":meta?"META_REDIRECT_URI":"LINKEDIN_REDIRECT_URI";const clientId=process.env[key];const clientSecret=process.env[secretKey];const redirectUri=process.env[redirectKey];
 if(!clientId||!clientSecret||!redirectUri){clear();return NextResponse.redirect(new URL("/?oauth=not_configured",request.url));}
 try{
  const form=new URLSearchParams({client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,code});
  if(meta)form.set("grant_type","authorization_code");
  const tokenUrl=meta?"https://graph.facebook.com/v23.0/oauth/access_token":"https://www.linkedin.com/oauth/v2/accessToken";
  const tokenResponse=await fetch(meta?tokenUrl+"?"+form.toString():tokenUrl,{method:meta?"GET":"POST",headers:meta?{}:{"content-type":"application/x-www-form-urlencoded"},...(meta?{}:{body:form}),signal:AbortSignal.timeout(20000)});
  if(!tokenResponse.ok)throw new Error("Token exchange failed: "+tokenResponse.status);
  const token=await tokenResponse.json() as {access_token:string;expires_in?:number;scope?:string};
  if(meta){
   const graph="https://graph.facebook.com/v23.0";
   const pagesResponse=await fetch(graph+"/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token="+encodeURIComponent(token.access_token),{signal:AbortSignal.timeout(20000)});
   if(!pagesResponse.ok)throw new Error("Could not list Facebook Pages.");
   const pages=await pagesResponse.json() as {data:Array<{id:string;name:string;access_token:string;instagram_business_account?:{id:string;username?:string}}>} ;
   if(!pages.data?.length)throw new Error("No Facebook Pages were granted. Give the app access to at least one Page.");
   for(const page of pages.data){
    await storeChannel({workspaceId,provider:"facebook",id:page.id,name:page.name,accessToken:page.access_token,expiresIn:token.expires_in,scopes:(token.scope??"").split(",").filter(Boolean)});
    const ig=page.instagram_business_account;
    if(ig)await storeChannel({workspaceId,provider:"instagram",id:ig.id,name:ig.username??"Instagram account",username:ig.username,accessToken:page.access_token,expiresIn:token.expires_in,scopes:(token.scope??"").split(",").filter(Boolean)});
   }
  }else{
   const profileResponse=await fetch("https://api.linkedin.com/v2/userinfo",{headers:{authorization:"Bearer "+token.access_token},signal:AbortSignal.timeout(15000)});
   if(!profileResponse.ok)throw new Error("LinkedIn profile lookup failed.");
   const profile=await profileResponse.json() as {sub:string;name?:string;given_name?:string;picture?:string};
   await prisma.socialChannel.upsert({where:{workspaceId_provider_providerUserId:{workspaceId,provider:"linkedin",providerUserId:profile.sub}},create:{workspaceId,provider:"linkedin",providerUserId:profile.sub,name:profile.name??"LinkedIn member",username:profile.name,avatarUrl:profile.picture,accessToken:encryptSecret(token.access_token),tokenExpiresAt:token.expires_in?new Date(Date.now()+token.expires_in*1000):null,scopes:(token.scope??"").split(" ")},update:{name:profile.name??"LinkedIn member",username:profile.name,avatarUrl:profile.picture,accessToken:encryptSecret(token.access_token),tokenExpiresAt:token.expires_in?new Date(Date.now()+token.expires_in*1000):null,scopes:(token.scope??"").split(" "),enabled:true}});
  }
  clear();return NextResponse.redirect(new URL("/?oauth="+provider+"_connected",request.url));
 }catch(error){console.error(provider+" OAuth callback failed",error);clear();return NextResponse.redirect(new URL("/?oauth="+provider+"_failed",request.url));}
}
