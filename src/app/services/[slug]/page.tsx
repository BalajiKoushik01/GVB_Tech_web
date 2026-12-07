import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, ArrowLeft, Check } from "lucide-react";
import { servicePages } from "@/lib/service-pages";
import { breadcrumbs, companyId, pageMetadata, siteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/content/JsonLd";

type Props={params:Promise<{slug:string}>};
export const dynamicParams=false;
export function generateStaticParams(){return servicePages.map(({slug})=>({slug}));}
export async function generateMetadata({params}:Props){
 const {slug}=await params;const service=servicePages.find(s=>s.slug===slug);
 return service?pageMetadata("/services/"+slug,service.name+" in India",service.description):{title:"Service not found"};
}
export default async function ServicePage({params}:Props){
 const {slug}=await params;const s=servicePages.find(s=>s.slug===slug);if(!s)notFound();
 const path="/services/"+slug;
 const contact="/contact?service="+s.service;
 const related="second" in s?[s.related,s.second]:[s.related];
 return <div className="gvb-practice gvb-service-detail"><div className="gvb-shell">
  <JsonLd data={breadcrumbs([{name:"Services",path:"/services"},{name:s.name,path}])}/>
  <JsonLd data={{"@context":"https://schema.org","@type":"Service",name:s.name,description:s.description,url:siteUrl+path,provider:{"@id":companyId},areaServed:{"@type":"Country",name:"India"}}}/>
  <header className="gvb-practice-hero"><Link href="/services" className="gvb-practice-inline"><ArrowLeft size={17}/> All services</Link><p className="gvb-label mt-8">GVB TECH SOLUTIONS · ANDHRA PRADESH, INDIA</p><h1>{s.name}</h1><p>{s.intro}</p><div className="gvb-practice-actions"><Link href={contact} className="gvb-btn gvb-btn-primary">Discuss your project <ArrowUpRight size={17}/></Link><Link href={s.related.path} className="gvb-btn gvb-btn-quiet">{s.related.label} <ArrowUpRight size={17}/></Link></div></header>
  <section className="gvb-practice-entry"><div className="gvb-practice-side"><span>01 / APPLICATIONS</span></div><div className="gvb-practice-body"><h2>Where this service fits</h2><ul className="gvb-service-bullets">{s.useCases.map(item=><li key={item}><Check size={19}/><span>{item}</span></li>)}</ul></div></section>
  <section className="gvb-practice-entry"><div className="gvb-practice-side"><span>02 / OUR APPROACH</span></div><div className="gvb-practice-body"><h2>How we get started</h2><p className="gvb-service-prose">{s.approach}</p><p className="gvb-service-prose">We are based in Madanapalle, Andhra Pradesh, India. Project scope, timing and costs depend on the work involved and are discussed before committing to delivery.</p></div></section>
  <section className="gvb-practice-questions"><div><p className="gvb-label">COMMON QUESTION</p><h2>{s.question}</h2><p>{s.answer}</p></div><div className="gvb-practice-outputs"><h3>Useful resources</h3><ul>{related.map(r=><li key={r.path}><ArrowUpRight size={16}/><Link href={r.path} className="underline underline-offset-4">{r.label}</Link></li>)}<li><ArrowUpRight size={16}/><Link href="/portfolio" className="underline underline-offset-4">See projects and research</Link></li></ul></div></section>
  <section className="gvb-practice-end"><div><p className="gvb-label">NEXT STEP</p><h2>Tell us what needs to improve.</h2><p>A short description is enough. No formal specification is required to make an enquiry.</p></div><Link href={contact} className="gvb-btn gvb-btn-primary">Send a project enquiry <ArrowUpRight size={17}/></Link></section>
  <nav className="gvb-practice-nav pb-12" aria-label="Related services">{servicePages.filter(p=>p.slug!==s.slug).map(p=><Link href={"/services/"+p.slug} key={p.slug}>{p.name}</Link>)}</nav>
 </div></div>
}
