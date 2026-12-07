"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { indiaDay,isAction,publicPath,trafficSource,type Action,type EngagementSnapshot,type PageMetric,type EventMetric } from "@/lib/website-analytics";

const preferenceKey="gvb-engagement-choice-v1";
const visitorKey="gvb-engagement-visitor-v1";
const choiceEvent="gvb-engagement-choice";
const eventName="gvb-engagement-action";
type Choice="unknown"|"allow"|"deny"|"blocked";

function privacySignal(){
 return navigator.doNotTrack==="1"||(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl===true;
}
function readChoice():Choice{
 if(typeof window==="undefined")return "unknown";
 if(privacySignal())return "blocked";
 try{const choice=localStorage.getItem(preferenceKey);return choice==="allow"||choice==="deny"?choice:"unknown";}catch{return "blocked";}
}
function subscribe(callback:()=>void){
 window.addEventListener("storage",callback);window.addEventListener(choiceEvent,callback);
 return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(choiceEvent,callback);};
}
function choose(choice:"allow"|"deny"){
 try{localStorage.setItem(preferenceKey,choice);if(choice==="deny")localStorage.removeItem(visitorKey);}catch{/* No storage means no collection. */}
 window.dispatchEvent(new Event(choiceEvent));
}
function getVisitor(){
 const day=indiaDay(Date.now());
 try{
  const raw=localStorage.getItem(visitorKey);
  if(raw){const old=JSON.parse(raw) as {day:string;id:string};if(old.day===day&&/^[a-f0-9-]{36}$/.test(old.id))return old.id;}
  const id=crypto.randomUUID();localStorage.setItem(visitorKey,JSON.stringify({day,id}));return id;
 }catch{return null;}
}
// Called only for successful named actions. Never pass a user's inputs.
export function reportWebsiteAction(action:Action){if(isAction(action))window.dispatchEvent(new CustomEvent(eventName,{detail:action}));}

