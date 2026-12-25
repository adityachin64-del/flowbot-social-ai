import { prisma } from "../src/lib/prisma";
import { readFeed } from "../src/lib/social/rss";

async function pollFeeds(){
 const feeds=await prisma.rssFeed.findMany({where:{enabled:true},include:{automation:true},take:100});
 for(const feed of feeds){
  if(feed.automation&&!feed.automation.enabled)continue;
  try{
   const items=await readFeed(feed.url);
   const config=feed.automation?.config&&typeof feed.automation.config==="object"&&!Array.isArray(feed.automation.config)?feed.automation.config as Record<string,unknown>:{};
   const include=Array.isArray(config.includeKeywords)?config.includeKeywords.filter((v):v is string=>typeof v==="string").map(v=>v.toLowerCase()):[];
   const exclude=Array.isArray(config.excludeKeywords)?config.excludeKeywords.filter((v):v is string=>typeof v==="string").map(v=>v.toLowerCase()):[];
   const domains=Array.isArray(config.allowedDomains)?config.allowedDomains.filter((v):v is string=>typeof v==="string").map(v=>v.toLowerCase()):[];
   const minLength=typeof config.minSummaryLength==="number"?Math.max(0,Math.min(10000,config.minSummaryLength)):0;
   for(const item of items){
    const searchable=(item.title+" "+(item.summary??"")).toLowerCase();
    const host=new URL(item.url).hostname.toLowerCase();
    if(include.length&&!include.some(word=>searchable.includes(word)))continue;
    if(exclude.some(word=>searchable.includes(word)))continue;
    if(domains.length&&!domains.some(domain=>host===domain||host.endsWith("."+domain)))continue;
    if((item.summary??"").length<minLength)continue;
    const existing=await prisma.rssFeedItem.findUnique({where:{feedId_guid:{feedId:feed.id,guid:item.guid}}});
    if(existing)continue;
    const created=await prisma.rssFeedItem.create({data:{feedId:feed.id,guid:item.guid,title:item.title,url:item.url,summary:item.summary,publishedAt:item.publishedAt}});
    const body=[item.title,item.summary,item.url].filter(Boolean).join("\n\n").slice(0,30000);
    await prisma.post.create({data:{workspaceId:feed.workspaceId,title:item.title.slice(0,200),body,status:"DRAFT",timezone:"UTC"}});
    await prisma.rssFeedItem.update({where:{id:created.id},data:{processedAt:new Date()}});
   }
   await prisma.rssFeed.update({where:{id:feed.id},data:{lastFetchedAt:new Date()}});
   if(feed.automation)await prisma.socialAutomation.update({where:{id:feed.automation.id},data:{lastRunAt:new Date()}});
  }catch(error){console.error("RSS feed poll failed",feed.id,error instanceof Error?error.message:error);}
 }
}
async function main(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required.");
 console.log("FlowBot Social RSS automation worker started.");
 while(true){await pollFeeds().catch(error=>console.error("RSS polling loop failed",error));await new Promise(resolve=>setTimeout(resolve,60_000));}
}
main().catch(error=>{console.error(error);process.exit(1);});
