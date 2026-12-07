import type { NextRequest } from "next/server";
import { authorizeWebsiteAdmin, PRIVATE_HEADERS } from "@/lib/website-admin-auth";
import { readEngagement,readEnquiries,reportDays } from "@/lib/website-data";
import { readAnonymousUsage } from "@/lib/anonymous-usage-storage";
import { usageCsv } from "@/lib/business-insights-report";
import { summarizeUsage } from "@/lib/anonymous-usage";
import { summarizeEngagement } from "@/lib/website-analytics";
import { renderDashboard,renderAdminNotice } from "@/lib/website-dashboard";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
function html(body:string,status=200){return new Response(body,{status,headers:{...PRIVATE_HEADERS,"Content-Type":"text/html; charset=utf-8"}});}
type Input=Parameters<typeof renderDashboard>[0];
// Only authenticated callers can enter the cache. Avoid repeated storage operations when
// an administrator refreshes the report. No HTML or contact contents are cached publicly.
const cache=new Map<number,{at:number,input:Input}>();
export async function GET(request:NextRequest){
 const authorized=await authorizeWebsiteAdmin(request);
 if(authorized!=="ok")return html(renderAdminNotice(authorized==="unauthorized"?"Admin sign-in is required.":"The admin authorization service is temporarily unavailable."),authorized==="unauthorized"?401:503);
 const days=request.nextUrl.searchParams.get("days")==="7"?7:30;
 const exportCsv=request.nextUrl.searchParams.get("format")==="csv";
 const respond=(input:Input)=>exportCsv?(input.usage?new Response("\uFEFF"+usageCsv(input.usage,input.usageWarning),{headers:{...PRIVATE_HEADERS,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="gvb-anonymous-analytics-${days}d.csv"`}}):html(renderAdminNotice("Analytics export is temporarily unavailable."),503)):html(renderDashboard(input));
 const cached=cache.get(days);
 if(cached&&Date.now()-cached.at<30000)return respond(cached.input);
 const dates=reportDays(days);
 if(exportCsv){
  try{const data=await readAnonymousUsage(dates);return respond({days,report:null,records:null,usage:summarizeUsage(data.rows,dates),usageWarning:data.failures?"Some rollups could not be read; counts may be incomplete.":undefined});}
  catch{return html(renderAdminNotice("Analytics export is temporarily unavailable."),503);}
 }
 const [engagement,enquiries,usage]=await Promise.allSettled([readEngagement(dates),readEnquiries(),readAnonymousUsage(dates)]);
 const input:Input={days,report:null,records:null,usage:null};
 if(usage.status==="fulfilled"){input.usage=summarizeUsage(usage.value.rows,dates);if(usage.value.failures)input.usageWarning="Some daily usage rollups could not be read; counts may be incomplete.";}else{input.usageWarning="Anonymous statistics storage is temporarily unavailable.";console.error("Anonymous usage read failed");}
 if(engagement.status==="fulfilled"){
  input.report=summarizeEngagement(engagement.value.results,dates);
  if(engagement.value.truncated||engagement.value.failures)input.analyticsWarning="Some records could not be included or the report reached its size limit; totals may be incomplete.";
 }else{input.analyticsWarning="Engagement storage is temporarily unavailable.";console.error("Website analytics read failed");}
 if(enquiries.status==="fulfilled"){
  input.records=enquiries.value.records;
  if(enquiries.value.truncated||enquiries.value.failures)input.enquiryWarning="Only the most recent available records are shown, or some records could not be read.";
 }else{input.enquiryWarning="Enquiry storage is temporarily unavailable.";console.error("Website enquiries read failed");}
 cache.set(days,{at:Date.now(),input});
 return respond(input);
}