type Tracker={page:(path:string|null)=>void;stop:()=>void};
function startTracker(visitorId:string):Tracker{
 const start=Date.now(),sessionId=crypto.randomUUID();
 const source=trafficSource(document.referrer,new URLSearchParams(location.search).get("utm_source"));
 const device=matchMedia("(max-width: 767px)").matches?"Mobile / small screen":"Desktop / large screen";
 const pages=new Map<string,PageMetric>(),events=new Map<Action,EventMetric>(),inputSeen=new Set<string>();
 let path:string|null=null,sequence=0,last=performance.now(),lastActivity=last,totalMs=0,lastSaved=0,dirty=false;
 let wasActive=document.visibilityState==="visible"&&document.hasFocus(),stopped=false;
 function tick(){
  const now=performance.now();
  // Count only the previous interval while visible, focused and recently interacted with.
  const delta=Math.min(5500,Math.max(0,now-last),Math.max(0,lastActivity+120000-last));
  if(path&&wasActive&&delta>0&&totalMs<14400_000){
   const elapsed=Math.min(delta,14400_000-totalMs);totalMs+=elapsed;
   const p=pages.get(path);if(p)p.seconds+=elapsed/1000;dirty=true;
  }
  last=now;wasActive=document.visibilityState==="visible"&&document.hasFocus();
 }
 function snapshot(){
  if(stopped||sequence>=5||!pages.size||!dirty||readChoice()!=="allow")return;
  const record:EngagementSnapshot={sessionId,visitorId,startedAt:start,sequence:++sequence,seconds:Math.floor(totalMs/1000),source,device,
   pages:[...pages.values()].map(p=>({...p,seconds:Math.floor(p.seconds)})),events:[...events.values()]};
  dirty=false;lastSaved=Date.now();
  // keepalive allows the last best-effort snapshot during navigation away. Limit to five
  // writes/session to preserve the shared storage budget. No data goes to advertising vendors.
  void fetch("/api/engagement",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(record),keepalive:true,credentials:"omit"}).catch(()=>{});
 }
 function recordAction(name:Action,once:boolean){
  if(!path||readChoice()!=="allow")return;
  if(once){const key=path+":"+name;if(inputSeen.has(key))return;inputSeen.add(key);}
  const row=events.get(name)||{name,count:0};row.count=Math.min(50,row.count+1);events.set(name,row);dirty=true;
 }
 function activity(){tick();lastActivity=performance.now();}
 function domAction(e:Event){
  const target=e.target;if(!(target instanceof Element))return;
  const action=target.closest("[data-gvb-action]")?.getAttribute("data-gvb-action");
  if(e.type==="click"){
   const link=target.closest("a[href]");
   if(link instanceof HTMLAnchorElement){
    const url=new URL(link.href,location.origin);
    if(url.origin===location.origin&&url.pathname==="/contact")recordAction("contact_cta",false);
    else if(url.protocol==="mailto:")recordAction("email_click",false);
    else if(url.protocol==="tel:")recordAction("phone_click",false);
    else if(url.protocol==="https:"&&url.hostname==="wa.me")recordAction("whatsapp_click",false);
   }
  }
  if(!isAction(action))return;
  if(e.type==="click"&&(target.closest("button,a")))recordAction(action,false);
  else if(e.type==="input"&&(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement))recordAction(action,true);
  else if(e.type==="change"&&target instanceof HTMLSelectElement)recordAction(action,false);
 }
 function customAction(e:Event){const name=(e as CustomEvent<unknown>).detail;if(isAction(name)){recordAction(name,false);if(name==="enquiry_submitted")snapshot();}}
 function visibility(){tick();if(document.visibilityState==="hidden")snapshot();else {lastActivity=performance.now();wasActive=document.hasFocus();}}
 function leave(){tick();snapshot();}
 function focus(){tick();lastActivity=performance.now();wasActive=document.visibilityState==="visible"&&document.hasFocus();}
 const timer=window.setInterval(()=>{tick();if(Date.now()-lastSaved>=60000&&sequence<4)snapshot();},5000);
 for(const type of ["pointerdown","keydown","scroll","touchstart"])window.addEventListener(type,activity,{passive:true});
 for(const type of ["click","input","change"])document.addEventListener(type,domAction,true);
 document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",leave);window.addEventListener("focus",focus);window.addEventListener("blur",focus);window.addEventListener(eventName,customAction);
 return {
  page(next){tick();if(next===path)return;path=next;
   if(next){if(!pages.has(next)&&pages.size>=30){path=null;return;}const row=pages.get(next)||{path:next,views:0,seconds:0};if([...pages.values()].reduce((sum,p)=>sum+p.views,0)>=200){path=null;return;}row.views=Math.min(100,row.views+1);pages.set(next,row);dirty=true;lastActivity=performance.now();if(sequence===0)snapshot();}
   else snapshot();
  },
  stop(){leave();stopped=true;window.clearInterval(timer);for(const type of ["pointerdown","keydown","scroll","touchstart"])window.removeEventListener(type,activity);
  for(const type of ["click","input","change"])document.removeEventListener(type,domAction,true);
  document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",leave);window.removeEventListener("focus",focus);window.removeEventListener("blur",focus);window.removeEventListener(eventName,customAction);}
 };
}
function useChoice(){return useSyncExternalStore(subscribe,readChoice,()=>"unknown" as const);}
export function WebsiteEngagement(){
 const choice=useChoice(),pathname=usePathname(),tracker=useRef<Tracker|null>(null);
 useEffect(()=>{
  if(choice!=="allow"||location.origin!=="https://gvbtech.in")return;
  const visitor=getVisitor();if(!visitor)return;
  const next=startTracker(visitor);tracker.current=next;
  return ()=>{next.stop();tracker.current=null;};
 },[choice]);
 useEffect(()=>{tracker.current?.page(publicPath(pathname));},[pathname,choice]);
 if(choice!=="unknown"||!publicPath(pathname))return null;
 return <aside aria-label="Optional engagement analytics" className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm z-[80] rounded-xl border border-slate-600 bg-slate-950 text-white shadow-xl p-4 text-sm">
  <p className="font-semibold text-white">Help us improve GVB Tech</p>
  <p className="mt-1 text-slate-300">Allow optional analytics to measure time spent, pages viewed and tool usage. We do not record text you type. <Link href="/privacy#analytics-choices" className="underline">Privacy choices</Link></p>
  <div className="flex flex-wrap gap-2 mt-3"><button type="button" className="rounded-md border border-slate-500 px-3 py-2 focus-visible:outline-2" onClick={()=>choose("deny")}>Decline</button><button type="button" className="rounded-md border border-slate-500 px-3 py-2 focus-visible:outline-2" onClick={()=>choose("allow")}>Allow analytics</button></div>
 </aside>;
}
export function AnalyticsPrivacyChoices(){
 const choice=useChoice();
 return <section id="analytics-choices" className="mt-8 p-4 border rounded-xl border-slate-600">
  <h2 className="text-2xl text-white font-semibold">Optional engagement analytics</h2>
  <p className="mt-2">Current preference: {choice==="allow"?"Allowed":choice==="deny"?"Declined":choice==="blocked"?"Disabled by browser privacy settings":"Not yet selected"}.</p>
  <div className="flex flex-wrap gap-3 mt-3"><button className="border border-slate-500 rounded-md px-3 py-2" type="button" onClick={()=>choose("deny")}>Decline analytics</button><button className="border border-slate-500 rounded-md px-3 py-2 disabled:opacity-50" type="button" disabled={choice==="blocked"} onClick={()=>choose("allow")}>Allow analytics</button></div>
 </section>;
}
