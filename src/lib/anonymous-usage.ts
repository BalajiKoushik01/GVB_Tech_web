// Anonymous usage is a daily roll-up, never a per-visitor log or a session identifier.
import { z } from "zod";
import { CHANNELS, CAMPAIGNS, SCREEN_BANDS, SCROLL_BANDS, TIME_BANDS, DAYPARTS, publicPageDimension, INTENT_ACTIONS, timeBand, daypart } from "./business-insights.ts";
export const AREAS=["Home","Services","Projects","Journal","Markets","Workflow calculator","WeaveCore","Contact","Other public pages"] as const;
export type Area=typeof AREAS[number];
export const USAGE_ACTIONS=["calculator_changed","calculator_reset","calculator_copy","guide_choice","guide_copy","guide_email","guide_reset","market_search","market_filter","journal_search","journal_filter","enquiry_started","enquiry_attempted","enquiry_failed","enquiry_submitted","contact_cta","email_click","phone_click","whatsapp_click"] as const;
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
const contextSchema=z.object({page:publicPageDimension,channel:z.enum(CHANNELS),campaign:z.enum(CAMPAIGNS).optional(),screen:z.enum(SCREEN_BANDS),scroll:z.enum(SCROLL_BANDS),entry:z.boolean(),nextArea:z.enum(AREAS).optional()}).strict();
export const usageSampleSchema=z.object({
 area:z.enum(AREAS),
 seconds:z.number().int().min(0).max(300).multipleOf(10),
 actions:z.array(z.enum(USAGE_ACTIONS)).max(USAGE_ACTIONS.length).refine(a=>new Set(a).size===a.length),
 context:contextSchema.optional()
}).strict().refine(s=>s.context?publicArea(s.context.page)===s.area:s.seconds>0||s.actions.length>0,{message:"Invalid or empty sample"});
export type UsageSample=z.infer<typeof usageSampleSchema>;
const count=z.number().int().min(0).max(DAILY_LIMIT);
const metricSchema=z.object({samples:count,seconds:z.number().int().min(0).max(DAILY_LIMIT*300),entries:count,engaged:count,intent:count,submitted:count,deep:count}).strict();
type Metric=z.infer<typeof metricSchema>;
const transitionKeys=AREAS.flatMap(from=>AREAS.map(to=>from+" → "+to));
const insightSchema=z.object({
 samples:count,pages:z.record(publicPageDimension,metricSchema),channels:z.partialRecord(z.enum(CHANNELS),metricSchema),campaigns:z.partialRecord(z.enum(CAMPAIGNS),metricSchema).optional(),
 screens:z.partialRecord(z.enum(SCREEN_BANDS),count),scroll:z.partialRecord(z.enum(SCROLL_BANDS),count),
 times:z.partialRecord(z.enum(TIME_BANDS),count),dayparts:z.partialRecord(z.enum(DAYPARTS),count),
 transitions:z.record(z.string().refine(s=>transitionKeys.includes(s)),count)
}).strict();
export const usageDaySchema=z.object({
 day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),samples:count,
 areas:z.partialRecord(z.enum(AREAS),z.object({samples:count,seconds:z.number().int().min(0).max(DAILY_LIMIT*300)}).strict()),
 actions:z.partialRecord(z.enum(USAGE_ACTIONS),count),
 insights:insightSchema.optional()
}).strict();
export type UsageDay=z.infer<typeof usageDaySchema>;
type Insights=z.infer<typeof insightSchema>;
export function emptyUsageDay(day:string):UsageDay{return {day,samples:0,areas:{},actions:{}};}
function emptyInsights():Insights{return {samples:0,pages:{},channels:{},campaigns:{},screens:{},scroll:{},times:{},dayparts:{},transitions:{}};}
function emptyMetric():Metric{return {samples:0,seconds:0,entries:0,engaged:0,intent:0,submitted:0,deep:0};}
function sumMetric(a:Metric,b:Metric):Metric{return {samples:a.samples+b.samples,seconds:a.seconds+b.seconds,entries:a.entries+b.entries,engaged:a.engaged+b.engaged,intent:a.intent+b.intent,submitted:a.submitted+b.submitted,deep:a.deep+b.deep};}
function increment(bucket:Record<string,number>,key:string){bucket[key]=(bucket[key]||0)+1;}
export function addSample(day:UsageDay,sample:UsageSample,now=Date.now()):UsageDay|null {
 if(day.samples>=DAILY_LIMIT)return null;
 const current=day.areas[sample.area]||{samples:0,seconds:0};
 const actions={...day.actions};
 for(const action of sample.actions)actions[action]=(actions[action]||0)+1;
 const result:UsageDay={day:day.day,samples:day.samples+1,areas:{...day.areas,[sample.area]:{samples:current.samples+1,seconds:current.seconds+sample.seconds}},actions,...(day.insights?{insights:day.insights}:{})};
 const c=sample.context;
 if(c){
  const insight=structuredClone(day.insights||emptyInsights());
  insight.samples++;
  const event:Metric={samples:1,seconds:sample.seconds,entries:Number(c.entry),engaged:Number(sample.seconds>=30),intent:Number(sample.actions.some(a=>INTENT_ACTIONS.has(a))),submitted:Number(sample.actions.includes("enquiry_submitted")),deep:Number(c.scroll==="75–100%")};
  insight.pages[c.page]=sumMetric(insight.pages[c.page]||emptyMetric(),event);
  insight.channels[c.channel]=sumMetric(insight.channels[c.channel]||emptyMetric(),event);
  if(c.campaign){insight.campaigns??={};insight.campaigns[c.campaign]=sumMetric(insight.campaigns[c.campaign]||emptyMetric(),event);}
  increment(insight.screens,c.screen);increment(insight.scroll,c.scroll);increment(insight.times,timeBand(sample.seconds));increment(insight.dayparts,daypart(now));
  if(c.nextArea)increment(insight.transitions,sample.area+" → "+c.nextArea);
  result.insights=insight;
 }
 return result;
}
export function summarizeUsage(rows:UsageDay[],days:string[]){
 const daily=days.map(day=>({day,samples:0,seconds:0}));
 const areas=new Map<Area,{samples:number;seconds:number}>(),actions=new Map<UsageAction,number>();
 const insights=emptyInsights();
 let samples=0,seconds=0,cappedDays=0;
 for(const row of rows){
  const point=daily.find(d=>d.day===row.day);if(!point)continue;
  point.samples=row.samples;samples+=row.samples;if(row.samples>=DAILY_LIMIT)cappedDays++;
  for(const area of AREAS){const r=row.areas[area];if(!r)continue;const current=areas.get(area)||{samples:0,seconds:0};current.samples+=r.samples;current.seconds+=r.seconds;point.seconds+=r.seconds;seconds+=r.seconds;areas.set(area,current);}
  for(const action of USAGE_ACTIONS){const n=row.actions[action];if(n)actions.set(action,(actions.get(action)||0)+n);}
  if(row.insights){
   insights.samples+=row.insights.samples;
   for(const [key,value] of Object.entries(row.insights.pages))insights.pages[key]=sumMetric(insights.pages[key]||emptyMetric(),value);
   for(const key of CHANNELS){const value=row.insights.channels[key];if(value)insights.channels[key]=sumMetric(insights.channels[key]||emptyMetric(),value);}
   for(const key of CAMPAIGNS){const value=row.insights.campaigns?.[key];if(value){insights.campaigns??={};insights.campaigns[key]=sumMetric(insights.campaigns[key]||emptyMetric(),value);}}
   for(const field of ["screens","scroll","times","dayparts","transitions"] as const)for(const [key,n] of Object.entries(row.insights[field])){const bucket=insights[field] as Record<string,number>;bucket[key]=(bucket[key]||0)+n;}
  }
 }
 return {samples,seconds,cappedDays,daily,areas:[...areas].sort((a,b)=>b[1].samples-a[1].samples),actions:[...actions].sort((a,b)=>b[1]-a[1]),insights};
}
