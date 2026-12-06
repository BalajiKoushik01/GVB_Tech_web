import {test} from "node:test";
import assert from "node:assert/strict";
import {filterMarketArchive,toArchiveItem} from "../src/app/markets/archive-search.ts";
const item=toArchiveItem({slug:"test",date:"2026-12-04",category:"Closing bell",title:"Stocks rose",summary:"Market wrap",sections:[{heading:"Banking",body:"Illustrative company Acme Bank traded actively."}],sources:[{name:"Exchange notice",url:"https://example.com"}]});
const two={...item,slug:"other",category:"Economy",date:"2026-11-30",searchText:"Inflation"};
const all=[item,two];
const filter=(query="",category="",month="")=>filterMarketArchive(all,{query,category,month});
test("search finds body-only company and section heading",()=>{
 assert.deepEqual(filter("  ACME BANK "),[item]);
 assert.deepEqual(filter("banking"),[item]);
});
test("search includes title and source name",()=>{
 assert.deepEqual(filter("stocks"),all);
 assert.deepEqual(filter("exchange notice"),[item]);
});
test("category and month compose with text query",()=>{
 assert.deepEqual(filter("acme","Closing bell","2026-12"),[item]);
 assert.deepEqual(filter("acme","Economy","2026-12"),[]);
 assert.deepEqual(filter("","Economy","2026-11"),[two]);
 assert.deepEqual(filter("unmatched"),[]);
 assert.deepEqual(filter(),all);
});
