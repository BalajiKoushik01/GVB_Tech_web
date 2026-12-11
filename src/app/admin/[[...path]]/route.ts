import {NextRequest} from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const domain = "https://gvbtech.in";
const cookieName = "__Host-gvb_finance_session";
const prefix = "/admin";
const protectedAssets = new Set([
 "/favicon.svg", "/static/bank-template.csv",
 "/vendor/pdf.min.mjs", "/vendor/pdf.worker.min.mjs",
 "/vendor/tesseract.min.js", "/vendor/tess-worker.min.js",
 "/vendor/tesseract-core-lstm.js", "/vendor/tesseract-core-lstm.wasm",
 "/vendor/lang/eng.traineddata.gz",
]);
const safeHeaders = {
 "Cache-Control": "private, no-store",
 "X-Robots-Tag": "noindex, nofollow",
 "X-Content-Type-Options": "nosniff",
 "Referrer-Policy": "no-referrer",
 "X-Frame-Options": "DENY",
 "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), browsing-topics=()",
 "Cross-Origin-Resource-Policy": "same-origin",
 "Content-Security-Policy": "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob:; worker-src 'self' blob:; media-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
};
function fail(status:number, message:string) {
 return new Response(message, {status, headers:{...safeHeaders,"Content-Type":"text/plain; charset=utf-8"}});
}
function relayResponse(upstream:Response, fromLogin = false) {
 const headers = new Headers(safeHeaders);
 for (const key of ["content-type","content-disposition","set-cookie","location","retry-after"]) {
  const value = upstream.headers.get(key);
  if (value) {
   if(key==="location"&&!["/admin","/admin/finance"].includes(value)) return fail(502,"Unexpected finance service redirect.");
   headers.set(key, fromLogin && key === "location" && upstream.status === 303 && value === "/admin/finance" ? "/admin/workspace" : value);
  }
 }
 return new Response(upstream.status===204||upstream.status===304?null:upstream.body,{status:upstream.status,headers});
}
async function relay(request:NextRequest) {
 const url = new URL(request.url);
 // This portal is intended only for the custom business domain, not preview deployments.
 if (url.origin !== domain) {
  if(["GET","HEAD"].includes(request.method))return Response.redirect(domain + url.pathname + url.search, 308);
  return fail(403, "Use the official GVB Tech website to sign in.");
 }
 const unsafe = !["GET","HEAD"].includes(request.method);
 if(!["GET","HEAD","POST","PUT","DELETE"].includes(request.method))return fail(405,"Method not allowed.");
 const origin = request.headers.get("origin");
 const fetchSite = request.headers.get("sec-fetch-site");
 const referrer = request.headers.get("referer");
 let trustedReferrer = false;
 try { trustedReferrer = !!referrer && new URL(referrer).origin === domain; } catch {}
 // A same-origin form can send an absent or null Origin under strict referrer policies.
 // Never accept an explicitly different origin or cross-site fetch metadata.
 const sameOrigin = origin === domain || ((!origin || origin === "null") && (fetchSite === "same-origin" || (!origin && trustedReferrer)));
 if (unsafe && (!sameOrigin || fetchSite === "cross-site"))
  return fail(403,"Cross-site request denied.");
 const site = process.env.GVB_FINANCE_SITE_URL;
 const token = process.env.GVB_FINANCE_SITE_AUTH;
 const gatewayKey = process.env.GVB_FINANCE_GATEWAY_KEY;
 if (!site || !token || !gatewayKey) return fail(503,"Private finance service has not been connected.");
 let siteOrigin:URL;
 try {
  siteOrigin = new URL(site);
  if(siteOrigin.protocol!=="https:" || siteOrigin.pathname!=="/" || siteOrigin.search || siteOrigin.hash)throw new Error();
 } catch {return fail(503,"Private finance service configuration is invalid.");}
 const path = url.pathname.slice(prefix.length) || "/";
 const cap = path==="/login"?8192:30*1024*1024;
 const reportedLength=request.headers.get("content-length");
 if(reportedLength && (!/^\d+$/.test(reportedLength)||Number(reportedLength)>cap))return fail(413,"Request too large.");
 if(path==="/login"&&unsafe&&!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get("content-type")||""))return fail(415,"Unsupported login form.");
 // Shortcut to the existing authenticated finance workspace; no data is exposed here.
 if(path==="/finance/reimbursements" && !unsafe) {
  return new Response(null,{status:307,headers:{...safeHeaders,Location:"/admin/finance#reimbursements"}});
 }
 // Do not implement a general-purpose proxy or forward arbitrary paths.
 const valid = ["/","/login","/logout","/finance","/finance/","/finance/static/style.css","/finance/static/app.js","/finance/static/document-tools.js"].includes(path) || /^\/finance\/api\/[a-z0-9_\-/]+$/i.test(path);
 const asset = path.startsWith("/finance/") ? path.slice("/finance".length) : "";
 if(!valid && !protectedAssets.has(asset))return fail(404,"Not found.");
 if(protectedAssets.has(asset) && unsafe)return fail(405,"Method not allowed.");
 // Only forward the admin session cookie, never other website cookies, user headers,
 // or user-supplied service credentials. HTTPS service credentials remain server-only.
 const headers = new Headers({
  "OAI-Sites-Authorization": "Bearer " + token,
  "X-GVB-Gateway-Key": gatewayKey,
  "X-GVB-Origin-OK": "1",
  "X-GVB-Client-IP": (request.headers.get("x-vercel-forwarded-for") || "unknown").split(",")[0].trim(),
 });
 const session=request.cookies.get(cookieName)?.value;
 if(session && /^[0-9a-f]{64}$/.test(session)) headers.set("cookie",cookieName+"="+session);
 else if(path.startsWith("/finance/api/")||protectedAssets.has(asset))return fail(401,"Admin access required.");
 const contentType=request.headers.get("content-type");
 if(contentType)headers.set("content-type",contentType);
 try {
  if(protectedAssets.has(asset)) {
   const auth=await fetch(new URL("/_gvb-admin/authorize",siteOrigin),{headers,cache:"no-store",redirect:"manual"});
   if(auth.status!==204)return fail(auth.status===401?401:502,"Admin access required.");
   // Static OCR/PDF assets contain no user data; fetch only explicitly allowlisted files.
   const assetHeaders=new Headers({"OAI-Sites-Authorization":"Bearer "+token});
   return relayResponse(await fetch(new URL(asset,siteOrigin),{headers:assetHeaders,cache:"no-store",redirect:"manual"}));
  }
  const dest = new URL("/_gvb-admin"+path,siteOrigin);dest.search=url.search;
  const init:RequestInit & {duplex?: "half"}={method:request.method,headers,cache:"no-store",redirect:"manual"};
  if(unsafe) {
   let received=0;
   init.body=request.body?.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({transform(chunk,controller){received+=chunk.byteLength;if(received>cap)controller.error(new Error("Request exceeded size limit"));else controller.enqueue(chunk);}}))||null;
   init.duplex="half";
  }
  return relayResponse(await fetch(dest,init), path === "/login" && request.method === "POST");
 } catch {return fail(503,"The private finance service is temporarily unavailable.");}
}
export const GET=relay;
export const HEAD=relay;
export const POST=relay;
export const PUT=relay;
export const DELETE=relay;
