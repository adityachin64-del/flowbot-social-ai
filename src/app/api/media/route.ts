import { NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";
export async function GET(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const workspaceId=new URL(request.url).searchParams.get("workspaceId");if(!workspaceId)return NextResponse.json({error:"workspaceId required"},{status:400});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}});if(!member)return NextResponse.json({error:"Not found"},{status:404});
 const assets=await prisma.mediaAsset.findMany({where:{workspaceId},orderBy:{createdAt:"desc"},take:100});
 try{const {client,bucket}=getStorage();const withUrls=await Promise.all(assets.map(async asset=>({...asset,url:await getSignedUrl(client,new GetObjectCommand({Bucket:bucket,Key:asset.storageKey}),{expiresIn:300})})));return NextResponse.json({assets:withUrls});}
 catch{return NextResponse.json({error:"Object storage is not configured."},{status:503});}
}
