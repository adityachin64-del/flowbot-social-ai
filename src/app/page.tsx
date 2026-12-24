"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, CalendarDays, Check, ChevronDown, Clock3, FileText, HelpCircle, Image, Instagram, LayoutDashboard, Link2, MessageSquareText, Plus, Send, Settings, Sparkles, Users, Video, X } from "lucide-react";

type Post = { id: string; body: string; channel: string; status: "Draft" | "Scheduled" | "Published"; date: string; createdAt: number };
const initialPosts: Post[] = [
  { id: "p1", body: "A simple workflow can save hours every week. Here's how we're rethinking social media operations.", channel: "Instagram", status: "Scheduled", date: "Today · 5:30 PM", createdAt: Date.now() - 1000 },
  { id: "p2", body: "Your next campaign deserves a better plan. Build, review and publish from one workspace.", channel: "LinkedIn", status: "Draft", date: "Not scheduled", createdAt: Date.now() - 2000 },
  { id: "p3", body: "Behind every great launch is a consistent story. What are you building this week?", channel: "X", status: "Published", date: "Yesterday · 11:00 AM", createdAt: Date.now() - 3000 }
];
const channelInfo = [{name:"Instagram",handle:"@flowbot",letter:"◎"},{name:"LinkedIn",handle:"FlowBot",letter:"in"},{name:"Facebook",handle:"FlowBot",letter:"f"},{name:"X",handle:"@flowbot",letter:"𝕏"}];

