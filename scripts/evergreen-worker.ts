import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";

async function runDueAutomations(){
 const automations=await prisma.socialAutomation.findMany({where:{enabled:true,type:"EVERGREEN"},take:100});
 for(const automation of automations){
  try{
   const config=automation.config&&typeof automation.config==="object"&&!Array.isArray(automation.config)?automation.config as Record<string,unknown>:{};
   const postIds=Array.isArray(config.postIds)?config.postIds.filter((v):v is string=>typeof v==="string").slice(0,20):[];
   const channelIds=Array.isArray(config.channelIds)?config.channelIds.filter((v):v is string=>typeof v==="string").slice(0,20):[];
   const intervalHours=typeof config.intervalHours==="number"?Math.max(6,Math.min(8760,config.intervalHours)):24;
   if(!postIds.length||!channelIds.length)continue;
   if(automation.lastRunAt&&Date.now()-automation.lastRunAt.getTime()<intervalHours*60*60*1000)continue;
   const sources=await prisma.post.findMany({where:{id:{in:postIds},workspaceId:automation.workspaceId},include:{targets:{select:{channelId:true}}}});
   if(!sources.length)continue;
   const channels=await prisma.socialChannel.findMany({where:{id:{in:channelIds},workspaceId:automation.workspaceId,enabled:true}});
   if(!channels.length)continue;
   for(const source of sources){
    const now=new Date();const scheduledAt=new Date(now.getTime()+60_000);
    const targets=channels.filter(channel=>source.targets.length===0||source.targets.some(target=>target.channelId===channel.id));
    if(!targets.length)continue;
    await prisma.post.create({data:{workspaceId:automation.workspaceId,title:source.title,body:source.body,mediaUrls:source.mediaUrls,status:"SCHEDULED",scheduledAt,timezone:"UTC",targets:{create:targets.map(channel=>({channelId:channel.id,status:"SCHEDULED"}))},jobs:{create:{runAt:scheduledAt}}}});
   }
   await prisma.socialAutomation.update({where:{id:automation.id},data:{lastRunAt:new Date(),config:config as Prisma.InputJsonValue}});
  }catch(error){console.error("Evergreen automation failed",automation.id,error instanceof Error?error.message:error);}
 }
}
async function main(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required.");
 console.log("FlowBot Social evergreen worker started.");
 while(true){await runDueAutomations().catch(error=>console.error("Evergreen worker loop failed",error));await new Promise(resolve=>setTimeout(resolve,60_000));}
}
main().catch(error=>{console.error(error);process.exit(1);});
