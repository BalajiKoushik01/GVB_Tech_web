import type {NextRequest} from "next/server";
export const CANONICAL_ORIGIN="https://gvbtech.in";
export const PRIVATE_HEADERS={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
export async function authorizeWebsiteAdmin(request:NextRequest,fetcher:typeof fetch=fetch):Promise<"ok"|"unauthorized"|"unavailable">{
 if(new URL(request.url).origin!==CANONICAL_ORIGIN)return "unauthorized";
 const session=request.cookies.get("__Host-gvb_finance_session")?.value;
 if(!session||!/^[0-9a-f]{64}$/.test(session))return "unauthorized";
 const site=process.env.GVB_FINANCE_SITE_URL,token=process.env.GVB_FINANCE_SITE_AUTH,key=process.env.GVB_FINANCE_GATEWAY_KEY;
 if(!site||!token||!key)return "unavailable";
 try{
  const origin=new URL(site);
  if(origin.protocol!=="https:"||origin.pathname!=="/"||origin.search||origin.hash||origin.username||origin.password)return "unavailable";
  const r=await fetcher(new URL("/_gvb-admin/authorize",origin),{headers:{"OAI-Sites-Authorization":"Bearer "+token,"X-GVB-Gateway-Key":key,"X-GVB-Origin-OK":"1","X-GVB-Client-IP":(request.headers.get("x-vercel-forwarded-for")||"unknown").split(",")[0].trim().slice(0,100),"cookie":"__Host-gvb_finance_session="+session},cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(6000)});
  return r.status===204?"ok":r.status===401||r.status===403?"unauthorized":"unavailable";
 }catch{return "unavailable";}
}
