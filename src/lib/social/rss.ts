import { XMLParser } from "fast-xml-parser";
export type FeedItem={guid:string;title:string;url:string;summary:string;publishedAt:Date};
const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:"@",textNodeName:"#text",parseTagValue:false});
function text(value:unknown):string{if(typeof value==="string")return value;if(value&&typeof value==="object"&&"#text" in value)return String((value as Record<string,unknown>)["#text"]??"");return "";}
export async function readFeed(url:string):Promise<FeedItem[]>{
 const parsedUrl=new URL(url);if(!["http:","https:"].includes(parsedUrl.protocol))throw new Error("Unsupported feed protocol.");
 const response=await fetch(parsedUrl,{headers:{"user-agent":"FlowBotSocialRSS/1.0","accept":"application/rss+xml, application/atom+xml, application/xml, text/xml"},signal:AbortSignal.timeout(12000),redirect:"error"});
 if(!response.ok)throw new Error("Feed returned HTTP "+response.status);
 const xml=await response.text();if(xml.length>2_000_000)throw new Error("Feed is larger than the 2 MB safety limit.");
 const doc=parser.parse(xml);const root=doc.rss?.channel??doc.feed;
 const raw=root?.item??root?.entry??[];const items=Array.isArray(raw)?raw:[raw];
 return items.slice(0,100).map((item:any)=>{
  const link=typeof item.link==="string"?item.link:Array.isArray(item.link)?item.link[0]?.["@href"]:item.link?.["@href"];
  const urlValue=String(link??"");const title=text(item.title);const guid=text(item.guid??item.id??urlValue);
  const date=new Date(text(item.pubDate??item.published??item.updated) || Date.now());
  return {guid:guid||urlValue||title,title,url:urlValue,summary:text(item.description??item.summary??item.content),publishedAt:Number.isNaN(date.getTime())?new Date():date};
 }).filter(item=>item.url&&item.title);
}
