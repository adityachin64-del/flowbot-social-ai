import { NextResponse } from "next/server";
import { z } from "zod";
import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { getAuthUser } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string(),key:z.string().min(1).max(500),fileName:z.string().min(1).max(180),mimeType:z.string().max(100)});
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid media metadata."},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 if(!d.key.startsWith(`workspaces/${d.workspaceId}/media/`))return NextResponse.json({error:"Invalid storage key."},{status:400});
 try{
  const {client,bucket}=getStorage();const head=await client.send(new HeadObjectCommand({Bucket:bucket,Key:d.key}));
  if(!head.ContentLength||head.ContentLength>100*1024*1024||head.ContentType!==d.mimeType)return NextResponse.json({error:"Uploaded file failed validation."},{status:400});
  const asset=await prisma.mediaAsset.create({data:{workspaceId:d.workspaceId,fileName:d.fileName,mimeType:d.mimeType,sizeBytes:head.ContentLength,storageKey:d.key}});
  return NextResponse.json({asset},{status:201});
 }catch{return NextResponse.json({error:"Could not verify uploaded file in object storage."},{status:400});}
}
