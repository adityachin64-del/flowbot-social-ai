"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import {
  Activity, BarChart3, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, FileText, HelpCircle, Image as ImageIcon, Instagram, LayoutDashboard,
  Link2, MessageSquareText, Plus, Search, Send, Settings, Sparkles, Trash2,
  Upload, Users, Video, X, Facebook, Linkedin, CalendarClock, WandSparkles
} from "lucide-react";

type Status = "Draft" | "Needs approval" | "Scheduled" | "Published" | "Failed";
type Post = { id: string; body: string; channel: string; status: Status; scheduledAt: string; createdAt: number; campaign?: string };
type Asset = { id: string; name: string; type: string; size: number; dataUrl: string; createdAt: number };
type Campaign = { id: string; name: string; goal: string; start: string; end: string; color: string };
type Channel = { id: string; name: string; handle: string; connected: boolean };
const STORE = "flowbot-social-v2";
const channelsSeed: Channel[] = [
  {id:"ig",name:"Instagram",handle:"Not connected",connected:false},
  {id:"fb",name:"Facebook",handle:"Not connected",connected:false},
  {id:"li",name:"LinkedIn",handle:"Not connected",connected:false},
  {id:"x",name:"X",handle:"Not connected",connected:false},
  {id:"yt",name:"YouTube",handle:"Not connected",connected:false},
  {id:"tt",name:"TikTok",handle:"Not connected",connected:false},
  {id:"th",name:"Threads",handle:"Not connected",connected:false},
];
const seedPosts: Post[] = [
  {id:"sample-1",body:"A simple workflow can save hours every week. Here's how we're rethinking social media operations.",channel:"Instagram",status:"Scheduled",scheduledAt:new Date(Date.now()+86400000).toISOString(),createdAt:Date.now()-80000},
  {id:"sample-2",body:"Your next campaign deserves a better plan. Build, review and publish from one workspace.",channel:"LinkedIn",status:"Draft",scheduledAt:"",createdAt:Date.now()-160000},
  {id:"sample-3",body:"Behind every great launch is a consistent story. What are you building this week?",channel:"X",status:"Published",scheduledAt:new Date(Date.now()-86400000).toISOString(),createdAt:Date.now()-240000},
];
const navGroups: { label: string; items: [string, string][] }[] = [
  {label:"WORKSPACE",items:[["Overview","overview"],["Calendar","calendar"],["Posts","posts"],["Media library","media"],["Campaigns","campaigns"],["Analytics","analytics"]]},
  {label:"PUBLISHING",items:[["Social channels","channels"],["Approvals","approvals"],["Notifications","notifications"],["Inbox","inbox"],["Automations","automations"]]},
  {label:"AI & TEAM",items:[["AI assistant","ai"],["Team","team"],["Settings","settings"]]},
];
const channelIcon = (name:string) => name==="Instagram"?<Instagram size={16}/>:name==="Facebook"?<Facebook size={16}/>:name==="LinkedIn"?<Linkedin size={16}/>:name==="YouTube"?<Video size={16}/>:<MessageSquareText size={16}/>;
const dateLabel = (value:string) => value ? new Date(value).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "Not scheduled";
const safeLoad = <T,>(key:string, fallback:T):T => { try { const v=localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } };

