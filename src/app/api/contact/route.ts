import { readJsonRequest } from "@/lib/request-json";
import { allowPublicRequest,rateLimitResponse } from "@/lib/public-rate-limit";
import { enquirySchema,saveEnquiry } from "@/lib/website-data";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
 if(request.headers.get("sec-fetch-site")==="cross-site"||new URL(request.url).origin!=="https://gvbtech.in"||request.headers.get("origin")!=="https://gvbtech.in")return json({error:"Cross-origin request denied."},403);
 if(!allowPublicRequest(request,"contact"))return rateLimitResponse();
 try{
  const body=await readJsonRequest(request);
  if(!body.ok)return json({error:body.error},body.status);
  const parsed=enquirySchema.safeParse(body.value);
  if(!parsed.success)return json({error:"Invalid form fields"},400);
  const {website,...enquiry}=parsed.data;
  if(website)return json({success:true});
  const record=await saveEnquiry(enquiry);
  return json({success:true,reference:record.id,message:"Thank you. Your message has been received."});
 }catch(error){
  console.error("Contact submission failed",error instanceof Error?error.name:"unknown");
  return json({error:"Unable to process your request"},503);
 }
}
