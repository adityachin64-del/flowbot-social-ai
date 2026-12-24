import { XMLParser } from "fast-xml-parser";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
export type FeedItem={guid:string;title:string;url:string;summary:string;publishedAt:Date};
const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:"@",textNodeName:"#text",parseTagValue:false});
function text(value:unknown):string{if(typeof value==="string")return value;if(value&&typeof value==="object"&&"#text" in value)return String((value as Record<string,unknown>)["#text"]??"");return "";}
function isPrivateAddress(address:string):boolean{
 const version=isIP(address);
 if(version===4){const p=address.split(".").map(Number);return p[0]===0||p[0]===10||p[0]===127||p[0]>=224||(p[0]===100&&p[1]>=64&&p[1]<=127)||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===192&&p[1]===0)||(p[0]===198&&(p[1]===18||p[1]===19||p[1]===51))||(p[0]===203&&p[1]===0&&p[2]===113);}
 if(version===6){const v=address.toLowerCase();return v==="::"||v==="::1"||v.startsWith("fc")||v.startsWith("fd")||v.startsWith("fe8")||v.startsWith("fe9")||v.startsWith("fea")||v.startsWith("feb")||v.startsWith("ff")||v.startsWith("::ffff:");}
 return true;
}
async function assertPublicHost(hostname:string){
 if(hostname==="localhost"||hostname.endsWith(".localhost")||hostname.endsWith(".local"))throw new Error("Private network RSS hosts are not allowed.");
 if(isIP(hostname)){if(isPrivateAddress(hostname))throw new Error("Private network RSS hosts are not allowed.");return;}
 const addresses=await lookup(hostname,{all:true,verbatim:true});
 if(!addresses.length||addresses.some(entry=>isPrivateAddress(entry.address)))throw new Error("RSS hostname resolves to a private or reserved network.");
}
export async function readFeed(url:string):Promise<FeedItem[]>{
 const parsedUrl=new URL(url);if(!["http:","https:"].includes(parsedUrl.protocol))throw new Error("Unsupported feed protocol.");await assertPublicHost(parsedUrl.hostname);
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
