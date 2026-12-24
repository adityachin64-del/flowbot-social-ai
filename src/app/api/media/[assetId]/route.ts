import { NextResponse } from "next/server";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getAuthUser } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { prisma } from "@/lib/prisma";
export async function DELETE(_request:Request,{params}:{params:Promise<{assetId:string}>}){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const {assetId}=await params;const asset=await prisma.mediaAsset.findUnique({where:{id:assetId}});
 if(!asset)return NextResponse.json({error:"Asset not found"},{status:404});
 const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:asset.workspaceId}}});
 if(!member||!["OWNER","ADMIN","EDITOR"].includes(member.role))return NextResponse.json({error:"Not allowed"},{status:403});
 try{const {client,bucket}=getStorage();await client.send(new DeleteObjectCommand({Bucket:bucket,Key:asset.storageKey}));await prisma.mediaAsset.delete({where:{id:assetId}});return NextResponse.json({ok:true});}
 catch{return NextResponse.json({error:"Could not delete stored media."},{status:502});}
}
