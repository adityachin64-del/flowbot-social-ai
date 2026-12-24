import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getAuthUser } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string(),fileName:z.string().trim().min(1).max(180),mimeType:z.enum(["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/quicktime","video/webm"]),sizeBytes:z.number().int().positive().max(100*1024*1024)});
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid media upload details."},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 try{
  const {client,bucket}=getStorage();const ext=d.fileName.split(".").pop()?.replace(/[^a-z0-9]/gi,"").toLowerCase()||"bin";
  const key=`workspaces/${d.workspaceId}/media/${randomUUID()}.${ext}`;
  const command=new PutObjectCommand({Bucket:bucket,Key:key,ContentType:d.mimeType,ContentLength:d.sizeBytes});
  const uploadUrl=await getSignedUrl(client,command,{expiresIn:300});
  return NextResponse.json({uploadUrl,key,expiresIn:300,requiredHeaders:{"content-type":d.mimeType}});
 }catch{return NextResponse.json({error:"Object storage is not configured or unavailable."},{status:503});}
}
