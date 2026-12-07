import {test} from "node:test";
import assert from "node:assert/strict";
import {DAILY_LIMIT,usageSampleSchema,usageDaySchema,publicArea,emptyUsageDay,addSample,summarizeUsage} from "../src/lib/anonymous-usage.ts";
const sample={area:"Workflow calculator",seconds:20,actions:["calculator_changed","contact_cta"]};
test("anonymous samples reject identifying data, arbitrary keys, exact timestamps and unbounded fields",()=>{
 assert.equal(usageSampleSchema.safeParse(sample).success,true);
 for(const value of [{...sample,email:"private@example.test"},{...sample,sessionId:"secret"},{...sample,pathname:"/contact?name=secret"},{...sample,ip:"192.0.2.1"},{...sample,seconds:23},{...sample,seconds:310},{...sample,actions:["typed text"]},{...sample,actions:["contact_cta","contact_cta"]},{area:"Home",seconds:0,actions:[]}])assert.equal(usageSampleSchema.safeParse(value).success,false);
});
test("only broad public page categories are used, never private routes or full URLs",()=>{
 assert.equal(publicArea("/blog/example"),"Journal");
 assert.equal(publicArea("/tools/weavecore"),"WeaveCore");
 for(const path of ["/admin","/admin/website","/api/contact","/contact?email=secret","https://gvbtech.in/","/unknown"])assert.equal(publicArea(path),null,path);
});
test("the stored object contains daily rollups only and stops at the daily budget",()=>{
 let row=emptyUsageDay("2026-12-07");
 for(let i=0;i<DAILY_LIMIT;i++)row=addSample(row,sample);
 assert.equal(usageDaySchema.safeParse(row).success,true);
 assert.equal(row.samples,DAILY_LIMIT);
 assert.equal(row.areas["Workflow calculator"].seconds,DAILY_LIMIT*20);
 assert.equal(row.actions.contact_cta,DAILY_LIMIT);
 assert.equal(addSample(row,sample),null);
 assert.deepEqual(Object.keys(row).sort(),["actions","areas","day","samples"]);
});
test("aggregate activity is summarized without user or session metrics",()=>{
 const a=addSample(emptyUsageDay("2026-12-07"),sample);
 const b=addSample(emptyUsageDay("2026-12-08"),{area:"Markets",seconds:10,actions:[]});
 const report=summarizeUsage([a,b],["2026-12-07","2026-12-08"]);
 assert.equal(report.samples,2);assert.equal(report.seconds,30);assert.equal(report.areas.length,2);
 assert.equal(report.actions.find(([n])=>n==="contact_cta")[1],1);
 assert.equal("visitors" in report,false);assert.equal("sessions" in report,false);
});
test("expanded observations accept bounded public context and zero active time, not raw data",()=>{
 const contextual={area:"Journal",seconds:0,actions:[],context:{page:"/blog/example",channel:"LinkedIn",screen:"Small screen",scroll:"0–24%",entry:true,nextArea:"Services"}};
 assert.equal(usageSampleSchema.safeParse(contextual).success,true);
 for(const context of [{...contextual.context,page:"/blog/name?email=private"},{...contextual.context,page:"/admin/website"},{...contextual.context,channel:"custom-name@example.test"},{...contextual.context,visitorId:"secret"},{...contextual.context,nextArea:"private"},{...contextual.context,page:"/contact"},{...contextual.context,scroll:"93.1425%"},{...contextual.context,deviceId:"secret"}])assert.equal(usageSampleSchema.safeParse({...contextual,context}).success,false,JSON.stringify(context));
});
test("expanded rollups preserve legacy totals, summarize channel and page metrics independently and never retain sample objects",()=>{
 const legacy=addSample(emptyUsageDay("2026-12-07"),sample);
 const observation={area:"Journal",seconds:40,actions:["contact_cta"],context:{page:"/blog/example",channel:"LinkedIn",screen:"Small screen",scroll:"75–100%",entry:true,nextArea:"Services"}};
 const row=addSample(legacy,observation,Date.parse("2026-12-07T06:25:00Z"));
 assert.equal(usageDaySchema.safeParse(row).success,true);
 assert.equal(row.samples,2);assert.equal(row.insights.samples,1);
 assert.deepEqual(row.insights.pages["/blog/example"],{samples:1,seconds:40,entries:1,engaged:1,intent:1,submitted:0,deep:1});
 assert.equal(row.insights.transitions["Journal → Services"],1);
 assert.equal(row.insights.dayparts["06–12 IST"],1);
 assert.equal(row.insights.scroll["75–100%"],1);
 const next=addSample(emptyUsageDay("2026-12-08"),{...observation,seconds:0,actions:["enquiry_submitted"],context:{...observation.context,entry:false}},Date.parse("2026-12-08T01:00:00Z"));
 const summary=summarizeUsage([row,next],["2026-12-07","2026-12-08"]);
 assert.equal(summary.samples,3);assert.equal(summary.insights.samples,2);
 assert.equal(summary.insights.pages["/blog/example"].seconds,40);
 assert.equal(summary.insights.channels.LinkedIn.entries,1);
 assert.equal(summary.insights.channels.LinkedIn.submitted,1);
 assert.equal(summary.insights.times["Under 10s"],1);
 assert.equal("context" in row,false);assert.equal("visitorId" in row,false);
});
