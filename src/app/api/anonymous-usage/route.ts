import { usageSampleSchema } from "@/lib/anonymous-usage";
import { saveAnonymousUsage } from "@/lib/anonymous-usage-storage";
import { readJsonRequest } from "@/lib/request-json";
import { allowPublicRequest,rateLimitResponse } from "@/lib/public-rate-limit";
import sitemap from "../../sitemap";
const approvedPages=new Set([...sitemap().map(item=>new URL(item.url).pathname),"/predictor"]);
export const runtime="nodejs";
export const dynamic="force-dynamic";
const empty=()=>new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
const json=(error:string,status:number)=>Response.json({error},{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
 if(new URL(request.url).origin!=="https://gvbtech.in"||request.headers.get("origin")!=="https://gvbtech.in"||request.headers.get("sec-fetch-site")==="cross-site")return json("Cross-origin request denied",403);
 if(request.headers.get("sec-gpc")==="1"||request.headers.get("dnt")==="1")return empty();
 if(!allowPublicRequest(request,"anonymous-usage"))return rateLimitResponse();
 const body=await readJsonRequest(request,1000);
 if(!body.ok)return json(body.error,body.status);
 const parsed=usageSampleSchema.safeParse(body.value);
 if(!parsed.success||parsed.data.context&&!approvedPages.has(parsed.data.context.page))return json("Invalid anonymous usage sample",400);
 try{await saveAnonymousUsage(parsed.data);return empty();}
 catch(error){console.error("Anonymous usage storage failed",error instanceof Error?error.name:"unknown");return json("Usage storage unavailable",503);}
}
