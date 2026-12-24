import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const input=z.object({workspaceId:z.string(),prompt:z.string().trim().min(5).max(5000),platform:z.string().max(30).optional(),tone:z.string().max(80).optional()});
export async function POST(request:Request){
 const user=await getAuthUser();if(!user)return NextResponse.json({error:"Unauthenticated"},{status:401});
 const parsed=input.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Enter a prompt between 5 and 5000 characters."},{status:400});
 const d=parsed.data;const member=await prisma.membership.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId:d.workspaceId}}});if(!member)return NextResponse.json({error:"Workspace not found"},{status:404});
 const key=process.env.AI_GATEWAY_API_KEY;const endpoint=process.env.AI_GATEWAY_URL;const model=process.env.AI_MODEL;
 if(!key||!endpoint||!model)return NextResponse.json({error:"AI provider is not configured. Set AI_GATEWAY_URL, AI_GATEWAY_API_KEY and AI_MODEL."},{status:503});
 try{
  const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json","authorization":`Bearer ${key}`},body:JSON.stringify({model,messages:[{role:"system",content:"You are a social media content strategist. Write original, platform-appropriate content. Do not invent claims, statistics or customer testimonials. Return only the draft copy."},{role:"user",content:`Platform: ${d.platform??"general"}\nTone: ${d.tone??"clear and engaging"}\nBrief: ${d.prompt}`}],temperature:0.7}),signal:AbortSignal.timeout(30000)});
  if(!response.ok)return NextResponse.json({error:"AI provider request failed."},{status:502});
  const result=await response.json();const text=result.choices?.[0]?.message?.content;
  if(typeof text!=="string"||!text.trim())return NextResponse.json({error:"AI provider returned no draft."},{status:502});
  return NextResponse.json({draft:text.trim(),model});
 }catch{return NextResponse.json({error:"AI provider is unavailable."},{status:502});}
}
