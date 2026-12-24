import { NextResponse } from "next/server";
import { z } from "zod";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

const input=z.object({email:z.string().email().max(254),password:z.string().min(12).max(128),name:z.string().trim().min(1).max(80).optional(),workspaceName:z.string().trim().min(2).max(80).optional()});
export async function POST(request:Request){
 try{
  const parsed=input.safeParse(await request.json());
  if(!parsed.success)return NextResponse.json({error:"Enter a valid email and a password of at least 12 characters."},{status:400});
  if(!process.env.AUTH_SECRET||process.env.AUTH_SECRET.length<32)return NextResponse.json({error:"Authentication is not configured."},{status:503});
  const email=parsed.data.email.toLowerCase();
  if(await prisma.user.findUnique({where:{email},select:{id:true}}))return NextResponse.json({error:"An account with this email already exists."},{status:409});
  const user=await prisma.$transaction(async tx=>{
   const created=await tx.user.create({data:{email,name:parsed.data.name,passwordHash:await hash(parsed.data.password,12)}});
   const workspace=await tx.workspace.create({data:{name:parsed.data.workspaceName??"My workspace",slug:crypto.randomUUID()}});
   await tx.membership.create({data:{userId:created.id,workspaceId:workspace.id,role:"OWNER"}});
   return {id:created.id,email:created.email,name:created.name};
  });
  await createSession(user);
  return NextResponse.json({user},{status:201});
 }catch{return NextResponse.json({error:"Unable to create account."},{status:500});}
}
