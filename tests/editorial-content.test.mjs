import {test} from "node:test";
import assert from "node:assert/strict";
import {articles} from "../src/app/blog/articles.ts";
import {studies,categories} from "../src/app/portfolio/studies.ts";
import {servicePages} from "../src/lib/service-pages.ts";
test("journal archive has unique stable slugs, meaningful sections and valid optional publication dates",()=>{
 const known=new Set(["Automation","Applied AI","Analytics","Engineering"]);
 assert.equal(new Set(articles.map(a=>a.slug)).size,articles.length);
 for(const a of articles){
  assert.match(a.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);assert.ok(known.has(a.category));
  assert.ok(a.title.length>10);assert.ok(a.sections.length>=4);
  for(const [heading,body] of a.sections){assert.ok(heading.trim());assert.ok(body.length>70);}
  if(a.publishedAt){assert.match(a.publishedAt,/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/);assert.ok(Number.isFinite(Date.parse(a.publishedAt)));}
 }
});
test("project and service crosslinks refer to real published resources",()=>{
 assert.equal(new Set(studies.map(s=>s.slug)).size,studies.length);
 for(const s of studies){assert.ok(categories.includes(s.category));assert.equal(new URL(s.repository).protocol,"https:");assert.ok(s.constraints.length);}
 for(const s of servicePages)for(const link of [s.related,s.second].filter(Boolean))if(link.path.startsWith("/blog/"))assert.ok(articles.some(a=>"/blog/"+a.slug===link.path),link.path);
});