export default function Home() {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [composer, setComposer] = useState(false);
  const [body, setBody] = useState("");
  const [channel, setChannel] = useState("Instagram");
  const [schedule, setSchedule] = useState("");
  const [active, setActive] = useState("Overview");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try { const saved = localStorage.getItem("flowbot-social-posts"); if (saved) setPosts(JSON.parse(saved)); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem("flowbot-social-posts", JSON.stringify(posts)); } catch {} }, [posts]);
  const scheduled = useMemo(() => posts.filter(p => p.status === "Scheduled").length, [posts]);
  const published = useMemo(() => posts.filter(p => p.status === "Published").length, [posts]);
  function savePost(status: Post["status"]) {
    if (!body.trim()) { setNotice("Add some content before saving."); return; }
    const date = schedule ? new Date(schedule).toLocaleString() : status === "Scheduled" ? "Today · 5:30 PM" : "Not scheduled";
    setPosts(current => [{ id: crypto.randomUUID(), body: body.trim(), channel, status, date, createdAt: Date.now() }, ...current]);
    setBody(""); setSchedule(""); setComposer(false); setNotice(status === "Scheduled" ? "Post added to your local schedule." : "Draft saved in this browser.");
    window.setTimeout(() => setNotice(""), 3500);
  }
  const nav = [{label:"WORKSPACE",items:[["Overview",LayoutDashboard],["Calendar",CalendarDays],["Posts",FileText],["Media library",Image],["Analytics",BarChart3]] as const},{label:"MANAGE",items:[["Social channels",Link2],["Team",Users],["Automations",Activity]] as const},{label:"PREFERENCES",items:[["AI assistant",Sparkles],["Settings",Settings]] as const}];
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">F</div>flowbot <span style={{fontWeight:500,color:"#7d8493"}}>social</span></div>
      <div className="workspace-switch"><div className="workspace-avatar">F</div><div style={{flex:1}}><strong style={{fontSize:12,display:"block"}}>FlowBot workspace</strong><span style={{fontSize:10,color:"#858b99"}}>Free workspace</span></div><ChevronDown size={15}/></div>
      {nav.map(group=><div key={group.label}><div className="nav-label">{group.label}</div><div className="nav">{group.items.map(([label,Icon])=><button key={label} className={active===label?"active":""} onClick={()=>{setActive(label);if(label!=="Overview")setNotice(label+" module is being built in the next milestone.");}}><Icon size={16}/>{label}</button>)}</div></div>)}
      <div className="sidebar-bottom"><div className="nav"><button onClick={()=>setNotice("Help centre is coming soon.")}><HelpCircle size={16}/>Help centre</button></div><div style={{display:"flex",alignItems:"center",gap:10,padding:"14px 10px 0"}}><div className="avatar">FB</div><div><strong style={{fontSize:11,display:"block"}}>Workspace owner</strong><span style={{fontSize:10,color:"#858b99"}}>owner@flowbot.ai</span></div></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumb">Workspace <span style={{margin:"0 8px",color:"#c4c7ce"}}>/</span><strong style={{color:"#333b4b"}}>{active}</strong></div><div className="top-actions"><button className="btn hide-mobile" onClick={()=>setNotice("Invite flow will be enabled with team authentication.")}><Users size={14}/> Invite team</button><button className="btn primary" onClick={()=>setComposer(true)}><Plus size={15}/> Create post</button><div className="avatar">FB</div></div></header>
      <section className="content">
        <div className="page-head"><div><h1>{active==="Overview"?"Good morning.":active}</h1><div className="sub">Your social media activity, content and publishing workflow in one place.</div></div><button className="btn" onClick={()=>setNotice("Workspace timezone: Asia/Kolkata")}><CalendarDays size={14}/> This week <ChevronDown size={13}/></button></div>
        <div className="metrics">
          <div className="metric"><div className="metric-label">Total posts <FileText size={15}/></div><div className="metric-value">{posts.length.toString().padStart(2,"0")}</div><div className="metric-foot">Across your workspace</div></div>
          <div className="metric"><div className="metric-label">Scheduled <Clock3 size={15}/></div><div className="metric-value">{scheduled.toString().padStart(2,"0")}</div><div className="metric-foot">Waiting to be published</div></div>
          <div className="metric"><div className="metric-label">Published <Send size={15}/></div><div className="metric-value">{published.toString().padStart(2,"0")}</div><div className="metric-foot">Successful posts</div></div>
          <div className="metric"><div className="metric-label">Connected channels <Link2 size={15}/></div><div className="metric-value">04</div><div className="metric-foot">Demo connections · not live</div></div>
        </div>
        <div className="dashboard-grid">
          <div className="panel"><div className="panel-head"><div><div className="panel-title">Recent posts</div><div className="panel-note" style={{marginTop:4}}>Track drafts, scheduled content and publishing activity</div></div><button className="btn" onClick={()=>setActive("Posts")}>View all</button></div>
            {posts.slice(0,5).map(post=><div className="post-row" key={post.id}><div className="post-icon">{post.channel==="Instagram"?<Instagram size={17}/>:post.channel==="LinkedIn"?<span style={{fontWeight:800,fontSize:12}}>in</span>:<MessageSquareText size={16}/>}</div><div className="post-copy"><strong>{post.body.slice(0,88)}{post.body.length>88?"…":""}</strong><span>{post.channel} · {post.date}</span></div><span className={"status "+post.status.toLowerCase()}>{post.status}</span></div>)}
            {!posts.length&&<div className="empty">No posts yet. Create your first post to get started.</div>}
          </div>
          <div className="panel"><div className="panel-head"><div><div className="panel-title">Social channels</div><div className="panel-note" style={{marginTop:4}}>Your connected publishing destinations</div></div><button className="btn" onClick={()=>{setActive("Social channels");setNotice("Connectors will be activated after OAuth credentials are configured.");}}>Manage</button></div>
            <div className="channel-list">{channelInfo.map(c=><div className="channel" key={c.name}><div className="channel-logo">{c.letter}</div><div className="channel-info"><strong>{c.name}</strong><span>{c.handle}</span></div><span className="connected">Demo</span></div>)}</div>
            <button className="btn" style={{width:"100%",justifyContent:"center",marginTop:18}} onClick={()=>{setActive("Social channels");setNotice("Real account connection requires provider OAuth setup.");}}><Plus size={14}/> Connect a channel</button>
          </div>
        </div>
        <div className="quick-actions"><button className="quick" onClick={()=>setComposer(true)}><Plus size={17}/><strong>Create a post</strong><span>Write once and prepare content for each channel.</span></button><button className="quick" onClick={()=>setActive("Calendar")}><CalendarDays size={17}/><strong>Plan your calendar</strong><span>See upcoming content and publishing slots.</span></button><button className="quick" onClick={()=>setActive("AI assistant")}><Sparkles size={17}/><strong>Write with AI</strong><span>Generate captions, hooks and platform variants.</span></button></div>
        {notice&&<div style={{marginTop:17,padding:"11px 14px",background:"#f0efff",color:"#5145c5",borderRadius:9,fontSize:12,display:"flex",justifyContent:"space-between"}}>{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
      </section>
    </main>
    {composer&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setComposer(false);}}><div className="modal"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><h2>Create a post</h2><div className="sub">Prepare content for your social channels.</div></div><button className="btn" onClick={()=>setComposer(false)}><X size={15}/></button></div>
      <label className="field-label">Social channel</label><select className="field" value={channel} onChange={e=>setChannel(e.target.value)}>{channelInfo.map(c=><option key={c.name}>{c.name}</option>)}</select>
      <label className="field-label">Post content</label><textarea className="field" placeholder="What would you like to share?" value={body} onChange={e=>setBody(e.target.value)}/><div style={{fontSize:10,color:"#858b99",textAlign:"right",marginTop:5}}>{body.length} characters</div>
      <label className="field-label">Schedule date and time (optional)</label><input className="field" type="datetime-local" value={schedule} onChange={e=>setSchedule(e.target.value)}/>
      <div className="modal-footer"><span className="sub">Saved locally in this browser for now.</span><div style={{display:"flex",gap:8}}><button className="btn" onClick={()=>savePost("Draft")}>Save draft</button><button className="btn primary" onClick={()=>savePost("Scheduled")}><Check size={14}/> {schedule?"Schedule post":"Add to queue"}</button></div></div>
    </div></div>}
  </div>;
}
