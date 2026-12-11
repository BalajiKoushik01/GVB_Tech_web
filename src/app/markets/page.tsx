import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, Archive, ExternalLink } from "lucide-react";
import { getMarketArticles, formatMarketDate, formatMarketPublication } from "./articles";
import { MarketArchive } from "./MarketArchive";
import { toArchiveItem } from "./archive-search";
import { PublicMasthead } from "@/components/layout/PublicMasthead";
import "./markets.css";

export const metadata=pageMetadata("/markets","Indian Stock Market News & Updates","Find dated Indian market coverage, Nifty and Sensex updates and links to the exchanges.");

const exchangeLinks=[
  {name:"NSE index watch",href:"https://www.nseindia.com/market-data/live-market-indices"},
  {name:"BSE SENSEX",href:"https://www.bseindices.com/indices-details/code/16"},
];

export default function MarketsPage(){
  const articles=getMarketArticles();
  const [lead,...others]=articles;
  return <div className="markets-page gvb-public-page">
    <PublicMasthead label="GVB Markets" title="Indian market" accent="updates." description="Dated recaps of Indian stocks, sectors and company news. For current quotes, use the official exchange links below.">
      <a href="#market-archive" className="gvb-public-action is-quiet"><Archive size={17} aria-hidden="true"/>Browse archive</a>
    </PublicMasthead>
    <div className="gvb-shell gvb-public-body markets-shell">
      <section className="markets-exchanges" aria-labelledby="market-live-heading">
        <div><h2 id="market-live-heading">Current quotes</h2><p>Open the exchange site for its latest available prices and timestamps.</p></div>
        <div>{exchangeLinks.map(s=><a key={s.href} className="gvb-public-inline-cta" href={s.href} target="_blank" rel="noopener noreferrer">{s.name} <ExternalLink size={15} aria-hidden="true"/></a>)}</div>
      </section>
      {lead?<section aria-labelledby="latest-heading" className="markets-latest">
        <div className="markets-section-title"><h2 id="latest-heading">Latest published edition</h2><span>{formatMarketDate(lead.date)}</span></div>
        <Link href={"/markets/"+lead.slug} className="markets-feature"><div><p className="markets-kicker">{lead.category} · {formatMarketDate(lead.date)}</p><h3>{lead.title}</h3><p>{lead.summary}</p><strong>Read the edition <ArrowRight size={18} aria-hidden="true"/></strong></div><div className="markets-edition-note"><span>Published</span><time dateTime={lead.publishedAt}>{formatMarketPublication(lead.publishedAt)}</time><span>{lead.sources.length} source {lead.sources.length===1?"link":"links"} in this edition</span><small>Market recap, not a live quote feed.</small></div></Link>
        {others.length>0&&<div className="markets-stories">{others.slice(0,3).map(a=><Link className="markets-story" key={a.slug} href={"/markets/"+a.slug}><p className="markets-kicker">{a.category} · {formatMarketDate(a.date)}</p><h3>{a.title}</h3><p>{a.summary}</p><strong>Read more <ArrowRight size={16} aria-hidden="true"/></strong></Link>)}</div>}
      </section>:<p>No market editions are available yet. Use the exchange links above for current quotes.</p>}
      <MarketArchive articles={articles.map(toArchiveItem)}/>
      <aside className="markets-disclaimer"><strong>Editorial note</strong><p>Our coverage is for information only, not investment advice. Prices and moves refer to the time stated in each article. You’ll find the sources at the end of each story.</p></aside>
    </div>
  </div>;
}
