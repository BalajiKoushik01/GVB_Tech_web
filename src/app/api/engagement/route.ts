import { engagementSchema, saveEngagement, validEngagementTime } from "@/lib/website-data";
import { readJsonRequest } from "@/lib/request-json";
import { allowPublicRequest,rateLimitResponse } from "@/lib/public-rate-limit";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
 if(new URL(request.url).origin!=="https://gvbtech.in"||request.headers.get("origin")!=="https://gvbtech.in"||request.headers.get("sec-fetch-site")==="cross-site")return json({error:"Cross-origin request denied"},403);
 if(request.headers.get("sec-gpc")==="1"||request.headers.get("dnt")==="1")return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
 if(!allowPublicRequest(request,"engagement"))return rateLimitResponse();
 const body=await readJsonRequest(request,10_000);
 if(!body.ok)return json({error:body.error},body.status);
 const parsed=engagementSchema.safeParse(body.value);
 if(!parsed.success||!validEngagementTime(parsed.data))return json({error:"Invalid engagement metrics"},400);
 try{await saveEngagement(parsed.data);return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});}
 catch(error){console.error("Engagement storage failed",error instanceof Error?error.name:"unknown");return json({error:"Engagement storage unavailable"},503);}
}
