"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, ChevronRight } from "lucide-react";
import { filterMarketArchive, type ArchiveItem } from "./archive-search";
export function MarketArchive({articles}:{articles:ArchiveItem[]}){
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const [month,setMonth]=useState("");
  const [limit,setLimit]=useState(12);
  const filtered=filterMarketArchive(articles,{query,category,month});
  return <section id="market-archive" className="markets-archive" aria-labelledby="archive-heading">
    <div className="markets-section-title"><div><p className="markets-kicker">PAST COVERAGE</p><h2 id="archive-heading">News archive</h2></div><span>{articles.length} articles</span></div>
    <p>Missed a story? Browse past coverage by month or search for a topic.</p>
    <div className="markets-filters">
      <label><span>Search articles</span><div className="markets-search"><Search size={17} aria-hidden="true"/><input type="search" data-gvb-action="market_search" value={query} placeholder="Company, sector or topic" onChange={e=>{setQuery(e.target.value);setLimit(12)}}/></div></label>
      <label><span>Category</span><select data-gvb-action="market_filter" value={category} onChange={e=>{setCategory(e.target.value);setLimit(12)}}><option value="">All categories</option>{[...new Set(articles.map(a=>a.category))].sort().map(c=><option key={c}>{c}</option>)}</select></label>
      <label><span>Month</span><select data-gvb-action="market_filter" value={month} onChange={e=>{setMonth(e.target.value);setLimit(12)}}><option value="">All months</option>{[...new Set(articles.map(a=>a.date.slice(0,7)))].sort().reverse().map(m=><option key={m}>{m}</option>)}</select></label>
    </div>
    <p className="markets-count" role="status">{filtered.length} matching {filtered.length===1?"article":"articles"}</p>
    <div className="markets-archive-list">{filtered.slice(0,limit).map(a=><Link href={"/markets/"+a.slug} key={a.slug} className="markets-archive-row"><div><time dateTime={a.date}>{new Date(a.date+"T12:00:00+05:30").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"})}</time><span>{a.category}</span></div><div><h3>{a.title}</h3><p>{a.summary}</p></div><ChevronRight size={18} aria-hidden="true"/></Link>)}</div>
    {!filtered.length&&<p>No matching articles. Try another search or category.</p>}
    {filtered.length>limit&&<button className="markets-more" type="button" onClick={()=>setLimit(n=>n+12)}>Show more articles</button>}
  </section>;
}
