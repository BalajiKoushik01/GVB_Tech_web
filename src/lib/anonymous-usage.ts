// Anonymous usage is a daily roll-up, never a per-visitor log or a session identifier.
import { z } from "zod";
export const AREAS=["Home","Services","Projects","Journal","Markets","Workflow calculator","WeaveCore","Contact","Other public pages"] as const;
export type Area=typeof AREAS[number];
export const USAGE_ACTIONS=["calculator_changed","calculator_reset","calculator_copy","guide_choice","guide_copy","guide_email","guide_reset","market_search","market_filter","journal_search","journal_filter","enquiry_submitted","contact_cta","email_click","phone_click","whatsapp_click"] as const;
export type UsageAction=typeof USAGE_ACTIONS[number];
export const DAILY_LIMIT=30;
export function publicArea(path:string|null):Area|null {
 if(!path)return null;
 if(path==="/")return "Home";
 if(path==="/tools/workflow-estimator")return "Workflow calculator";
 if(path==="/tools/weavecore")return "WeaveCore";
 if(path==="/contact")return "Contact";
 for(const [prefix,name] of [["/services","Services"],["/portfolio","Projects"],["/blog","Journal"],["/markets","Markets"]] as const)if(path===prefix||path.startsWith(prefix+"/"))return name;
 if(["/about","/brochure","/careers","/shop","/privacy","/terms","/predictor"].includes(path))return "Other public pages";
 return null;
}
export const usageSampleSchema=z.object({
 area:z.enum(AREAS),
 seconds:z.number().int().min(0).max(300).multipleOf(10),
 actions:z.array(z.enum(USAGE_ACTIONS)).max(USAGE_ACTIONS.length).refine(a=>new Set(a).size===a.length)
}).strict().refine(s=>s.seconds>0||s.actions.length>0,{message:"Empty sample"});
export type UsageSample=z.infer<typeof usageSampleSchema>;
const count=z.number().int().min(0).max(DAILY_LIMIT);
export const usageDaySchema=z.object({
 day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),samples:count,
 areas:z.partialRecord(z.enum(AREAS),z.object({samples:count,seconds:z.number().int().min(0).max(DAILY_LIMIT*300)}).strict()),
 actions:z.partialRecord(z.enum(USAGE_ACTIONS),count)
}).strict();
export type UsageDay=z.infer<typeof usageDaySchema>;
export function emptyUsageDay(day:string):UsageDay{return {day,samples:0,areas:{},actions:{}};}
export function addSample(day:UsageDay,sample:UsageSample):UsageDay|null {
 if(day.samples>=DAILY_LIMIT)return null;
 const current=day.areas[sample.area]||{samples:0,seconds:0};
 const actions={...day.actions};
 for(const action of sample.actions)actions[action]=(actions[action]||0)+1;
 return {day:day.day,samples:day.samples+1,areas:{...day.areas,[sample.area]:{samples:current.samples+1,seconds:current.seconds+sample.seconds}},actions};
}
export function summarizeUsage(rows:UsageDay[],days:string[]){
 const daily=days.map(day=>({day,samples:0,seconds:0}));
 const areas=new Map<Area,{samples:number;seconds:number}>(),actions=new Map<UsageAction,number>();
 let samples=0,seconds=0,cappedDays=0;
 for(const row of rows){
  const point=daily.find(d=>d.day===row.day);if(!point)continue;
  point.samples=row.samples;samples+=row.samples;if(row.samples>=DAILY_LIMIT)cappedDays++;
  for(const area of AREAS){const r=row.areas[area];if(!r)continue;const current=areas.get(area)||{samples:0,seconds:0};current.samples+=r.samples;current.seconds+=r.seconds;point.seconds+=r.seconds;seconds+=r.seconds;areas.set(area,current);}
  for(const action of USAGE_ACTIONS){const n=row.actions[action];if(n)actions.set(action,(actions.get(action)||0)+n);}
 }
 return {samples,seconds,cappedDays,daily,areas:[...areas].sort((a,b)=>b[1].samples-a[1].samples),actions:[...actions].sort((a,b)=>b[1]-a[1])};
}