export default function Home() {
  const [active,setActive] = useState<string>("overview");
  const [posts,setPosts] = useState<Post[]>(seedPosts);
  const [channels,setChannels] = useState<Channel[]>(channelsSeed);
  const [assets,setAssets] = useState<Asset[]>([]);
  const [campaigns,setCampaigns] = useState<Campaign[]>([]);
  const [composer,setComposer] = useState(false);
  const [body,setBody] = useState("");
  const [channel,setChannel] = useState("Instagram");
  const [selectedChannelIds,setSelectedChannelIds] = useState<string[]>([]);
  const [targetCopy,setTargetCopy] = useState<Record<string,string>>({});
  const [scheduledAt,setScheduledAt] = useState("");
  const [campaign,setCampaign] = useState("");
  const [query,setQuery] = useState("");
  const [notice,setNotice] = useState("");
  const [month,setMonth] = useState(new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [campaignModal,setCampaignModal] = useState(false);
  const [campaignName,setCampaignName] = useState("");
  const [campaignGoal,setCampaignGoal] = useState("Brand awareness");
  const [aiPrompt,setAiPrompt] = useState("");
  const [aiResult,setAiResult] = useState("");
  const [channelModal,setChannelModal] = useState(false);
  const [channelName,setChannelName] = useState("Instagram");
  const [channelHandle,setChannelHandle] = useState("");
  const [loaded,setLoaded] = useState(false);
  const [authStatus,setAuthStatus] = useState<"checking"|"authenticated"|"guest">("checking");
  const [authMode,setAuthMode] = useState<"login"|"register">("register");
  const [authEmail,setAuthEmail] = useState("");
  const [authPassword,setAuthPassword] = useState("");
  const [authName,setAuthName] = useState("");
  const [authError,setAuthError] = useState("");
  const [authBusy,setAuthBusy] = useState(false);
  const [workspaceId,setWorkspaceId] = useState("");
  const [teamMembers,setTeamMembers] = useState<any[]>([]);
  const [inviteEmail,setInviteEmail] = useState("");
  const [inviteUrl,setInviteUrl] = useState("");
  const [approvalItems,setApprovalItems] = useState<any[]>([]);
  const [notificationItems,setNotificationItems] = useState<any[]>([]);
  const [inboxItems,setInboxItems] = useState<any[]>([]);
  const [analyticsData,setAnalyticsData] = useState<any>(null);
  const [automationItems,setAutomationItems] = useState<any[]>([]);
  const [rssFeeds,setRssFeeds] = useState<any[]>([]);
  const [automationName,setAutomationName] = useState("RSS publishing");
  const [automationType,setAutomationType] = useState<"RSS"|"EVERGREEN">("RSS");
  const [evergreenPostId,setEvergreenPostId] = useState("");
  const [rssUrl,setRssUrl] = useState("");
  const [automationInclude,setAutomationInclude] = useState("");
  const [automationExclude,setAutomationExclude] = useState("");
  const [automationDomains,setAutomationDomains] = useState("");
  const [automationMinLength,setAutomationMinLength] = useState("0");
  const [automationRequireMedia,setAutomationRequireMedia] = useState(false);
  const [replyDrafts,setReplyDrafts] = useState<Record<string,string>>({});
  const [approvalNotes,setApprovalNotes] = useState<Record<string,string>>({});
  const [mediaUrl,setMediaUrl] = useState("");

  useEffect(()=>{
    setPosts(safeLoad("flowbot-social-posts-v2",seedPosts));
    setChannels(safeLoad("flowbot-social-channels-v2",channelsSeed));
    setAssets(safeLoad("flowbot-social-assets-v2",[]));
    setCampaigns(safeLoad("flowbot-social-campaigns-v2",[]));
    setLoaded(true);
  },[]);
  useEffect(()=>{
    if(authStatus!=="authenticated") return;
    const inviteToken=new URLSearchParams(window.location.search).get("invite");
    if(inviteToken){
      fetch("/api/team/accept",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token:inviteToken})})
        .then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||"Invitation could not be accepted.");toast("Workspace invitation accepted.");window.location.replace(window.location.pathname);})
        .catch(error=>toast(error instanceof Error?error.message:"Invitation could not be accepted."));
    }
    let cancelled=false;
    (async()=>{
      try{
        const wr=await fetch("/api/workspaces");if(!wr.ok)throw new Error("Workspace unavailable");
        const wd=await wr.json();const ws=wd.workspaces?.[0];if(!ws||cancelled)return;
        setWorkspaceId(ws.id);
        const [pr,cr,chr,mr]=await Promise.all([
          fetch("/api/posts?workspaceId="+encodeURIComponent(ws.id)),
          fetch("/api/campaigns?workspaceId="+encodeURIComponent(ws.id)),
          fetch("/api/channels?workspaceId="+encodeURIComponent(ws.id)),
          fetch("/api/media?workspaceId="+encodeURIComponent(ws.id))
        ]);
        if(pr.ok){const d=await pr.json();setPosts((d.posts??[]).map((p:any)=>({id:p.id,body:p.body,channel:p.targets?.[0]?.channel?.name??"Unassigned",status:({DRAFT:"Draft",PENDING_APPROVAL:"Needs approval",SCHEDULED:"Scheduled",QUEUED:"Scheduled",PUBLISHING:"Scheduled",PUBLISHED:"Published",FAILED:"Failed",CANCELLED:"Failed"} as Record<string,Status>)[p.status]??"Draft",scheduledAt:p.scheduledAt??"",createdAt:new Date(p.createdAt).getTime(),campaign:p.campaign?.name}))); }
        if(cr.ok){const d=await cr.json();setCampaigns((d.campaigns??[]).map((x:any)=>({id:x.id,name:x.name,goal:"Campaign",start:x.startsAt??"",end:x.endsAt??"",color:x.color})));}
        if(chr.ok){const d=await chr.json();const connectedChannels=(d.channels??[]).map((x:any)=>({id:x.id,name:x.provider.charAt(0).toUpperCase()+x.provider.slice(1),handle:x.username??x.name,connected:Boolean(x.tokenExpiresAt||x.providerUserId)}));const connectedProviders=new Set(connectedChannels.map((x:Channel)=>x.name));setChannels([...channelsSeed.filter(x=>!connectedProviders.has(x.name)),...connectedChannels]);}
        if(mr.ok){const d=await mr.json();setAssets((d.assets??[]).map((x:any)=>({id:x.id,name:x.fileName,type:x.mimeType,size:x.sizeBytes,dataUrl:x.url,createdAt:new Date(x.createdAt).getTime()})));}
      }catch(error){console.error("Workspace sync failed",error);}
    })();
    return ()=>{cancelled=true;};
  },[authStatus]);
  useEffect(()=>{
    if(!workspaceId)return;
    const loadSuite=async()=>{
      const [ar,ir,anr,rr,fr,nr]=await Promise.all([
        fetch("/api/approvals?workspaceId="+encodeURIComponent(workspaceId)),
        fetch("/api/inbox?workspaceId="+encodeURIComponent(workspaceId)),
        fetch("/api/analytics?workspaceId="+encodeURIComponent(workspaceId)),
        fetch("/api/automations?workspaceId="+encodeURIComponent(workspaceId)),
        fetch("/api/rss?workspaceId="+encodeURIComponent(workspaceId)),
        fetch("/api/notifications?workspaceId="+encodeURIComponent(workspaceId))
      ]);
      if(ar.ok)setApprovalItems((await ar.json()).approvals??[]);
      if(ir.ok)setInboxItems((await ir.json()).comments??[]);
      if(anr.ok)setAnalyticsData(await anr.json());
      if(rr.ok)setAutomationItems((await rr.json()).automations??[]);
      if(fr.ok)setRssFeeds((await fr.json()).feeds??[]);
      if(nr.ok)setNotificationItems((await nr.json()).notifications??[]);
    };
    loadSuite().catch(error=>console.error("Social suite sync failed",error));
  },[workspaceId]);
  useEffect(()=>{
    if(!workspaceId)return;
    fetch("/api/team?workspaceId="+encodeURIComponent(workspaceId)).then(r=>r.ok?r.json():null).then(d=>{if(d)setTeamMembers(d.members??[]);}).catch(()=>{});
  },[workspaceId]);
  useEffect(()=>{if(loaded) localStorage.setItem("flowbot-social-posts-v2",JSON.stringify(posts));},[posts,loaded]);
  useEffect(()=>{if(loaded) localStorage.setItem("flowbot-social-channels-v2",JSON.stringify(channels));},[channels,loaded]);
  useEffect(()=>{if(loaded) localStorage.setItem("flowbot-social-assets-v2",JSON.stringify(assets));},[assets,loaded]);
  useEffect(()=>{if(loaded) localStorage.setItem("flowbot-social-campaigns-v2",JSON.stringify(campaigns));},[campaigns,loaded]);

  const scheduled = posts.filter(p=>p.status==="Scheduled").length;
  const published = posts.filter(p=>p.status==="Published").length;
  const drafts = posts.filter(p=>p.status==="Draft").length;
  const connected = channels.filter(c=>c.connected).length;
  const filteredPosts = useMemo(()=>posts.filter(p=>(active==="approvals"?p.status==="Needs approval":true) && (p.body.toLowerCase().includes(query.toLowerCase())||p.channel.toLowerCase().includes(query.toLowerCase()))),[posts,query,active]);
  const title = navGroups.flatMap(g=>g.items).find(i=>i[1]===active)?.[0] ?? "Overview";
  function toast(message:string){setNotice(message);window.setTimeout(()=>setNotice(""),3500);}
  async function verifyConnectedProviders(){
    if(!workspaceId)return;
    try{const response=await fetch("/api/providers/verify",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Verification failed");const failed=data.results.filter((item:any)=>!item.ok);toast(data.passed+"/"+data.total+" provider accounts verified"+(failed.length?"; "+failed.map((item:any)=>item.provider+": "+item.error).join("; "):"."));}catch(error){toast(error instanceof Error?error.message:"Provider verification failed.");}
  }
  async function markNotificationsRead(){
    const ids=notificationItems.filter(item=>!item.readAt).map(item=>item.id);if(!ids.length)return;
    const response=await fetch("/api/notifications",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({notificationIds:ids})});if(response.ok){setNotificationItems(items=>items.map(item=>ids.includes(item.id)?{...item,readAt:new Date().toISOString()}:item));}
  }
  async function savePost(status:Status){
    if(!body.trim()){toast("Write some content before saving.");return;}
    const date = scheduledAt ? new Date(scheduledAt).toISOString() : "";
    if(status==="Scheduled" && !date){toast("Choose a date and time to schedule this post.");return;}
    if(!workspaceId){toast("Your workspace is still loading. Try again.");return;}
    try{
      const selectedTargets=channels.filter(c=>selectedChannelIds.includes(c.id)&&c.connected&&c.id.length>20);
      if(status==="Scheduled"&&!selectedTargets.length){toast("Connect and select at least one social account before scheduling.");return;}
      const targetOverrides=selectedTargets.filter(c=>targetCopy[c.id]?.trim()).map(c=>({channelId:c.id,bodyOverride:targetCopy[c.id].trim()}));
      const response=await fetch("/api/posts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,body:body.trim(),channelIds:selectedTargets.map(c=>c.id),targetOverrides,mediaUrls:mediaUrl.split(/[\n,]+/).map(url=>url.trim()).filter(Boolean),scheduledAt:date||undefined,campaignId:campaign||undefined,status:status==="Scheduled"?"SCHEDULED":"DRAFT"})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not save post.");
      const p=result.post;
      setPosts(current=>[{id:p.id,body:p.body,channel:selectedTargets.map(c=>c.name).join(", ")||"Unassigned",status,scheduledAt:p.scheduledAt??"",createdAt:Date.now(),campaign:campaigns.find(x=>x.id===campaign)?.name},...current]);
      setBody("");setMediaUrl("");setScheduledAt("");setCampaign("");setSelectedChannelIds([]);setTargetCopy({});setComposer(false);toast(status==="Scheduled"?"Post saved to the database schedule.":"Draft saved to your workspace.");
    }catch(error){toast(error instanceof Error?error.message:"Could not save post.");}
  }
  async function changeStatus(id:string,status:Status){
    const apiStatus=status==="Needs approval"?"PENDING_APPROVAL":status==="Scheduled"?"SCHEDULED":status==="Published"?"PUBLISHED":"DRAFT";
    try{const response=await fetch("/api/posts/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({status:apiStatus})});if(!response.ok){const d=await response.json();throw new Error(d.error||"Could not update post.");}setPosts(current=>current.map(p=>p.id===id?{...p,status}:p));toast("Post status updated.");}
    catch(error){toast(error instanceof Error?error.message:"Could not update post.");}
  }
  async function inviteMember(){
    if(!inviteEmail.trim()||!workspaceId){toast("Enter an email address.");return;}
    try{
      const response=await fetch("/api/team/invites",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,email:inviteEmail,role:"EDITOR"})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not create invitation.");
      setInviteUrl(result.inviteUrl);setInviteEmail("");toast("Invite link created. Share it with the invited email address.");
    }catch(error){toast(error instanceof Error?error.message:"Could not create invitation.");}
  }
  async function deleteAsset(id:string){try{const response=await fetch("/api/media/"+id,{method:"DELETE"});if(!response.ok)throw new Error("Could not delete media.");setAssets(current=>current.filter(x=>x.id!==id));toast("Media removed.");}catch(error){toast(error instanceof Error?error.message:"Could not delete media.");}}
  async function deleteChannel(id:string){try{const response=await fetch("/api/channels/"+id,{method:"DELETE"});if(!response.ok)throw new Error("Could not remove channel.");setChannels(current=>current.filter(x=>x.id!==id));toast("Channel removed.");}catch(error){toast(error instanceof Error?error.message:"Could not remove channel.");}}
  async function deleteCampaign(id:string){try{const response=await fetch("/api/campaigns/"+id,{method:"DELETE"});if(!response.ok)throw new Error("Could not delete campaign.");setCampaigns(current=>current.filter(x=>x.id!==id));toast("Campaign deleted.");}catch(error){toast(error instanceof Error?error.message:"Could not delete campaign.");}}
  async function deletePost(id:string){
    try{const response=await fetch("/api/posts/"+id,{method:"DELETE"});if(!response.ok)throw new Error("Could not delete post.");setPosts(current=>current.filter(p=>p.id!==id));toast("Post deleted.");}
    catch(error){toast(error instanceof Error?error.message:"Could not delete post.");}
  }
  async function createCampaign(){
    if(!campaignName.trim()){toast("Enter a campaign name.");return;}
    if(!workspaceId){toast("Your workspace is still loading.");return;}
    try{
      const response=await fetch("/api/campaigns",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,name:campaignName.trim(),color:"#6558e8"})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not create campaign.");
      const x=result.campaign;setCampaigns(c=>[{id:x.id,name:x.name,goal:campaignGoal,start:x.startsAt??new Date().toISOString().slice(0,10),end:"",color:x.color},...c]);
      setCampaignName("");setCampaignModal(false);toast("Campaign saved to your workspace.");
    }catch(error){toast(error instanceof Error?error.message:"Could not create campaign.");}
  }
  async function uploadFiles(e:ChangeEvent<HTMLInputElement>){
    const files=Array.from(e.target.files??[]);
    for(const file of files){
      if(!workspaceId){toast("Your workspace is still loading.");break;}
      if(!file.type.startsWith("image/")&&!file.type.startsWith("video/")){toast("Only image and video files are supported.");continue;}
      if(file.size>100*1024*1024){toast("Each upload must be under 100 MB.");continue;}
      try{
        const ticket=await fetch("/api/media/upload-url",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,fileName:file.name,mimeType:file.type,sizeBytes:file.size})});
        const data=await ticket.json();if(!ticket.ok)throw new Error(data.error||"Could not prepare upload.");
        const put=await fetch(data.uploadUrl,{method:"PUT",headers:data.requiredHeaders,body:file});if(!put.ok)throw new Error("Object storage upload failed.");
        const confirm=await fetch("/api/media/confirm",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,key:data.key,fileName:file.name,mimeType:file.type})});
        const saved=await confirm.json();if(!confirm.ok)throw new Error(saved.error||"Could not save media metadata.");
        const list=await fetch("/api/media?workspaceId="+encodeURIComponent(workspaceId));if(list.ok){const result=await list.json();setAssets((result.assets??[]).map((x:any)=>({id:x.id,name:x.fileName,type:x.mimeType,size:x.sizeBytes,dataUrl:x.url,createdAt:new Date(x.createdAt).getTime()})));}
        toast("Media uploaded to workspace storage.");
      }catch(error){toast(error instanceof Error?error.message:"Upload failed.");}
    }
    e.target.value="";
  }
  async function addChannel(){
    if(!channelHandle.trim()){toast("Add the account handle or page name.");return;}
    if(!workspaceId){toast("Your workspace is still loading.");return;}
    try{
      const provider=channelName.toLowerCase();
      const response=await fetch("/api/channels",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,provider,name:channelName,username:channelHandle.trim()})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not add channel.");
      setChannels(c=>[{id:result.channel.id,name:channelName,handle:channelHandle.trim(),connected:false},...c.filter(x=>x.name!==channelName)]);
      setChannelHandle("");setChannelModal(false);toast("Channel profile saved. Complete OAuth to enable publishing.");
    }catch(error){toast(error instanceof Error?error.message:"Could not add channel.");}
  }
  async function generateDraft(){
    if(!aiPrompt.trim()){toast("Describe what you want to post about.");return;}
    if(!workspaceId){toast("Your workspace is still loading.");return;}
    try{
      const response=await fetch("/api/ai/draft",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,prompt:aiPrompt,platform:channel,tone:"Clear, helpful and engaging"})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"AI draft generation failed.");
      setAiResult(result.draft);
    }catch(error){toast(error instanceof Error?error.message:"AI draft generation failed.");}
  }
  const monthDays = useMemo(()=>{
    const first=new Date(month.getFullYear(),month.getMonth(),1);
    const start=new Date(first);start.setDate(1-first.getDay());
    return Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
  },[month]);
  const postsForDay=(d:Date)=>posts.filter(p=>p.scheduledAt&&new Date(p.scheduledAt).toDateString()===d.toDateString());
  const isSameMonth=(d:Date)=>d.getMonth()===month.getMonth();
  const dayName=(d:Date)=>d.toLocaleDateString([],{weekday:"short"});
  const fmtSize=(n:number)=>n<1024*1024?Math.round(n/1024)+" KB":(n/1024/1024).toFixed(1)+" MB";
  async function submitAuth(){
    setAuthError("");
    if(!authEmail.trim()||!authPassword){setAuthError("Email and password are required.");return;}
    setAuthBusy(true);
    try{
      const endpoint=authMode==="register"?"/api/auth/register":"/api/auth/login";
      const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:authEmail,password:authPassword,name:authName||undefined})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Authentication failed.");
      setAuthStatus("authenticated");
    }catch(error){setAuthError(error instanceof Error?error.message:"Unable to sign in.");}
    finally{setAuthBusy(false);}
  }
  async function signOut(){await fetch("/api/auth/logout",{method:"POST"});setAuthStatus("guest");}



  if(authStatus!=="authenticated") return <div className="auth-shell"><div className="auth-card"><div className="brand auth-brand"><div className="brand-mark">F</div>flowbot <span style={{fontWeight:500,color:"#7d8493"}}>social</span></div>{authStatus==="checking"?<div className="auth-loading">Checking your session…</div>:<><div className="auth-eyebrow">SOCIAL WORKSPACE</div><h1>{authMode==="register"?"Create your workspace":"Welcome back"}</h1><p className="auth-description">{authMode==="register"?"Start planning your social media workflow in one place.":"Sign in to continue to your social workspace."}</p>{authMode==="register"&&<><label className="field-label">Your name</label><input className="field" value={authName} onChange={e=>setAuthName(e.target.value)} placeholder="Name"/></>}<label className="field-label">Email address</label><input className="field" type="email" autoComplete="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@company.com"/><label className="field-label">Password</label><input className="field" type="password" autoComplete={authMode==="register"?"new-password":"current-password"} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder={authMode==="register"?"At least 12 characters":"Your password"}/>{authMode==="register"&&<div className="auth-hint">Use at least 12 characters.</div>}{authError&&<div className="auth-error">{authError}</div>}<button className="btn primary auth-submit" disabled={authBusy} onClick={submitAuth}>{authBusy?"Please wait…":authMode==="register"?"Create account":"Sign in"}</button><div className="auth-switch">{authMode==="register"?"Already have an account?":"New to FlowBot Social?"} <button onClick={()=>{setAuthMode(authMode==="register"?"login":"register");setAuthError("");}}>{authMode==="register"?"Sign in":"Create account"}</button></div><div className="auth-legal">Independent FlowBot Social workspace. Your data is stored separately from FlowBot.</div></>}</div></div>;

  const renderOverview=()=> <><div className="metrics">
    <div className="metric"><div className="metric-label">Total posts <FileText size={15}/></div><div className="metric-value">{posts.length.toString().padStart(2,"0")}</div><div className="metric-foot">In this workspace</div></div>
    <div className="metric"><div className="metric-label">Scheduled <Clock3 size={15}/></div><div className="metric-value">{scheduled.toString().padStart(2,"0")}</div><div className="metric-foot">In your queue</div></div>
    <div className="metric"><div className="metric-label">Published <Send size={15}/></div><div className="metric-value">{published.toString().padStart(2,"0")}</div><div className="metric-foot">Marked as published</div></div>
    <div className="metric"><div className="metric-label">Connected channels <Link2 size={15}/></div><div className="metric-value">{connected.toString().padStart(2,"0")}</div><div className="metric-foot">Live OAuth connections only</div></div>
  </div><div className="dashboard-grid">
    <div className="panel"><div className="panel-head"><div><div className="panel-title">Recent posts</div><div className="panel-note">Drafts, scheduled content and publishing activity</div></div><button className="btn" onClick={()=>setActive("posts")}>View all</button></div>
      {posts.slice(0,6).map(p=><div className="post-row" key={p.id}><div className="post-icon">{channelIcon(p.channel)}</div><div className="post-copy"><strong>{p.body.slice(0,86)}{p.body.length>86?"…":""}</strong><span>{p.channel} · {p.scheduledAt?dateLabel(p.scheduledAt):"No schedule"}</span></div><span className={"status "+p.status.toLowerCase().replaceAll(" ","-")}>{p.status}</span></div>)}
      {!posts.length&&<div className="empty">No posts yet. Create your first post.</div>}
    </div><div className="panel"><div className="panel-head"><div><div className="panel-title">Social channels</div><div className="panel-note">Publishing destinations</div></div><button className="btn" onClick={()=>setActive("channels")}>Manage</button></div>
      <div className="channel-list">{channels.slice(0,5).map(c=><div className="channel" key={c.id}><div className="channel-logo">{channelIcon(c.name)}</div><div className="channel-info"><strong>{c.name}</strong><span>{c.handle}</span></div><span className={c.connected?"connected":"not-connected"}>{c.connected?"Connected":"Not connected"}</span></div>)}</div>
      <button className="btn" style={{width:"100%",justifyContent:"center",marginTop:18}} onClick={()=>setActive("channels")}><Plus size={14}/> Manage channels</button>
    </div></div><div className="quick-actions">
      <button className="quick" onClick={()=>setComposer(true)}><Plus size={17}/><strong>Create a post</strong><span>Write content and prepare it for your channels.</span></button>
      <button className="quick" onClick={()=>setActive("calendar")}><CalendarDays size={17}/><strong>Plan your calendar</strong><span>Review scheduled content across the month.</span></button>
      <button className="quick" onClick={()=>setActive("ai")}><Sparkles size={17}/><strong>Write with AI</strong><span>Start a caption or platform-specific draft.</span></button>
    </div></>;

  const renderPosts=()=> <div className="panel"><div className="panel-head"><div><div className="panel-title">{active==="approvals"?"Approval inbox":"All posts"}</div><div className="panel-note">{active==="approvals"?"Review content before it is ready to publish.":"Manage drafts, scheduled posts and published content."}</div></div><button className="btn primary" onClick={()=>setComposer(true)}><Plus size={14}/> Create post</button></div>
    <div className="toolbar"><div className="searchbox"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search posts or channels"/></div><span className="panel-note">{filteredPosts.length} posts</span></div>
    {filteredPosts.map(p=><div className="post-row post-row-large" key={p.id}><div className="post-icon">{channelIcon(p.channel)}</div><div className="post-copy"><strong>{p.body}</strong><span>{p.channel} · {p.scheduledAt?dateLabel(p.scheduledAt):"No schedule"}{p.campaign?" · "+p.campaign:""}</span></div><span className={"status "+p.status.toLowerCase().replaceAll(" ","-")}>{p.status}</span><div className="row-actions">
      {p.status==="Draft"&&<button className="btn small" onClick={()=>requestApproval(p.id)}>Request review</button>}
      {p.status==="Needs approval"&&<button className="btn small" onClick={()=>changeStatus(p.id,"Draft")}>Return to draft</button>}
      {p.status==="Scheduled"&&<button className="btn small" onClick={()=>changeStatus(p.id,"Published")}>Mark published manually</button>}
      <button className="icon-btn danger" aria-label="Delete post" onClick={()=>deletePost(p.id)}><Trash2 size={15}/></button>
    </div></div>)}
    {!filteredPosts.length&&<div className="empty">No matching posts found.</div>}
  </div>;

  async function requestApproval(postId:string){
    try{const response=await fetch("/api/approvals",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,postId})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not request approval.");setApprovalItems(current=>[data.approval,...current.filter(x=>x.id!==data.approval.id)]);setPosts(current=>current.map(p=>p.id===postId?{...p,status:"Needs approval"}:p));toast("Approval requested.");}catch(error){toast(error instanceof Error?error.message:"Approval request failed.");}
  }
  async function addApprovalComment(id:string){
    const body=approvalNotes[id]?.trim();if(!body)return;
    try{const response=await fetch("/api/approvals/"+id+"/comments",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not add review comment.");setApprovalItems(current=>current.map(item=>item.id===id?{...item,comments:[...(item.comments??[]),data.comment]}:item));setApprovalNotes(current=>({...current,[id]:""}));toast("Review comment added.");}catch(error){toast(error instanceof Error?error.message:"Review comment failed.");}
  }
  async function decideApproval(id:string,decision:"APPROVED"|"REJECTED"){
    try{const response=await fetch("/api/approvals/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({decision})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not update approval.");setApprovalItems(current=>current.map(x=>x.id===id?{...x,...data.approval}:x));setPosts(current=>current.map(p=>p.id===data.approval.postId?{...p,status:"Draft"}:p));toast("Approval "+decision.toLowerCase()+".");}catch(error){toast(error instanceof Error?error.message:"Approval update failed.");}
  }
  async function replyToComment(id:string){
    const body=replyDrafts[id]?.trim();if(!body)return;
    try{const response=await fetch("/api/inbox/"+id+"/reply",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Reply failed.");setReplyDrafts(current=>({...current,[id]:""}));setInboxItems(current=>current.map(x=>x.id===id?{...x,status:"RESOLVED"}:x));toast("Reply sent.");}catch(error){toast(error instanceof Error?error.message:"Reply failed.");}
  }
  async function updateInbox(id:string,status:"OPEN"|"IN_PROGRESS"|"RESOLVED"){
    try{const response=await fetch("/api/inbox/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({status})});if(!response.ok)throw new Error("Could not update comment.");setInboxItems(current=>current.map(x=>x.id===id?{...x,status}:x));}catch(error){toast(error instanceof Error?error.message:"Inbox update failed.");}
  }
  async function createAutomation(){
    if(!workspaceId||!automationName.trim())return;
    const connectedIds=channels.filter(channel=>channel.connected&&channel.id.length>20).map(channel=>channel.id);
    if(automationType==="EVERGREEN"&&(!evergreenPostId||!connectedIds.length)){toast("Choose a source post and connect at least one channel.");return;}
    const includeKeywords=automationInclude.split(",").map(value=>value.trim()).filter(Boolean);
    const excludeKeywords=automationExclude.split(",").map(value=>value.trim()).filter(Boolean);
    const config=automationType==="EVERGREEN"?{postIds:[evergreenPostId],channelIds:connectedIds,intervalHours:24,conditions:{includeKeywords,excludeKeywords,minTextLength:Number(automationMinLength)||0,requireMedia:automationRequireMedia,maxPostsPerRun:5}}:{createDrafts:true,includeKeywords,excludeKeywords,allowedDomains:automationDomains.split(",").map(value=>value.trim()).filter(Boolean),minSummaryLength:Number(automationMinLength)||0};
    try{const response=await fetch("/api/automations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,name:automationName,type:automationType,config,enabled:true})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not create automation.");setAutomationItems(current=>[data.automation,...current]);toast("RSS automation created.");}catch(error){toast(error instanceof Error?error.message:"Automation creation failed.");}
  }
  async function addRssFeed(){
    if(!workspaceId||!rssUrl.trim())return;
    try{const response=await fetch("/api/rss",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({workspaceId,url:rssUrl,automationId:automationItems.find(item=>item.type==="RSS")?.id})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not add feed.");setRssFeeds(current=>[data.feed,...current]);setRssUrl("");toast("RSS feed added.");}catch(error){toast(error instanceof Error?error.message:"RSS feed could not be added.");}
  }
  const renderApprovals=()=> <div className="panel"><div className="panel-title">Approval workflow</div><div className="panel-note">Posts submitted for review. Only workspace owners, admins and approvers can decide.</div>{approvalItems.map(item=><div className="post-row post-row-large" key={item.id}><div className="post-copy"><strong>{item.post?.title||item.post?.body||"Untitled post"}</strong><span>Requested by {item.requestedBy?.name||item.requestedBy?.email} · {new Date(item.createdAt).toLocaleString()}</span></div><span className="status">{item.status}</span>{(item.comments??[]).map((comment:any)=><span className="panel-note" key={comment.id}>{comment.author?.name||comment.author?.email}: {comment.body}</span>)}<input className="field" value={approvalNotes[item.id]??""} onChange={e=>setApprovalNotes(current=>({...current,[item.id]:e.target.value}))} placeholder="Add review note"/><button className="btn small" onClick={()=>addApprovalComment(item.id)}>Add comment</button>{item.status==="PENDING"&&<div className="row-actions"><button className="btn small" onClick={()=>decideApproval(item.id,"APPROVED")}>Approve</button><button className="btn small" onClick={()=>decideApproval(item.id,"REJECTED")}>Reject</button></div>}</div>)}{!approvalItems.length&&<div className="empty">No approval requests yet. Submit a draft for review from Posts.</div>}</div>;
  const renderInbox=()=> <div className="panel"><div className="panel-title">Unified social inbox</div><div className="panel-note">Comments synced from connected social providers appear here. Replies require provider-specific permissions.</div>{inboxItems.map(item=><div className="post-row post-row-large" key={item.id}><div className="post-copy"><strong>{item.authorName} · {item.channel?.name}</strong><span>{item.body}</span><span>{new Date(item.publishedAt).toLocaleString()}</span><input className="field" value={replyDrafts[item.id]??""} onChange={e=>setReplyDrafts(current=>({...current,[item.id]:e.target.value}))} placeholder="Write a reply..."/></div><span className="status">{item.status}</span><div className="row-actions"><button className="btn small" onClick={()=>replyToComment(item.id)}>Reply</button><button className="btn small" onClick={()=>updateInbox(item.id,"IN_PROGRESS")}>In progress</button><button className="btn small" onClick={()=>updateInbox(item.id,"RESOLVED")}>Resolve</button></div></div>)}{!inboxItems.length&&<div className="empty">No comments synced yet. Connect a provider and enable comment ingestion.</div>}</div>;
  const renderAutomations=()=> <div className="panel"><div className="panel-title">RSS and evergreen automations</div><div className="panel-note">Create RSS automation rules and register feed sources. New feed items are designed to enter the draft/review queue before publishing.</div><div className="toolbar"><input className="field" value={automationName} onChange={e=>setAutomationName(e.target.value)} placeholder="Automation name"/><select className="field" value={automationType} onChange={e=>setAutomationType(e.target.value as "RSS"|"EVERGREEN")}><option value="RSS">RSS to drafts</option><option value="EVERGREEN">Evergreen queue</option></select><button className="btn primary" onClick={createAutomation}>Create automation</button></div>
    <div className="automation-conditions"><label className="field-label">Include keywords (comma-separated; any match)</label><input className="field" value={automationInclude} onChange={e=>setAutomationInclude(e.target.value)} placeholder="product launch, AI, startup"/><label className="field-label">Exclude keywords (comma-separated)</label><input className="field" value={automationExclude} onChange={e=>setAutomationExclude(e.target.value)} placeholder="sponsored, press release"/>{automationType==="RSS"&&<><label className="field-label">Allowed source domains (optional)</label><input className="field" value={automationDomains} onChange={e=>setAutomationDomains(e.target.value)} placeholder="example.com, newsroom.example.org"/></>}<label className="field-label">{automationType==="RSS"?"Minimum summary characters":"Minimum post characters"}</label><input className="field" type="number" min="0" max="10000" value={automationMinLength} onChange={e=>setAutomationMinLength(e.target.value)}/>{automationType==="EVERGREEN"&&<label className="checkbox-row"><input type="checkbox" checked={automationRequireMedia} onChange={e=>setAutomationRequireMedia(e.target.checked)}/> Only recycle posts that include media</label>}</div>{automationType==="EVERGREEN"&&<><label className="field-label">Source post</label><select className="field" value={evergreenPostId} onChange={e=>setEvergreenPostId(e.target.value)}><option value="">Choose a post to recycle every 24 hours</option>{posts.filter(post=>post.id.length>20).map(post=><option key={post.id} value={post.id}>{post.body.slice(0,90)}</option>)}</select></>}{automationItems.map(item=><div className="channel-row" key={item.id}><div className="channel-info"><strong>{item.name}</strong><span>{item.type} · {item.enabled?"Enabled":"Paused"}</span></div></div>)}<div className="divider"/><label className="field-label">RSS feed URL</label><div className="toolbar"><input className="field" value={rssUrl} onChange={e=>setRssUrl(e.target.value)} placeholder="https://example.com/feed.xml"/><button className="btn" onClick={addRssFeed}>Add feed</button></div>{rssFeeds.map(feed=><div className="channel-row" key={feed.id}><div className="channel-info"><strong>{feed.url}</strong><span>{feed.enabled?"Enabled":"Paused"}</span></div></div>)}</div>;
  const renderCalendar=()=> <div className="panel"><div className="panel-head"><div><div className="panel-title">Publishing calendar</div><div className="panel-note">Your planned content by date</div></div><div className="calendar-controls"><button className="icon-btn" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft size={17}/></button><strong>{month.toLocaleDateString([],{month:"long",year:"numeric"})}</strong><button className="icon-btn" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight size={17}/></button><button className="btn small" onClick={()=>setMonth(new Date(new Date().getFullYear(),new Date().getMonth(),1))}>Today</button></div></div>
    <div className="calendar-grid">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div className="calendar-weekday" key={d}>{d}</div>)}{monthDays.map((d,i)=><div className={"calendar-day "+(!isSameMonth(d)?"muted-day":"")} key={i}><span>{d.getDate()}</span>{postsForDay(d).slice(0,2).map(p=><button className="calendar-event" key={p.id} title={p.body} onClick={()=>{setActive("posts");setQuery(p.body.slice(0,20));}}>{p.channel}: {p.body.slice(0,22)}</button>)}</div>)}</div>
  </div>;

  const renderMedia=()=> <div className="panel"><div className="panel-head"><div><div className="panel-title">Media library</div><div className="panel-note">Keep creative assets together. Demo storage is limited to your workspace storage.</div></div><label className="btn primary upload-btn"><Upload size={14}/> Upload files<input type="file" accept="image/*,video/*" multiple onChange={uploadFiles}/></label></div>
    <div className="media-grid">{assets.map(a=><div className="media-card" key={a.id}><div className="media-preview">{a.type.startsWith("image/")?<img src={a.dataUrl} alt={a.name}/>:<video src={a.dataUrl} controls/>}</div><div className="media-meta"><strong title={a.name}>{a.name}</strong><span>{fmtSize(a.size)}</span></div><button className="icon-btn danger" onClick={()=>deleteAsset(a.id)}><Trash2 size={14}/></button></div>)}</div>
    {!assets.length&&<div className="empty"><ImageIcon size={28}/><p>Your media library is empty.</p><span>Upload supported images and videos up to 100 MB.</span></div>}
  </div>;

  const renderCampaigns=()=> <div className="panel"><div className="panel-head"><div><div className="panel-title">Campaigns</div><div className="panel-note">Group posts around launches, promotions and content themes.</div></div><button className="btn primary" onClick={()=>setCampaignModal(true)}><Plus size={14}/> New campaign</button></div>
    {campaigns.map(c=><div className="campaign-row" key={c.id}><div className="campaign-dot" style={{background:c.color}}/><div className="post-copy"><strong>{c.name}</strong><span>{c.goal} · Started {c.start}</span></div><span className="status">{posts.filter(p=>p.campaign===c.name).length} posts</span><button className="icon-btn danger" onClick={()=>deleteCampaign(c.id)}><Trash2 size={15}/></button></div>)}
    {!campaigns.length&&<div className="empty">No campaigns yet. Create one to organize your content.</div>}
  </div>;

  const renderChannels=()=> <div className="panel"><div className="panel-head"><div><div className="panel-title">Social accounts</div><div className="panel-note">Connect official social accounts through provider OAuth.</div></div><div className="row-actions"><button className="btn" onClick={verifyConnectedProviders}>Verify connected accounts</button><button className="btn primary" onClick={()=>setChannelModal(true)}><Plus size={14}/> Add manual profile</button></div></div>
    {channels.map(c=><div className="channel-row" key={c.id}><div className="channel-logo">{channelIcon(c.name)}</div><div className="channel-info"><strong>{c.name}</strong><span>{c.handle}</span></div><span className={c.connected?"connected":"not-connected"}>{c.connected?"Connected":"Not connected"}</span><button className="btn small" onClick={()=>{if(!workspaceId){toast("Workspace is loading.");return;}const provider=c.name==="X"?"x":(["Facebook","Instagram"].includes(c.name)?"meta":c.name==="LinkedIn"?"linkedin":c.name==="TikTok"?"tiktok":c.name==="YouTube"?"youtube":c.name==="Threads"?"threads":null);if(provider)window.location.href="/api/oauth/"+provider+"/start?workspaceId="+encodeURIComponent(workspaceId);else toast("OAuth for "+c.name+" is not available yet.");}}>Connect</button><button className="icon-btn danger" onClick={()=>deleteChannel(c.id)}><Trash2 size={15}/></button></div>)}
    <div className="integration-note"><strong>Connection requirements</strong><p>Meta OAuth discovers Facebook Pages and linked Instagram professional accounts. Facebook, LinkedIn, Threads, Instagram image, TikTok URL-pull and YouTube resumable upload adapters are available in the worker. Provider app review, granted scopes, media URL requirements and live-account testing still apply.</p></div>
  </div>;

  const renderAnalytics=()=> <div className="panel"><div className="panel-title">Platform analytics</div><div className="panel-note">Metrics are sourced from provider API syncs, not estimated from local post statuses.</div><div className="metrics">{["followers","impressions","reach","likes","comments","shares","clicks"].map(key=><div className="metric" key={key}><div className="metric-label">{key}</div><div className="metric-value">{Number(analyticsData?.totals?.[key]??0).toLocaleString()}</div></div>)}</div>{analyticsData?.metrics?.length?<div className="panel-note">{analyticsData.metrics.length} metric snapshots received from {analyticsData.channels?.length??0} connected channels.</div>:<div className="empty">No platform analytics have synced yet. Grant analytics permissions and enable provider sync jobs.</div>}</div>;

    const renderAI=()=> <div className="panel ai-panel"><div className="ai-heading"><div className="ai-icon"><WandSparkles size={22}/></div><div><div className="panel-title">AI content studio</div><div className="panel-note">Turn a topic into a first-draft social post.</div></div></div><label className="field-label">What do you want to communicate?</label><textarea className="field ai-prompt" value={aiPrompt} onChange={e=>setAiPrompt(e.target.value)} placeholder="Example: Announce our new AI-powered social media scheduler for small businesses."/><label className="field-label">Target platform</label><select className="field" value={channel} onChange={e=>setChannel(e.target.value)}>{channels.map(c=><option key={c.id}>{c.name}</option>)}</select><button className="btn primary" style={{marginTop:14}} onClick={generateDraft}><Sparkles size={14}/> Generate draft</button>{aiResult&&<div className="ai-result"><div className="panel-head"><strong>Draft suggestion</strong><button className="btn small" onClick={()=>{setBody(aiResult);setComposer(true);}}>Use in composer</button></div><p>{aiResult}</p></div>}<div className="integration-note"><strong>Current mode</strong><p>AI drafts use your configured OpenAI-compatible gateway. Set AI_GATEWAY_URL, AI_GATEWAY_API_KEY and AI_MODEL on the server.</p></div></div>;

  const renderPlaceholder=(heading:string,desc:string)=> <div className="panel"><div className="panel-title">{heading}</div><p className="panel-note">{desc}</p><div className="empty">This module is scaffolded for the next integration milestone.</div></div>;

  return <div className="shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">F</div>flowbot <span style={{fontWeight:500,color:"#7d8493"}}>social</span></div>
      <div className="workspace-switch"><div className="workspace-avatar">F</div><div style={{flex:1}}><strong style={{fontSize:12,display:"block"}}>FlowBot workspace</strong><span style={{fontSize:10,color:"#858b99"}}>Standalone workspace</span></div><ChevronDown size={15}/></div>
      {navGroups.map(group=><div key={group.label}><div className="nav-label">{group.label}</div><div className="nav">{group.items.map(([label,key])=><button key={key} className={active===key?"active":""} onClick={()=>{setActive(key);setQuery("");}}>{key==="overview"?<LayoutDashboard size={16}/>:key==="calendar"?<CalendarDays size={16}/>:key==="posts"?<FileText size={16}/>:key==="media"?<ImageIcon size={16}/>:key==="campaigns"?<CalendarClock size={16}/>:key==="analytics"?<BarChart3 size={16}/>:key==="channels"?<Link2 size={16}/>:key==="approvals"?<Check size={16}/>:key==="automations"?<Activity size={16}/>:key==="ai"?<Sparkles size={16}/>:key==="team"?<Users size={16}/>:<Settings size={16}/>} {label}</button>)}</div></div>)}
      <div className="sidebar-bottom"><div className="nav"><button onClick={()=>toast("Help documentation is being prepared.")}><HelpCircle size={16}/>Help centre</button></div><div style={{display:"flex",alignItems:"center",gap:10,padding:"14px 10px 0"}}><div className="avatar">FB</div><div><strong style={{fontSize:11,display:"block"}}>Workspace owner</strong><span style={{fontSize:10,color:"#858b99"}}>Local demo workspace</span></div></div></div>
    </aside>
    <main className="main"><header className="topbar"><div className="breadcrumb">Workspace <span style={{margin:"0 8px",color:"#c4c7ce"}}>/</span><strong style={{color:"#333b4b"}}>{title}</strong></div><div className="top-actions"><button className="btn hide-mobile" onClick={()=>setActive("team")}><Users size={14}/> Team</button><button className="btn primary" onClick={()=>{setSelectedChannelIds(channels.filter(c=>c.connected&&c.id.length>20).map(c=>c.id));setTargetCopy({});setComposer(true);}}><Plus size={15}/> Create post</button><button className="btn hide-mobile" onClick={signOut}>Sign out</button><div className="avatar">FB</div></div></header>
      <section className="content"><div className="page-head"><div><h1>{active==="overview"?"Good morning.":title}</h1><div className="sub">Plan, create and manage your social media workflow in one workspace.</div></div>{active==="overview"&&<button className="btn" onClick={()=>setActive("calendar")}><CalendarDays size={14}/> Open calendar</button>}</div>
        {active==="overview"&&renderOverview()}
        {active==="posts"&&renderPosts()}
        {active==="approvals"&&renderApprovals()}
        {active==="notifications"&&<div className="panel"><div className="panel-head"><div><div className="panel-title">Notifications</div><div className="panel-note">Approval requests and decisions for this workspace.</div></div><button className="btn" onClick={markNotificationsRead}>Mark all read</button></div>{notificationItems.map(item=><div className="post-row" key={item.id}><div className="post-copy"><strong>{item.title}</strong><span>{item.body}</span><span>{new Date(item.createdAt).toLocaleString()}</span></div><span className="status">{item.readAt?"Read":"Unread"}</span></div>)}{!notificationItems.length&&<div className="empty">No notifications yet.</div>}</div>}
        {active==="inbox"&&renderInbox()}
        {active==="calendar"&&renderCalendar()}
        {active==="media"&&renderMedia()}
        {active==="campaigns"&&renderCampaigns()}
        {active==="channels"&&renderChannels()}
        {active==="analytics"&&renderAnalytics()}
        {active==="ai"&&renderAI()}
        {active==="automations"&&renderAutomations()}
        {active==="team"&&<div className="panel"><div className="panel-head"><div><div className="panel-title">Team workspace</div><div className="panel-note">Invite collaborators and review workspace roles.</div></div></div><div className="toolbar"><div className="searchbox"><Users size={15}/><input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="teammate@company.com"/></div><button className="btn primary" onClick={inviteMember}>Create invite link</button></div>{inviteUrl&&<div className="integration-note"><strong>Invitation link</strong><p>{inviteUrl}</p><button className="btn small" onClick={()=>navigator.clipboard.writeText(inviteUrl).then(()=>toast("Invite link copied."))}>Copy invite link</button></div>}{teamMembers.map(m=><div className="channel-row" key={m.id}><div className="avatar">{(m.user.name||m.user.email).slice(0,2).toUpperCase()}</div><div className="channel-info"><strong>{m.user.name||m.user.email}</strong><span>{m.user.email}</span></div><span className="status">{m.role}</span></div>)}</div>}
        {active==="settings"&&renderPlaceholder("Workspace settings","Manage workspace profile, timezone, security, integrations and billing.")}
        {notice&&<div className="notice">{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
      </section>
    </main>
    {composer&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setComposer(false);}}><div className="modal"><div className="modal-top"><div><h2>Create a post</h2><div className="sub">Write content and save it as a draft or schedule it.</div></div><button className="icon-btn" onClick={()=>setComposer(false)}><X size={17}/></button></div>
      <label className="field-label">Social channels</label>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:8,marginBottom:14}}>
        {channels.filter(c=>c.connected&&c.id.length>20).map(c=><label key={c.id} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 12px",border:"1px solid #e5e7eb",borderRadius:10,cursor:"pointer"}}><input type="checkbox" checked={selectedChannelIds.includes(c.id)} onChange={e=>setSelectedChannelIds(current=>e.target.checked?[...current,c.id]:current.filter(id=>id!==c.id))}/><span>{c.name} · {c.handle}</span></label>)}
        {!channels.some(c=>c.connected&&c.id.length>20)&&<div className="integration-note">No authenticated social accounts yet. Connect accounts in Social channels first.</div>}
      </div>
      <label className="field-label">Post content (default for selected channels)</label><textarea className="field" placeholder="What would you like to share?" value={body} onChange={e=>setBody(e.target.value)}/><div className="char-count">{body.length} characters</div>
      {selectedChannelIds.length>1&&<div style={{margin:"12px 0",padding:12,border:"1px solid #e5e7eb",borderRadius:12}}><label className="field-label">Platform-specific copy (optional)</label><div className="sub" style={{marginBottom:10}}>Leave a channel blank to use the shared post content above.</div>{channels.filter(c=>selectedChannelIds.includes(c.id)).map(c=><div key={c.id} style={{marginBottom:10}}><label className="field-label">{c.name} · custom caption</label><textarea className="field" rows={2} value={targetCopy[c.id]??""} onChange={e=>setTargetCopy(current=>({...current,[c.id]:e.target.value}))} placeholder="Use shared content unless you add a custom caption."/></div>)}</div>}
      <label className="field-label">Public media URLs (one per line or comma-separated; Instagram supports up to 10 images or one Reel video)</label><textarea className="field" rows={3} value={mediaUrl} onChange={e=>setMediaUrl(e.target.value)} placeholder={"https://cdn.example.com/image-1.jpg\\nhttps://cdn.example.com/image-2.jpg"}/><label className="field-label">Campaign (optional)</label><select className="field" value={campaign} onChange={e=>setCampaign(e.target.value)}><option value="">No campaign</option>{campaigns.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <label className="field-label">Schedule date and time</label><input className="field" type="datetime-local" min={new Date().toISOString().slice(0,16)} value={scheduledAt} onChange={e=>setScheduledAt(e.target.value)}/>
      <div className="modal-footer"><span className="sub">Scheduled queue · provider support required</span><div style={{display:"flex",gap:8}}><button className="btn" onClick={()=>savePost("Draft")}>Save draft</button><button className="btn primary" onClick={()=>savePost("Scheduled")}><Clock3 size={14}/> Schedule</button></div></div>
    </div></div>}
    {campaignModal&&<div className="modal-backdrop"><div className="modal"><div className="modal-top"><h2>New campaign</h2><button className="icon-btn" onClick={()=>setCampaignModal(false)}><X size={17}/></button></div><label className="field-label">Campaign name</label><input className="field" value={campaignName} onChange={e=>setCampaignName(e.target.value)} placeholder="e.g. Product launch Q1"/><label className="field-label">Primary goal</label><select className="field" value={campaignGoal} onChange={e=>setCampaignGoal(e.target.value)}>{["Brand awareness","Engagement","Lead generation","Product launch","Traffic","Community"].map(g=><option key={g}>{g}</option>)}</select><div className="modal-footer"><span className="sub">Organize related posts together.</span><button className="btn primary" onClick={createCampaign}>Create campaign</button></div></div></div>}
    {channelModal&&<div className="modal-backdrop"><div className="modal"><div className="modal-top"><h2>Add social profile</h2><button className="icon-btn" onClick={()=>setChannelModal(false)}><X size={17}/></button></div><label className="field-label">Platform</label><select className="field" value={channelName} onChange={e=>setChannelName(e.target.value)}>{channelsSeed.map(c=><option key={c.id}>{c.name}</option>)}</select><label className="field-label">Account handle or page name</label><input className="field" value={channelHandle} onChange={e=>setChannelHandle(e.target.value)} placeholder="@yourbrand or Page name"/><div className="modal-footer"><span className="sub">This does not authenticate the account.</span><button className="btn primary" onClick={addChannel}>Add profile</button></div></div></div>}
  </div>;
}
