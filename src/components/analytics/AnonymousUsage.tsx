"use client";
import { useEffect,useRef } from "react";
import { usePathname } from "next/navigation";
import { Analytics,type BeforeSendEvent } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { readChoice,useChoice,eventName,namedDomActions } from "./WebsiteEngagement";
import { isAction,publicPath } from "@/lib/website-analytics";
import { publicArea,type UsageAction } from "@/lib/anonymous-usage";

function enabled(){const choice=readChoice();return choice==="unknown"||choice==="basic"||choice==="allow";}
function sanitizeUrl(raw:string,allowed:Set<string>):string|null{
 try{const url=new URL(raw,location.origin);const path=publicPath(url.pathname);if(url.origin!==location.origin||!path||!allowed.has(path))return null;return url.origin+path;}catch{return null;}
}
function startAnonymousCollector(){
 let path:string|null=null,last=performance.now(),lastActivity=last,millis=0,wasActive=document.visibilityState==="visible"&&document.hasFocus(),sent=false;
 const actions=new Set<UsageAction>();
 function tick(){
  const now=performance.now();
  const delta=Math.min(5500,Math.max(0,now-last),Math.max(0,lastActivity+60000-last));
  if(path&&wasActive&&!sent)millis=Math.min(300000,millis+delta);
  last=now;wasActive=document.visibilityState==="visible"&&document.hasFocus();
 }
 function flush(){
  tick();
  if(sent||!enabled())return;
  const area=publicArea(path);
  const seconds=Math.floor(millis/10000)*10;
  if(!area||(!seconds&&!actions.size))return;
  sent=true;
  // One bounded aggregate sample per page; no cookie, browser ID, raw URL,
  // source URL, timestamp, keystroke, field value or visitor session is sent.
  void fetch("/api/anonymous-usage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({area,seconds,actions:[...actions]}),credentials:"omit",keepalive:true}).catch(()=>{});
 }
 function activity(){tick();lastActivity=performance.now();}
 function dom(e:Event){if(!path||sent||!enabled())return;for(const action of namedDomActions(e))actions.add(action.name);}
 function custom(e:Event){const name=(e as CustomEvent<unknown>).detail;if(path&&!sent&&enabled()&&isAction(name))actions.add(name);}
 function visibility(){if(document.visibilityState==="hidden")flush();else activity();}
 function focus(){tick();lastActivity=performance.now();}
 const timer=window.setInterval(tick,5000);
 for(const name of ["pointerdown","keydown","scroll","touchstart"])window.addEventListener(name,activity,{passive:true});
 for(const name of ["click","input","change"])document.addEventListener(name,dom,true);
 window.addEventListener(eventName,custom);window.addEventListener("pagehide",flush);window.addEventListener("focus",focus);window.addEventListener("blur",focus);document.addEventListener("visibilitychange",visibility);
 return {page(next:string|null){if(path===next)return;flush();path=next;last=performance.now();lastActivity=last;millis=0;actions.clear();sent=false;},stop(){window.clearInterval(timer);for(const name of ["pointerdown","keydown","scroll","touchstart"])window.removeEventListener(name,activity);for(const name of ["click","input","change"])document.removeEventListener(name,dom,true);window.removeEventListener(eventName,custom);window.removeEventListener("pagehide",flush);window.removeEventListener("focus",focus);window.removeEventListener("blur",focus);document.removeEventListener("visibilitychange",visibility);actions.clear();}};
}
export function AnonymousUsage({publicPages}:{publicPages:string[]}){
 const choice=useChoice(),pathname=usePathname(),collector=useRef<ReturnType<typeof startAnonymousCollector>|null>(null);
 const allowed=new Set(publicPages);
 const valid=allowed.has(pathname);
 useEffect(()=>{
  if(!enabled()||location.origin!=="https://gvbtech.in")return;
  const active=startAnonymousCollector();collector.current=active;
  return ()=>{active.stop();collector.current=null;};
 },[choice]);
 useEffect(()=>{collector.current?.page(valid?pathname:null);},[pathname,valid,choice]);
 const beforeSend=(event:BeforeSendEvent)=>{if(!enabled()||event.type!=="pageview")return null;const url=sanitizeUrl(event.url,allowed);return url?{...event,url}:null;};
 return <><Analytics beforeSend={beforeSend}/><SpeedInsights beforeSend={event=>{if(!enabled())return null;const url=sanitizeUrl(event.url,allowed);return url?{...event,url}:null;}}/></>;
}
