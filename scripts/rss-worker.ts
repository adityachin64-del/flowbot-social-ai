import { prisma } from "../src/lib/prisma";
import { readFeed } from "../src/lib/social/rss";

async function pollFeeds(){
 const feeds=await prisma.rssFeed.findMany({where:{enabled:true,workspace:{is:{memberships:{some:{role:{in:["OWNER","ADMIN"]}}}}}},include:{automation:true},take:100});
 for(const feed of feeds){
  if(feed.automation&&!feed.automation.enabled)continue;
  try{
   const items=await readFeed(feed.url);
   for(const item of items){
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
