import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const configs:Record<string,{client:string;redirect:string;authorize:string;scopes:string[]}> = {
 meta:{client:"META_CLIENT_ID",redirect:"META_REDIRECT_URI",authorize:"https://www.facebook.com/"+(process.env.META_GRAPH_VERSION??"v23.0")+"/dialog/oauth",scopes:["pages_show_list","pages_read_engagement","pages_manage_posts","instagram_basic","instagram_content_publish","instagram_manage_comments","read_insights"]},
 linkedin:{client:"LINKEDIN_CLIENT_ID",redirect:"LINKEDIN_REDIRECT_URI",authorize:"https://www.linkedin.com/oauth/v2/authorization",scopes:["openid","profile","w_member_social","r_member_social"]},
 tiktok:{client:"TIKTOK_CLIENT_KEY",redirect:"TIKTOK_REDIRECT_URI",authorize:"https://www.tiktok.com/v2/auth/authorize/",scopes:["user.info.basic","video.publish","video.upload"]},
 youtube:{client:"GOOGLE_CLIENT_ID",redirect:"GOOGLE_REDIRECT_URI",authorize:"https://accounts.google.com/o/oauth2/v2/auth",scopes:["https://www.googleapis.com/auth/youtube.upload","https://www.googleapis.com/auth/youtube.readonly","openid","profile"]},
 threads:{client:"THREADS_CLIENT_ID",redirect:"THREADS_REDIRECT_URI",authorize:"https://threads.net/oauth/authorize",scopes:["threads_basic","threads_content_publish","threads_manage_insights","threads_manage_replies"]},
};
export async function GET(request:Request,{params}:{params:Promise<{provider:string}>}){
 const {provider}=await params;const config=configs[provider];if(!config)return NextResponse.json({error:"Unsupported OAuth provider."},{status:404});
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});
 if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Only workspace admins can connect channels."},{status:403});
 const clientId=process.env[config.client],redirectUri=process.env[config.redirect];if(!clientId||!redirectUri)return NextResponse.json({error:provider+" OAuth is not configured."},{status:503});
 const state=randomBytes(32).toString("base64url");const jar=await cookies();const opts={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/",maxAge:600};
 jar.set(provider+"_oauth_state",state,opts);jar.set(provider+"_oauth_workspace",workspaceId,opts);
 const url=new URL(config.authorize);url.searchParams.set(provider==="tiktok"?"client_key":"client_id",clientId);url.searchParams.set("redirect_uri",redirectUri);url.searchParams.set("response_type","code");url.searchParams.set("state",state);url.searchParams.set("scope",config.scopes.join(provider==="tiktok"?",":" "));
 if(provider==="meta")url.searchParams.set("auth_type","rerequest");
 if(provider==="youtube"){url.searchParams.set("access_type","offline");url.searchParams.set("include_granted_scopes","true");url.searchParams.set("prompt","consent");}
 if(provider==="linkedin")url.searchParams.set("prompt","consent");
 return NextResponse.redirect(url);
}
