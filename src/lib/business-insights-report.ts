import type { summarizeUsage } from "./anonymous-usage";
import type { EnquiryRecord } from "./website-data";
import { indiaDay } from "./website-analytics.ts";

type Usage=ReturnType<typeof summarizeUsage>;
const knownQaReference="8e334afd-41e7-4a17-9e0d-c675a56175c5";
export function isKnownQaEnquiry(record:EnquiryRecord){return record.id===knownQaReference;}
export function enquiryDemand(records:EnquiryRecord[],days:string[]){
 const selected=records.filter(record=>!isKnownQaEnquiry(record)&&days.includes(indiaDay(Date.parse(record.createdAt))));
 const services=new Map<string,number>();
 for(const record of selected)services.set(record.service,(services.get(record.service)||0)+1);
 return {total:selected.length,services:[...services].sort((a,b)=>b[1]-a[1])};
}
const cell=(raw:string|number)=>{
 let text=String(raw);
 // Prevent spreadsheet formula injection even if a category ever becomes externally supplied.
 if(/^[=+@\-\t\r\n]/.test(text))text="'"+text;
 return '"'+text.replaceAll('"','""')+'"';
};
export function usageCsv(usage:Usage,warning?:string){
 const rows:(string|number)[][]=[["Report","Category","Recorded intervals / count","Active seconds","Estimated entry observations","30s+ intervals","Contact or project intent intervals","Successful form-submission intervals","Deep-scroll intervals"]];
 for(const row of usage.daily)rows.push(["Daily",row.day,row.samples,row.seconds,"","","","",""]);
 for(const [area,m] of usage.areas)rows.push(["Section",area,m.samples,m.seconds,"","","","",""]);
 for(const [action,n] of usage.actions)rows.push(["Named action",action,n,"","","","","",""]);
 for(const [kind,metrics] of [["Published page",usage.insights.pages],["Acquisition channel",usage.insights.channels],["Recognized campaign",usage.insights.campaigns||{}]] as const){
  for(const [key,m] of Object.entries(metrics))rows.push([kind,key,m.samples,m.seconds,m.entries,m.engaged,m.intent,m.submitted,m.deep]);
 }
 for(const [kind,metrics] of [["Screen band",usage.insights.screens],["Scroll band",usage.insights.scroll],["Active time band",usage.insights.times],["Reporting time (IST)",usage.insights.dayparts],["Observed navigation",usage.insights.transitions]] as const){
  for(const [key,n] of Object.entries(metrics))rows.push([kind,key,n,"","","","","",""]);
 }
 rows.push(["Coverage","Expanded dimension intervals",usage.insights.samples,"","","","","",""],["Coverage","All recorded intervals",usage.samples,"","","","","",""],["Coverage","Days with daily cap reached",usage.cappedDays,"","","","","",""]);
 if(warning)rows.push(["Coverage warning",warning,"","","","","","",""]);
 return rows.map(row=>row.map(cell).join(",")).join("\r\n")+"\r\n";
}
