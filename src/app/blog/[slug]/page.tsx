import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata,articleData,breadcrumbs } from "@/lib/seo";
import { JsonLd } from "@/components/content/JsonLd";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { ReadingProgress } from "@/components/content/ReadingProgress";
import { articles } from "../articles";

export function generateStaticParams(){return articles.map(article=>({slug:article.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params;
  const article=articles.find(entry=>entry.slug===slug);
  return article?pageMetadata("/blog/"+slug,article.title,article.sections[0]?.[1]?.slice(0,157)??"GVB Tech insights",{publishedTime:article.publishedAt}):{title:"Article not found"};
}

export default async function Article({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const article=articles.find(entry=>entry.slug===slug);
  if(!article)notFound();
  const related=articles.filter(a=>a.slug!==slug&&a.category===article.category).slice(0,2);
  return <article className="gvb-longread">
    <JsonLd data={articleData("/blog/"+slug,article.title,article.sections[0][1].slice(0,157),article.publishedAt)}/><JsonLd data={breadcrumbs([{name:"Journal",path:"/blog"},{name:article.title,path:"/blog/"+slug}])}/><ReadingProgress/>
    <div className="gvb-shell">
      <Link href="/blog" className="gvb-back-link"><ArrowLeft size={16}/> All articles</Link>
      <header className="gvb-longread-header"><p className="gvb-label">{article.category} / THE JOURNAL</p><h1>{article.title}</h1><p>By GVB Tech Solutions{article.publishedAt&&<> · <time dateTime={article.publishedAt}>{new Intl.DateTimeFormat("en-IN",{dateStyle:"long",timeZone:"Asia/Kolkata"}).format(new Date(article.publishedAt))}</time></>}</p></header>
      <div className="gvb-longread-layout"><nav aria-label="On this page" className="gvb-longread-toc"><span>IN THIS ARTICLE</span>{article.sections.map(([heading],i)=><a key={heading} href={"#section-"+(i+1)}>{String(i+1).padStart(2,"0")}. {heading}</a>)}</nav>
      <div className="gvb-longread-body">{article.sections.map(([heading,body],i)=><section id={"section-"+(i+1)} key={heading}><h2>{heading}</h2><p>{body}</p></section>)}</div></div>
      {related.length>0&&<section className="gvb-longread-end" aria-labelledby="related-journal"><h2 id="related-journal">Continue reading</h2><ul className="space-y-3 mt-4">{related.map(a=><li key={a.slug}><Link className="underline underline-offset-4" href={"/blog/"+a.slug}>{a.title} <ArrowUpRight size={16} className="inline"/></Link></li>)}</ul></section>}
      <div className="gvb-longread-end"><h2>Want to apply these ideas to your own process?</h2><p>Bring the problem and its constraints. We’ll start by understanding the work.</p><div className="gvb-actions"><Link className="gvb-btn gvb-btn-primary" href="/contact">Contact GVB Tech <ArrowUpRight size={17}/></Link><Link className="gvb-btn gvb-btn-quiet" href={slug.includes("market")?"/markets":article.category==="Automation"?"/tools/workflow-estimator":"/services"}>{slug.includes("market")?"Explore market updates":article.category==="Automation"?"Try the free workflow calculator":"Explore our services"} <ArrowUpRight size={17}/></Link></div></div>
    </div>
  </article>;
}
