import {test} from "node:test";
import assert from "node:assert/strict";
import {pageMetadata,siteUrl,articleData,jsonLd,breadcrumbs} from "../src/lib/seo.ts";
import {servicePages,validEnquiryService} from "../src/lib/service-pages.ts";
import {publicPath,summarizeEngagement} from "../src/lib/website-analytics.ts";
test("service landing pages use unique search titles, descriptions and absolute canonical URLs",()=>{
 const pages=servicePages.map(s=>pageMetadata("/services/"+s.slug,s.name+" in India",s.description));
 for(const key of ["title","description"])assert.equal(new Set(pages.map(p=>p[key])).size,servicePages.length);
 for(let i=0;i<pages.length;i++){const path="/services/"+servicePages[i].slug;assert.equal(pages[i].alternates.canonical,siteUrl+path);assert.equal(pages[i].openGraph.url,siteUrl+path);assert.equal(publicPath(path),path);assert.equal(validEnquiryService(servicePages[i].service),servicePages[i].service);}
 assert.equal(validEnquiryService("javascript:alert(1)"),"not-sure");
 assert.equal(validEnquiryService(["web-app","dashboards"]),"not-sure");
});
test("article and breadcrumb schema uses canonical URLs and no fabricated date",()=>{
 const path="/blog/example";const data=articleData(path,"Example","Discussion");assert.equal(data.mainEntityOfPage,siteUrl+path);assert.equal("datePublished" in data,false);
 assert.equal(articleData(path,"Example","Discussion","2026-12-01T12:00:00Z").datePublished,"2026-12-01T12:00:00Z");
 assert.equal(breadcrumbs([{name:"Journal",path:"/blog"}]).itemListElement[1].position,2);
 assert.equal(jsonLd({x:"</script>"}).includes("<"),false);
});
test("conversion uses unique sessions, not event counts, and separates contact clicks",()=>{
 const base={startedAt:Date.parse("2026-12-07T02:00:00Z"),visitorId:"v1",sequence:1,seconds:20,source:"LinkedIn",device:"Desktop / large screen",pages:[{path:"/contact",views:1,seconds:20}]};
 const a={...base,sessionId:"a",events:[{name:"enquiry_submitted",count:2},{name:"phone_click",count:1}]};
 const b={...base,sessionId:"b",source:"Google",events:[{name:"contact_cta",count:2}]};
 const report=summarizeEngagement([a,b,a],["2026-12-07"]);
 assert.deepEqual(report.conversion,{contact:2,enquiries:1,directContact:1});assert.equal(report.sessions,2);assert.equal(report.conversionBySource.find(x=>x.source==="LinkedIn").enquiries,1);
});
