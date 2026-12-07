// Best-effort application-layer throttling per server instance. Edge WAF remains
// necessary for coordinated/distributed abuse. No request content or raw IP is stored.
import { createHash } from "node:crypto";
type Bucket={count:number;expires:number};
const buckets=new Map<string,Bucket>();
const maxBuckets=4096;
export function allowPublicRequest(request:Request, endpoint:"chat"|"contact"|"engagement"|"anonymous-usage", t=Date.now()) {
  const windowMs=10*60*1000;
  const limit=endpoint==="chat"?18:endpoint==="engagement"?30:endpoint==="anonymous-usage"?15:6;
  for(const [key,b] of buckets)if(b.expires<=t)buckets.delete(key);
  // Trust only Vercel's platform-provided forwarding header, not arbitrary X-Forwarded-For.
  const ip=(request.headers.get("x-vercel-forwarded-for")||"").split(",")[0].trim().slice(0,100);
  const global=endpoint+":global";
  const key=ip?endpoint+":"+createHash("sha256").update(ip).digest("hex"):null;
  const g=buckets.get(global)||{count:0,expires:t+windowMs};
  const user=key?(buckets.get(key)||{count:0,expires:t+windowMs}):null;
  if(g.count>=(endpoint==="engagement"||endpoint==="anonymous-usage"?100:250)||(user&&user.count>=limit)||(key&&!buckets.has(key)&&buckets.size>=maxBuckets))return false;
  g.count++;buckets.set(global,g);
  if(key&&user){user.count++;buckets.set(key,user);}
  return true;
}
export function rateLimitResponse(){
  return Response.json({error:"Too many requests. Please try again in a few minutes."},{status:429,headers:{"Cache-Control":"no-store","Retry-After":"600"}});
}
