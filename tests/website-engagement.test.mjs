import { test } from "node:test";
import assert from "node:assert/strict";
import { publicPath, trafficSource, isAction, indiaDay, summarizeEngagement } from "../src/lib/website-analytics.ts";
import { authorizeWebsiteAdmin, PRIVATE_HEADERS } from "../src/lib/website-admin-auth.ts";

const start=Date.parse("2026-12-06T08:00:00Z");
const base={sessionId:"s1",visitorId:"visitor1",startedAt:start,sequence:1,seconds:10,source:"LinkedIn",device:"Mobile / small screen",pages:[{path:"/",views:1,seconds:10}],events:[]};
test("only public page paths and named actions are accepted",()=>{
 assert.equal(publicPath("/tools/workflow-estimator"),"/tools/workflow-estimator");
 assert.equal(publicPath("/blog/how-to-read-an-indian-market-update"),"/blog/how-to-read-an-indian-market-update");
 for(const unsafe of ["/admin","/admin/finance","/api/contact","/contact?email=test","/blog/name%40example.com","/blog/slug#hash","https://gvbtech.in/","/unknown"])assert.equal(publicPath(unsafe),null,unsafe);
 assert.equal(isAction("calculator_changed"),true);
 assert.equal(isAction("some typed text"),false);
});
test("traffic sources are bucketed without storing full URLs or arbitrary UTM strings",()=>{
 assert.equal(trafficSource("https://www.linkedin.com/post/secret",null),"LinkedIn");
 assert.equal(trafficSource("https://www.google.co.in/search?q=private",null),"Google");
 assert.equal(trafficSource("https://gvbtech.in/blog",null),"Direct / unattributed");
 assert.equal(trafficSource("https://linkedin.com.evil.example/private",null),"Other referral");
 assert.equal(trafficSource("","linkedin"),"LinkedIn");
 assert.equal(trafficSource("","private_name"),"Direct / unattributed");
});
test("India day boundary is UTC+05:30",()=>{
 assert.equal(indiaDay(Date.parse("2026-12-05T18:29:59Z")),"2026-12-05");
 assert.equal(indiaDay(Date.parse("2026-12-05T18:30:00Z")),"2026-12-06");
});
test("newest snapshot wins, visitors are deduplicated, and averages use sessions",()=>{
 const latest={...base,sequence:3,seconds:130,pages:[{path:"/",views:1,seconds:30},{path:"/tools/workflow-estimator",views:2,seconds:100}],events:[{name:"calculator_changed",count:1}]};
 const second={...base,sessionId:"s2",seconds:70,pages:[{path:"/blog",views:1,seconds:70}],events:[{name:"journal_search",count:1}]};
 const report=summarizeEngagement([latest,base,second],["2026-12-05","2026-12-06"]);
 assert.equal(report.visitors,1);assert.equal(report.sessions,2);assert.equal(report.pageViews,4);
 assert.equal(report.seconds,200);assert.equal(report.averageSeconds,100);assert.equal(report.daily[0].sessions,0);assert.equal(report.daily[1].visitors,1);
 assert.equal(report.pages[0].path,"/tools/workflow-estimator");assert.equal(report.events.length,2);
});
test("empty interval and outside-range records do not inflate usage",()=>{
 const report=summarizeEngagement([base],["2026-12-01"]);
 assert.equal(report.sessions,0);assert.equal(report.averageSeconds,0);assert.equal(report.pageViews,0);
});
test("anonymous and cross-origin admin requests fail closed without upstream call",async()=>{
 let calls=0;const fetcher=async()=>{calls++;return new Response(null,{status:204})};
 const req=(url,value)=>({url,cookies:{get:()=>value?{value}:undefined},headers:new Headers()});
 assert.equal(await authorizeWebsiteAdmin(req("https://gvbtech.in/admin/website",undefined),fetcher),"unauthorized");
 assert.equal(await authorizeWebsiteAdmin(req("https://gvbtech.in/admin/website","bad"),fetcher),"unauthorized");
 assert.equal(await authorizeWebsiteAdmin(req("https://preview.vercel.app/admin/website","a".repeat(64)),fetcher),"unauthorized");
 assert.equal(calls,0);assert.equal(PRIVATE_HEADERS["Cache-Control"],"private, no-store");assert.match(PRIVATE_HEADERS["Content-Security-Policy"],/default-src 'none'/);
});
test("admin login must successfully verify with the existing authorization service",async()=>{
 const env={GVB_FINANCE_SITE_URL:process.env.GVB_FINANCE_SITE_URL,GVB_FINANCE_SITE_AUTH:process.env.GVB_FINANCE_SITE_AUTH,GVB_FINANCE_GATEWAY_KEY:process.env.GVB_FINANCE_GATEWAY_KEY};
 try {
  process.env.GVB_FINANCE_SITE_URL="https://finance.example.test";process.env.GVB_FINANCE_SITE_AUTH="fictional-service-token";process.env.GVB_FINANCE_GATEWAY_KEY="fictional-gateway-token";
  const req={url:"https://gvbtech.in/admin/website",cookies:{get:()=>({value:"a".repeat(64)})},headers:new Headers()};
  const okay=await authorizeWebsiteAdmin(req,async(url,config)=>{assert.equal(String(url),"https://finance.example.test/_gvb-admin/authorize");assert.equal(config.redirect,"manual");assert.equal(config.headers.cookie,"__Host-gvb_finance_session="+"a".repeat(64));return new Response(null,{status:204});});
  assert.equal(okay,"ok");
  assert.equal(await authorizeWebsiteAdmin(req,async()=>new Response(null,{status:401})),"unauthorized");
  assert.equal(await authorizeWebsiteAdmin(req,async()=>new Response(null,{status:302})),"unavailable");
  assert.equal(await authorizeWebsiteAdmin(req,async()=>{throw new Error("network")}),"unavailable");
 }finally{for(const [key,value] of Object.entries(env))if(value===undefined)delete process.env[key];else process.env[key]=value;}
});
