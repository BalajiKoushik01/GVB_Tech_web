import {test} from "node:test";
import assert from "node:assert/strict";
import {trafficChannel, marketingCampaign, screenBand, scrollBand,timeBand,daypart} from "../src/lib/business-insights.ts";
import {enquiryDemand,usageCsv} from "../src/lib/business-insights-report.ts";
import {addSample,emptyUsageDay,summarizeUsage} from "../src/lib/anonymous-usage.ts";
test("traffic-source categorization ignores arbitrary raw UTM values and spoofed host suffixes",()=>{
 assert.equal(trafficChannel("https://www.linkedin.com/company/private","unrecognized_name",null),"LinkedIn");
 assert.equal(trafficChannel("","whatsapp",null),"WhatsApp");
 assert.equal(trafficChannel("","personal@example.test",null),"Direct / unattributed");
 assert.equal(trafficChannel("https://linkedin.com.evil.test/private",null,null),"Other referral");
 assert.equal(trafficChannel("https://gvbtech.in/blog",null,null),"Internal navigation");
 assert.equal(trafficChannel("","__proto__",null),"Direct / unattributed");
 assert.equal(trafficChannel("","", "email"),"Email");
 assert.equal(marketingCampaign("public-tools"),"Public tools");assert.equal(marketingCampaign("private-person"),undefined);
});
test("only coarse time, screen, and scroll bands are derived",()=>{
 assert.equal(screenBand(390),"Small screen");assert.equal(screenBand(1024),"Large screen");
 assert.equal(scrollBand(100,false),"Not scrollable");assert.equal(scrollBand(80,true),"75–100%");
 assert.equal(timeBand(30),"30–59s");assert.equal(timeBand(120),"2–5 min");
 assert.equal(daypart(Date.parse("2026-12-07T18:30:00Z")),"00–06 IST");
});
test("lead demand excludes the known QA enquiry and respects IST date filter",()=>{
 const input=[{id:"a",service:"dashboards",createdAt:"2026-12-07T03:00:00Z"},{id:"b",service:"dashboards",createdAt:"2026-12-06T19:00:00Z"},{id:"c",service:"web-app",createdAt:"2026-12-06T03:00:00Z"},{id:"8e334afd-41e7-4a17-9e0d-c675a56175c5",service:"web-app",createdAt:"2026-12-07T01:00:00Z"}];
 assert.deepEqual(enquiryDemand(input,["2026-12-07"]),{total:2,services:[["dashboards",2]]});
});
test("CSV includes aggregate data and coverage but not individual identity or any raw request content",()=>{
 const s={area:"Contact",seconds:10,actions:["enquiry_started"],context:{page:"/contact",channel:"Google",campaign:"Public tools",screen:"Small screen",scroll:"25–49%",entry:true}};
 const usage=summarizeUsage([addSample(emptyUsageDay("2026-12-07"),s)],["2026-12-07"]);
 const csv=usageCsv(usage);
 assert.match(csv,/"Published page","\/contact","1","10","1"/);
 assert.match(csv,/"Acquisition channel","Google","1"/);
 assert.match(csv,/"Recognized campaign","Public tools","1"/);
 assert.match(csv,/"Coverage","Expanded dimension intervals","1"/);
 assert.doesNotMatch(csv,/visitorId|sessionId|name@example/);
});
