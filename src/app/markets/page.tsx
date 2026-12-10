import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, Newspaper, Clock3, Archive } from "lucide-react";
import { getMarketArticles, formatMarketDate } from "./articles";
import { MarketArchive } from "./MarketArchive";
import { toArchiveItem } from "./archive-search";
import "./markets.css";

export const metadata=pageMetadata("/markets","Daily Indian Stock Market News & Updates","Read dated Indian stock market updates, Nifty and Sensex news, company developments and source-linked analysis from GVB Markets.");
export default function MarketsPage(){
  const articles=getMarketArticles();
  const [lead,...others]=articles;
  return <div className="markets-page"><div className="gvb-shell markets-shell">
    <header className="markets-masthead">
      <p className="markets-kicker"><span/> GVB TECH / BUSINESS & MARKETS</p>
      <h1>GVB <em>Markets.</em></h1>
      <p>Indian market recaps, company news and links to the original sources.</p>
      <div className="markets-meta"><span><Clock3 size={15}/> Dated market updates</span><span><Newspaper size={15}/> Source links</span><a href="#market-archive"><Archive size={15}/> Browse archive</a></div>
    </header>
    {lead&&<section aria-labelledby="latest-heading" className="markets-latest">
      <div className="markets-section-title"><h2 id="latest-heading">Latest published edition</h2><span>{formatMarketDate(lead.date)}</span></div>
      <Link href={"/markets/"+lead.slug} className="markets-feature"><div><p className="markets-kicker">{lead.category} • {formatMarketDate(lead.date)}</p><h3>{lead.title}</h3><p>{lead.summary}</p><strong>Read the edition <ArrowUpRight size={18}/></strong></div><div className="markets-edition-note"><span>Published</span><time dateTime={lead.publishedAt}>{formatMarketDate(lead.publishedAt)}</time><span>{lead.sources.length} source {lead.sources.length===1?"link":"links"} in this edition</span><small>Market recap, not a live quote feed.</small></div></Link>
      {others.length>0&&<div className="markets-stories">{others.slice(0,3).map(a=><Link className="markets-story" key={a.slug} href={"/markets/"+a.slug}><p className="markets-kicker">{a.category} · {formatMarketDate(a.date)}</p><h3>{a.title}</h3><p>{a.summary}</p><strong>Read more <ArrowUpRight size={16}/></strong></Link>)}</div>}
    </section>}
    <MarketArchive articles={articles.map(toArchiveItem)}/>
    <aside className="markets-disclaimer"><strong>Editorial note</strong><p>Our coverage is for information only, not investment advice. Prices and market moves refer to the time stated in each article and are not live quotes. You’ll find the original sources at the end of each story.</p></aside>
  </div></div>;
}
