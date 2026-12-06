import { randomUUID } from "node:crypto";
import { get, list, put } from "@vercel/blob";
import { z } from "zod";
import { ACTIONS, DEVICES, SOURCES, indiaDay, publicPath, type EngagementSnapshot } from "./website-analytics";

export const enquirySchema=z.object({
 name:z.string().trim().min(2).max(120),email:z.email().max(254),
 service:z.string().trim().min(1).max(120),message:z.string().trim().min(10).max(5000),
 phone:z.string().trim().max(30).optional(),website:z.string().max(200).optional()
}).strict();
const enquiryRecordSchema=enquirySchema.omit({website:true}).extend({id:z.uuid(),createdAt:z.iso.datetime()});
export type EnquiryRecord=z.infer<typeof enquiryRecordSchema>;
export const engagementSchema=z.object({
 sessionId:z.uuid(),visitorId:z.uuid(),startedAt:z.number().int().positive(),sequence:z.number().int().min(1).max(5),
 seconds:z.number().int().min(0).max(14400),source:z.enum(SOURCES),device:z.enum(DEVICES),
 pages:z.array(z.object({path:z.string().max(120).refine(p=>publicPath(p)===p),views:z.number().int().min(1).max(100),seconds:z.number().int().min(0).max(14400)}).strict()).min(1).max(30),
 events:z.array(z.object({name:z.enum(ACTIONS),count:z.number().int().min(1).max(50)}).strict()).max(ACTIONS.length)
}).strict().superRefine((s,ctx)=>{
 if(new Set(s.pages.map(p=>p.path)).size!==s.pages.length||new Set(s.events.map(e=>e.name)).size!==s.events.length)ctx.addIssue({code:"custom",message:"Duplicate metrics"});
 if(s.pages.reduce((n,p)=>n+p.seconds,0)>s.seconds+30||s.pages.reduce((n,p)=>n+p.views,0)>200)ctx.addIssue({code:"custom",message:"Invalid metric totals"});
});
export function validEngagementTime(s:EngagementSnapshot,now=Date.now()){
 // Reject future timestamps and implausible claims. Client data is always an estimate.
 return s.startedAt<=now+60_000&&s.startedAt>=now-24*3600_000&&s.seconds<=Math.max(0,Math.ceil((now-s.startedAt)/1000))+10;
}
function storageReady(){if(!process.env.BLOB_READ_WRITE_TOKEN)throw new Error("Website storage not configured");}
export async function saveEnquiry(enquiry:Omit<z.infer<typeof enquirySchema>,"website">):Promise<EnquiryRecord>{
 storageReady();
 const record={...enquiry,id:randomUUID(),createdAt:new Date().toISOString()};
 await put("enquiries/"+indiaDay(Date.parse(record.createdAt))+"/"+record.id+".json",JSON.stringify(record),{access:"private",addRandomSuffix:false,contentType:"application/json"});
 return record;
}
export async function saveEngagement(snapshot:EngagementSnapshot){
 storageReady();
 const date=indiaDay(snapshot.startedAt);
 // Immutable sequence numbers make delayed requests safe for aggregation. Retrying an
 // identical snapshot only replaces that sequence, never a newer one.
 await put("engagement/"+date.slice(0,7)+"/"+date+"/"+snapshot.sessionId+"-"+snapshot.sequence+".json",JSON.stringify(snapshot),{access:"private",addRandomSuffix:false,allowOverwrite:true,contentType:"application/json",cacheControlMaxAge:60,ttlDays:60});
}
async function readPrivateJson(path:string):Promise<unknown>{
 const result=await get(path,{access:"private",useCache:false});
 if(!result||result.statusCode!==200||!result.stream)return null;
 return new Response(result.stream).json();
}
export function reportDays(length:number,now=Date.now()):string[]{
 const today=indiaDay(now);const base=Date.parse(today+"T00:00:00Z");
 return Array.from({length},(_,i)=>new Date(base-(length-1-i)*86400000).toISOString().slice(0,10));
}
export async function readEngagement(days:string[]){
 storageReady();const paths:string[]=[];let truncated=false;
 for(const month of new Set(days.map(d=>d.slice(0,7)))){
  let cursor:string|undefined;
  do {
   const page=await list({prefix:"engagement/"+month+"/",limit:1000,cursor});
   for(const blob of page.blobs){const date=blob.pathname.split("/")[2];if(days.includes(date))paths.push(blob.pathname);}
   cursor=page.hasMore?page.cursor:undefined;
   if(paths.length>=1000||cursor){truncated=truncated||paths.length>=1000;if(truncated)break;}
  }while(cursor);
 }
 // Select the highest sequence per session before reading blobs, reducing billable reads.
 const latest=new Map<string,{path:string,sequence:number}>();
 for(const path of paths){const match=path.match(/\/([0-9a-f-]{36})-([1-5])\.json$/);if(!match)continue;
  const sequence=Number(match[2]),prev=latest.get(match[1]);if(!prev||sequence>prev.sequence)latest.set(match[1],{path,sequence});}
 const selected=[...latest.values()].map(x=>x.path);
 const results:EngagementSnapshot[]=[];let failures=0;
 for(let i=0;i<Math.min(selected.length,1000);i+=20){
  const batch=await Promise.allSettled(selected.slice(i,i+20).map(async path=>engagementSchema.safeParse(await readPrivateJson(path))));
  for(const value of batch){if(value.status==="fulfilled"&&value.value.success)results.push(value.value.data);else failures++;}
 }
 return {results,truncated:truncated||paths.length>1000,failures};
}
export async function readEnquiries(){
 storageReady();
 const all=await list({prefix:"enquiries/",limit:1000});
 const blobs=[...all.blobs];let cursor=all.hasMore?all.cursor:undefined;
 for(let i=0;cursor&&i<4;i++){const page=await list({prefix:"enquiries/",limit:1000,cursor});blobs.push(...page.blobs);cursor=page.hasMore?page.cursor:undefined;}
 const chosen=blobs.sort((a,b)=>b.uploadedAt.getTime()-a.uploadedAt.getTime()).slice(0,50);
 const results=await Promise.allSettled(chosen.map(async b=>enquiryRecordSchema.safeParse(await readPrivateJson(b.pathname))));
 const records:EnquiryRecord[]=[];let failures=0;
 for(const r of results){if(r.status==="fulfilled"&&r.value.success)records.push(r.value.data);else failures++;}
 return {records,failures,truncated:!!cursor||blobs.length>50};
}
