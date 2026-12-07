import type { Metadata } from "next";
import { pageMetadata,articleData,breadcrumbs } from "@/lib/seo";
import { JsonLd } from "@/components/content/JsonLd";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { getMarketArticles,formatMarketDate } from "../articles";
import "../markets.css";
type Props={params:Promise<{slug:string}>};
export const dynamicParams=false;
export function generateStaticParams(){return getMarketArticles().map(a=>({slug:a.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;const a=getMarketArticles().find(a=>a.slug===slug);
 return a?pageMetadata("/markets/"+slug,a.title,a.summary,{publishedTime:a.publishedAt}):{title:"Edition not found"};
}
export default async function ArticlePage({params}:Props){
 const {slug}=await params;const a=getMarketArticles().find(a=>a.slug===slug);if(!a)notFound();
 return <div className="markets-page"><article className="gvb-shell markets-article">
 <JsonLd data={articleData("/markets/"+slug,a.title,a.summary,a.publishedAt)}/><JsonLd data={breadcrumbs([{name:"GVB Markets",path:"/markets"},{name:a.title,path:"/markets/"+slug}])}/><Link className="markets-back" href="/markets"><ArrowLeft size={17}/> GVB Markets</Link>
 <p className="markets-kicker">{a.category} · <time dateTime={a.date}>{formatMarketDate(a.date)}</time></p><h1>{a.title}</h1><p className="markets-deck">{a.summary}</p>
 <p className="markets-byline">GVB Markets · Published <time dateTime={a.publishedAt}>{formatMarketDate(a.publishedAt)} at {new Intl.DateTimeFormat("en-IN",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Kolkata"}).format(new Date(a.publishedAt))} IST</time></p>
 {a.sections.map((s,i)=><section key={i}><h2>{s.heading}</h2><p>{s.body}</p></section>)}
 <section className="markets-sources"><h2>Sources</h2><ul>{a.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name} <ArrowUpRight size={15}/></a></li>)}</ul></section>
 <aside className="markets-disclaimer">For information only. Not investment advice or live market prices.</aside>
 <p className="markets-byline">New to market reporting? <Link href="/blog/how-to-read-an-indian-market-update" className="underline">Read our five-minute guide to Indian market updates.</Link> For business technology and data tools, <Link href="/services" className="underline">explore GVB Tech’s services.</Link></p><Link className="markets-back" href="/markets#market-archive"><ArrowLeft size={17}/> Browse the news archive</Link></article></div>;
}
