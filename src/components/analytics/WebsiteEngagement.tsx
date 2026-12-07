"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { indiaDay,isAction,publicPath,trafficSource,type Action,type EngagementSnapshot,type PageMetric,type EventMetric } from "@/lib/website-analytics";

const preferenceKey="gvb-engagement-choice-v1";
const visitorKey="gvb-engagement-visitor-v1";
const choiceEvent="gvb-engagement-choice";
export const eventName="gvb-engagement-action";
const preferenceCookie="__Host-gvb_analytics_choice";
type Choice="unknown"|"basic"|"allow"|"deny"|"blocked";

function privacySignal(){
 return navigator.doNotTrack==="1"||(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl===true;
}
export function readChoice():Choice{
 if(typeof window==="undefined")return "unknown";
 if(privacySignal())return "blocked";
 try{const choice=localStorage.getItem(preferenceKey);const cookie=document.cookie.split(";").map(part=>part.trim()).find(part=>part.startsWith(preferenceCookie+"="))?.split("=")[1];if(choice==="deny"||cookie==="deny")return "deny";if(choice==="basic"||cookie==="basic")return "basic";return choice==="allow"||cookie==="allow"?"allow":"unknown";}catch{return "blocked";}
}
function subscribe(callback:()=>void){
 window.addEventListener("storage",callback);window.addEventListener(choiceEvent,callback);
 return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(choiceEvent,callback);};
}
function choose(choice:"basic"|"allow"|"deny"){
 try{localStorage.setItem(preferenceKey,choice);if(choice!=="allow")localStorage.removeItem(visitorKey);}catch{/* No storage means no collection. */}
 try{document.cookie=preferenceCookie+"="+choice+"; Max-Age=15552000; Path=/; SameSite=Lax; Secure";}catch{/* Preference storage may be disabled. */}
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

export function namedDomActions(e:Event):{name:Action;once:boolean}[]{
 const target=e.target;if(!(target instanceof Element))return [];
 const result:{name:Action;once:boolean}[]=[];
 const action=target.closest("[data-gvb-action]")?.getAttribute("data-gvb-action");
 if(e.type==="click"){
  const link=target.closest("a[href]");
  if(link instanceof HTMLAnchorElement){
   const url=new URL(link.href,location.origin);
   if(url.origin===location.origin&&url.pathname==="/contact")result.push({name:"contact_cta",once:false});
   else if(url.protocol==="mailto:")result.push({name:"email_click",once:false});
   else if(url.protocol==="tel:")result.push({name:"phone_click",once:false});
   else if(url.protocol==="https:"&&url.hostname==="wa.me")result.push({name:"whatsapp_click",once:false});
  }
 }
 if(isAction(action)){
  if(e.type==="click"&&target.closest("button,a"))result.push({name:action,once:false});
  else if(e.type==="input"&&(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement))result.push({name:action,once:true});
  else if(e.type==="change"&&target instanceof HTMLSelectElement)result.push({name:action,once:false});
 }
 return result;
}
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
  void fetch("/api/engagement",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(record),keepalive:true,credentials:"omit",referrerPolicy:"origin"}).catch(()=>{});
 }
 function recordAction(name:Action,once:boolean){
  if(!path||readChoice()!=="allow")return;
  if(once){const key=path+":"+name;if(inputSeen.has(key))return;inputSeen.add(key);}
  const row=events.get(name)||{name,count:0};row.count=Math.min(50,row.count+1);events.set(name,row);dirty=true;
 }
 function activity(){tick();lastActivity=performance.now();}
 function domAction(e:Event){for(const action of namedDomActions(e))recordAction(action.name,action.once);}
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
export function useChoice(){return useSyncExternalStore(subscribe,readChoice,()=>"unknown" as const);}
export function WebsiteEngagement({publicPages}:{publicPages:string[]}){
 const choice=useChoice(),pathname=usePathname(),tracker=useRef<Tracker|null>(null);
 const valid=publicPages.includes(pathname);
 useEffect(()=>{
  if(choice!=="allow"||location.origin!=="https://gvbtech.in")return;
  const visitor=getVisitor();if(!visitor)return;
  const next=startTracker(visitor);tracker.current=next;
  return ()=>{next.stop();tracker.current=null;};
 },[choice]);
 useEffect(()=>{tracker.current?.page(valid?publicPath(pathname):null);},[pathname,choice,valid]);
 return null;
}
export function AnalyticsPrivacyChoices(){
 const choice=useChoice();
 return <section id="analytics-choices" className="mt-8 p-4 border rounded-xl border-slate-600">
  <h2 className="text-2xl text-white font-semibold">Analytics and cookie preferences</h2>
  <p className="mt-2">Basic anonymous usage statistics count public page and feature use, general traffic channels, scroll depth and approximate active time without a visitor identifier or tracking cookie. Optional detailed analytics measures anonymous sessions only when you enable it. Decline analytics to stop both types of measurement on this browser.</p>
  <p className="mt-2 font-semibold" role="status">Current preference: {choice==="allow"?"Detailed analytics enabled":choice==="deny"?"Analytics declined":choice==="blocked"?"Analytics disabled by browser privacy settings":"Basic anonymous statistics only"}.</p>
  <p className="mt-2 text-sm text-slate-300">Your choice is remembered in a non-identifying preference cookie and browser storage. You can change it at any time.</p>
  <div className="flex flex-wrap gap-3 mt-3"><button className="border border-slate-500 rounded-md px-3 py-2" type="button" onClick={()=>choose("deny")}>Decline all analytics</button><button className="border border-slate-500 rounded-md px-3 py-2 disabled:opacity-50" type="button" disabled={choice==="blocked"} onClick={()=>choose("basic")}>Basic statistics only</button><button className="border border-slate-500 rounded-md px-3 py-2 disabled:opacity-50" type="button" disabled={choice==="blocked"} onClick={()=>choose("allow")}>Enable detailed analytics</button></div>
 </section>;
}
