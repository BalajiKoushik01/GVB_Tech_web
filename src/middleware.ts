import {NextResponse, type NextRequest} from "next/server";
export function middleware(request: NextRequest){
 const response=NextResponse.next();
 const isAdmin=request.nextUrl.pathname==="/admin"||request.nextUrl.pathname.startsWith("/admin/");
 const policy=(isAdmin?["default-src 'self'","script-src 'self' 'wasm-unsafe-eval'","script-src-attr 'none'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self' data:","connect-src 'self' blob:","worker-src 'self' blob:","media-src 'self' blob: data:","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'","upgrade-insecure-requests"]:["default-src 'self'","script-src 'self' 'unsafe-inline'","script-src-attr 'none'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https:","font-src 'self' data:","connect-src 'self' https://vitals.vercel-insights.com https://*.vercel-insights.com","frame-src https://drive.google.com","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'","upgrade-insecure-requests"]).join("; ");
 response.headers.set("Content-Security-Policy",policy);
 response.headers.set("X-Content-Type-Options","nosniff");
 response.headers.set("Referrer-Policy",isAdmin?"same-origin":"strict-origin-when-cross-origin");
 response.headers.set("Permissions-Policy",isAdmin?"camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), browsing-topics=()":"camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()");
 response.headers.set("X-Frame-Options","DENY");
 if(isAdmin){response.headers.set("Cross-Origin-Resource-Policy","same-origin");response.headers.set("X-Robots-Tag","noindex, nofollow");response.headers.set("Cache-Control","private, no-store");}
 return response;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico).*)"]};
