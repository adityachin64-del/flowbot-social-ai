import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes, createHash } from "node:crypto";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:"Only workspace admins can connect channels."},{status:403});
 const clientId=process.env.X_CLIENT_ID;const redirectUri=process.env.X_REDIRECT_URI;
 if(!clientId||!redirectUri)return NextResponse.json({error:"X OAuth is not configured. Add X_CLIENT_ID and X_REDIRECT_URI."},{status:503});
 const state=randomBytes(32).toString("base64url");const verifier=randomBytes(32).toString("base64url");
 const challenge=createHash("sha256").update(verifier).digest("base64url");
 const jar=await cookies();const options={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax" as const,path:"/",maxAge:600};
 jar.set("x_oauth_state",state,options);jar.set("x_oauth_verifier",verifier,options);jar.set("x_oauth_workspace",workspaceId,options);
 const url=new URL("https://x.com/i/oauth2/authorize");
 url.searchParams.set("response_type","code");url.searchParams.set("client_id",clientId);url.searchParams.set("redirect_uri",redirectUri);
 url.searchParams.set("scope","tweet.read tweet.write users.read offline.access");url.searchParams.set("state",state);url.searchParams.set("code_challenge",challenge);url.searchParams.set("code_challenge_method","S256");
 return NextResponse.redirect(url);
}
