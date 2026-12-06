import type { NextRequest } from "next/server";
import { authorizeWebsiteAdmin, PRIVATE_HEADERS } from "@/lib/website-admin-auth";
import { readEngagement,readEnquiries,reportDays } from "@/lib/website-data";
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
 const cached=cache.get(days);
 if(cached&&Date.now()-cached.at<30000)return html(renderDashboard(cached.input));
 const dates=reportDays(days);
 const [engagement,enquiries]=await Promise.allSettled([readEngagement(dates),readEnquiries()]);
 const input:Input={days,report:null,records:null};
 if(engagement.status==="fulfilled"){
  input.report=summarizeEngagement(engagement.value.results,dates);
  if(engagement.value.truncated||engagement.value.failures)input.analyticsWarning="Some records could not be included or the report reached its size limit; totals may be incomplete.";
 }else{input.analyticsWarning="Engagement storage is temporarily unavailable.";console.error("Website analytics read failed");}
 if(enquiries.status==="fulfilled"){
  input.records=enquiries.value.records;
  if(enquiries.value.truncated||enquiries.value.failures)input.enquiryWarning="Only the most recent available records are shown, or some records could not be read.";
 }else{input.enquiryWarning="Enquiry storage is temporarily unavailable.";console.error("Website enquiries read failed");}
 cache.set(days,{at:Date.now(),input});
 return html(renderDashboard(input));
}
