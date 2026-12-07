"use client";
import { useEffect,useRef } from "react";
import { usePathname } from "next/navigation";
import { Analytics,type BeforeSendEvent } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { readChoice,useChoice,eventName,namedDomActions } from "./WebsiteEngagement";
import { isAction,publicPath } from "@/lib/website-analytics";
import { publicArea,type UsageAction,type Area } from "@/lib/anonymous-usage";

import { trafficChannel,marketingCampaign,screenBand,scrollBand } from "@/lib/business-insights";

function enabled(){const choice=readChoice();return choice==="unknown"||choice==="basic"||choice==="allow";}
function sanitizeUrl(raw:string,allowed:Set<string>):string|null{
 try{const url=new URL(raw,location.origin);const path=publicPath(url.pathname);if(url.origin!==location.origin||!path||!allowed.has(path))return null;return url.origin+path;}catch{return null;}
}
function startAnonymousCollector(){
 const params=new URLSearchParams(location.search);
 const channel=trafficChannel(document.referrer,params.get("utm_source"),params.get("utm_medium"));
 const campaign=marketingCampaign(params.get("utm_campaign"));
 const screen=screenBand(window.innerWidth);
 let path:string|null=null,last=performance.now(),lastActivity=last,millis=0,wasActive=document.visibilityState==="visible"&&document.hasFocus(),sent=false,seen=false,firstPage=true,entry=false,maxScroll=0,scrollable=false;
 const actions=new Set<UsageAction>();
 function measureScroll(){
  const height=document.documentElement.scrollHeight-window.innerHeight;
  if(height>32){scrollable=true;maxScroll=Math.max(maxScroll,Math.min(100,Math.max(0,100*window.scrollY/height)));}
 }
 function tick(updateScroll=true){
  const now=performance.now();
  const delta=Math.min(5500,Math.max(0,now-last),Math.max(0,lastActivity+60000-last));
  if(path&&wasActive&&!sent)millis=Math.min(300000,millis+delta);
  last=now;wasActive=document.visibilityState==="visible"&&document.hasFocus();
  if(path&&document.visibilityState==="visible"&&!sent){seen=true;if(updateScroll)measureScroll();}
 }
 function flush(nextArea?:Area){
  tick(false);
  if(sent||!enabled()||!seen)return;
  const area=publicArea(path);
  const seconds=Math.floor(millis/10000)*10;
  if(!area||!path)return;
  sent=true;
  // One bounded public-page interval; the server only retains daily counts. Neither
  // the original referring URL nor query strings, input values or IDs are sent.
  void fetch("/api/anonymous-usage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({area,seconds,actions:[...actions],context:{page:path,channel,...(campaign?{campaign}:{}),screen,scroll:scrollBand(maxScroll,scrollable),entry,...(nextArea?{nextArea}:{})}}),credentials:"omit",referrerPolicy:"origin",keepalive:true}).catch(()=>{});
 }
 function resetObservation(isEntry:boolean){
  last=performance.now();lastActivity=last;millis=0;actions.clear();sent=false;seen=document.visibilityState==="visible";entry=isEntry;maxScroll=0;scrollable=false;wasActive=seen&&document.hasFocus();
 }
 function activity(){tick();lastActivity=performance.now();}
 function dom(e:Event){if(!path||sent||!enabled())return;for(const action of namedDomActions(e))actions.add(action.name);}
 function custom(e:Event){const name=(e as CustomEvent<unknown>).detail;if(path&&!sent&&enabled()&&isAction(name))actions.add(name);}
 function visibility(){if(document.visibilityState==="hidden")flush();else {if(sent)resetObservation(false);activity();}}
 function leave(){flush();}
 function focus(){tick();lastActivity=performance.now();}
 const timer=window.setInterval(tick,5000);
 for(const name of ["pointerdown","keydown","scroll","touchstart"])window.addEventListener(name,activity,{passive:true});
 for(const name of ["click","input","change"])document.addEventListener(name,dom,true);
 window.addEventListener(eventName,custom);window.addEventListener("pagehide",leave);window.addEventListener("focus",focus);window.addEventListener("blur",focus);document.addEventListener("visibilitychange",visibility);
 return {page(next:string|null){if(path===next)return;flush(publicArea(next)||undefined);path=next;resetObservation(firstPage&&channel!=="Internal navigation");if(next)firstPage=false;},stop(){window.clearInterval(timer);for(const name of ["pointerdown","keydown","scroll","touchstart"])window.removeEventListener(name,activity);for(const name of ["click","input","change"])document.removeEventListener(name,dom,true);window.removeEventListener(eventName,custom);window.removeEventListener("pagehide",leave);window.removeEventListener("focus",focus);window.removeEventListener("blur",focus);document.removeEventListener("visibilitychange",visibility);actions.clear();}};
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
