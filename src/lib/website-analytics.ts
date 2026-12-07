// Shared allowlists: analytics stores navigation and named actions only, never text or field values.
export const PUBLIC_PATHS = ["/","/about","/blog","/brochure","/careers","/contact","/markets","/portfolio","/predictor","/privacy","/services","/shop","/terms","/tools/weavecore","/tools/workflow-estimator"] as const;
export const ACTIONS = ["calculator_changed","calculator_reset","calculator_copy","guide_choice","guide_copy","guide_email","guide_reset","market_search","market_filter","journal_search","journal_filter","enquiry_started","enquiry_attempted","enquiry_failed","enquiry_submitted","contact_cta","email_click","phone_click","whatsapp_click"] as const;
export type Action = typeof ACTIONS[number];
export const ACTION_LABELS: Record<Action,string> = {
  calculator_changed:"Calculator used",calculator_reset:"Calculator reset",calculator_copy:"Calculator copy clicked",
  guide_choice:"Project guide choice",guide_copy:"Project brief copied",guide_email:"Project brief email clicked",guide_reset:"Project guide reset",
  market_search:"Markets search used",market_filter:"Markets filter used",journal_search:"Journal search used",journal_filter:"Journal filter used",
  enquiry_started:"Enquiry form started",enquiry_attempted:"Enquiry submission attempted",enquiry_failed:"Enquiry submission failed",enquiry_submitted:"Enquiry successfully submitted",contact_cta:"Project enquiry link clicked",email_click:"Email link clicked",phone_click:"Phone link clicked",whatsapp_click:"WhatsApp link clicked"
};
export const SOURCES=["Direct / unattributed","LinkedIn","Google","Other referral"] as const;
export type Source=typeof SOURCES[number];
export const DEVICES=["Mobile / small screen","Desktop / large screen"] as const;
export type Device=typeof DEVICES[number];
export function publicPath(raw:string):string|null {
  // Accept only paths (without query strings/fragments), never private or arbitrary routes.
  const path=raw.length>1?raw.replace(/\/$/,""):raw;
  return (PUBLIC_PATHS as readonly string[]).includes(path)||/^\/(blog|markets|portfolio|services)\/[a-z0-9-]{1,100}$/.test(path)?path:null;
}
export function isAction(raw:unknown):raw is Action { return typeof raw==="string"&&(ACTIONS as readonly string[]).includes(raw); }
export function trafficSource(referrer:string,source:string|null):Source {
 const normalized=source?.toLowerCase();
 if(normalized==="linkedin"||normalized==="google")return normalized==="linkedin"?"LinkedIn":"Google";
 try {
  const host=new URL(referrer).hostname.toLowerCase();
  if(host==="gvbtech.in"||host.endsWith(".gvbtech.in"))return "Direct / unattributed";
  if(host==="linkedin.com"||host.endsWith(".linkedin.com"))return "LinkedIn";
  if(host==="google.com"||host.endsWith(".google.com")||host==="google.co.in"||host.endsWith(".google.co.in"))return "Google";
  return "Other referral";
 } catch { return "Direct / unattributed"; }
}
export function indiaDay(time:number|Date):string {return new Date(Number(time)+5.5*3600000).toISOString().slice(0,10);}
export type PageMetric={path:string;views:number;seconds:number};
export type EventMetric={name:Action;count:number};
export type EngagementSnapshot={sessionId:string;visitorId:string;startedAt:number;sequence:number;seconds:number;source:Source;device:Device;pages:PageMetric[];events:EventMetric[]};
export function summarizeEngagement(snapshots:EngagementSnapshot[],days:string[]) {
 const latest=new Map<string,EngagementSnapshot>();
 for(const row of snapshots){
  if(!days.includes(indiaDay(row.startedAt)))continue;
  const prev=latest.get(row.sessionId);
  if(!prev||row.sequence>prev.sequence)latest.set(row.sessionId,row);
 }
 const sessions=[...latest.values()];
 const visitors=new Set(sessions.map(s=>s.visitorId));
 const daily=days.map(day=>({day,visitors:0,sessions:0,pageViews:0,seconds:0}));
 const pages=new Map<string,{path:string;views:number;seconds:number}>();
 const events=new Map<Action,number>(),sources=new Map<Source,number>(),devices=new Map<Device,number>(),dailyVisitors=new Map<string,Set<string>>();
 let seconds=0,pageViews=0;
 const conversionBySource=new Map<Source,{source:Source;sessions:number;contact:number;enquiries:number}>();
 const conversion={contact:0,enquiries:0,directContact:0};
 for(const s of sessions){
  const day=indiaDay(s.startedAt),d=daily.find(x=>x.day===day)!;
  const dailySet=dailyVisitors.get(day)||new Set<string>();dailySet.add(s.visitorId);dailyVisitors.set(day,dailySet);
  d.sessions++;d.seconds+=s.seconds;seconds+=s.seconds;
  const reached=s.pages.some(p=>p.path==="/contact"),submitted=s.events.some(e=>e.name==="enquiry_submitted"),direct=s.events.some(e=>["email_click","phone_click","whatsapp_click"].includes(e.name));
  const sourceRow=conversionBySource.get(s.source)||{source:s.source,sessions:0,contact:0,enquiries:0};sourceRow.sessions++;
  if(reached){conversion.contact++;sourceRow.contact++;}
  if(submitted){conversion.enquiries++;sourceRow.enquiries++;}
  if(direct)conversion.directContact++;
  conversionBySource.set(s.source,sourceRow);

  sources.set(s.source,(sources.get(s.source)||0)+1);devices.set(s.device,(devices.get(s.device)||0)+1);
  for(const p of s.pages){const cur=pages.get(p.path)||{path:p.path,views:0,seconds:0};cur.views+=p.views;cur.seconds+=p.seconds;pages.set(p.path,cur);d.pageViews+=p.views;pageViews+=p.views;}
  for(const e of s.events)events.set(e.name,(events.get(e.name)||0)+e.count);
 }
 for(const d of daily)d.visitors=dailyVisitors.get(d.day)?.size||0;
 return {visitors:visitors.size,sessions:sessions.length,pageViews,seconds,averageSeconds:sessions.length?seconds/sessions.length:0,
  conversion,conversionBySource:[...conversionBySource.values()].sort((a,b)=>b.sessions-a.sessions),daily,pages:[...pages.values()].sort((a,b)=>b.views-a.views),events:[...events].sort((a,b)=>b[1]-a[1]),sources:[...sources].sort((a,b)=>b[1]-a[1]),devices:[...devices].sort((a,b)=>b[1]-a[1])};
}
