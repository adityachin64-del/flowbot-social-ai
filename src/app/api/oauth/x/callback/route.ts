import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthUser } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.redirect(new URL("/?oauth=login_required",request.url));
 const url=new URL(request.url);const code=url.searchParams.get("code");const state=url.searchParams.get("state");
 const jar=await cookies();const savedState=jar.get("x_oauth_state")?.value;const verifier=jar.get("x_oauth_verifier")?.value;const workspaceId=jar.get("x_oauth_workspace")?.value;
 const clear=()=>{jar.delete("x_oauth_state");jar.delete("x_oauth_verifier");jar.delete("x_oauth_workspace");};
 if(!code||!state||!savedState||state!==savedState||!verifier||!workspaceId){clear();return NextResponse.redirect(new URL("/?oauth=invalid_state",request.url));}
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role)){clear();return NextResponse.redirect(new URL("/?oauth=forbidden",request.url));}
 const clientId=process.env.X_CLIENT_ID;const clientSecret=process.env.X_CLIENT_SECRET;const redirectUri=process.env.X_REDIRECT_URI;
 if(!clientId||!redirectUri){clear();return NextResponse.redirect(new URL("/?oauth=not_configured",request.url));}
 try{
  const form=new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:redirectUri,code_verifier:verifier,client_id:clientId});
  const headers:Record<string,string>={"content-type":"application/x-www-form-urlencoded"};
  if(clientSecret)headers.authorization="Basic "+Buffer.from(clientId+":"+clientSecret).toString("base64");
  const tokenResponse=await fetch("https://api.x.com/2/oauth2/token",{method:"POST",headers,body:form,signal:AbortSignal.timeout(20000)});
  if(!tokenResponse.ok)throw new Error("X token exchange failed");
  const token=await tokenResponse.json() as {access_token:string;refresh_token?:string;expires_in?:number;scope?:string};
  const profileResponse=await fetch("https://api.x.com/2/users/me?user.fields=profile_image_url",{headers:{authorization:"Bearer "+token.access_token},signal:AbortSignal.timeout(15000)});
  if(!profileResponse.ok)throw new Error("X profile lookup failed");
  const profile=await profileResponse.json() as {data:{id:string;name:string;username:string;profile_image_url?:string}};
  await prisma.socialChannel.upsert({
   where:{id:""},create:{workspaceId,provider:"x",providerUserId:profile.data.id,name:profile.data.name,username:profile.data.username,avatarUrl:profile.data.profile_image_url,accessToken:encryptSecret(token.access_token),refreshToken:token.refresh_token?encryptSecret(token.refresh_token):null,tokenExpiresAt:token.expires_in?new Date(Date.now()+token.expires_in*1000):null,scopes:token.scope?.split(" ")??[]},
   update:{}
  }).catch(async()=>{
   const existing=await prisma.socialChannel.findFirst({where:{workspaceId,provider:"x",providerUserId:profile.data.id}});
   if(existing)return prisma.socialChannel.update({where:{id:existing.id},data:{name:profile.data.name,username:profile.data.username,avatarUrl:profile.data.profile_image_url,accessToken:encryptSecret(token.access_token),refreshToken:token.refresh_token?encryptSecret(token.refresh_token):existing.refreshToken,tokenExpiresAt:token.expires_in?new Date(Date.now()+token.expires_in*1000):null,scopes:token.scope?.split(" ")??[]}});
   return prisma.socialChannel.create({data:{workspaceId,provider:"x",providerUserId:profile.data.id,name:profile.data.name,username:profile.data.username,avatarUrl:profile.data.profile_image_url,accessToken:encryptSecret(token.access_token),refreshToken:token.refresh_token?encryptSecret(token.refresh_token):null,tokenExpiresAt:token.expires_in?new Date(Date.now()+token.expires_in*1000):null,scopes:token.scope?.split(" ")??[]}});
  });
  clear();return NextResponse.redirect(new URL("/?oauth=x_connected",request.url));
 }catch{clear();return NextResponse.redirect(new URL("/?oauth=x_failed",request.url));}
}
