import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Images, PackageCheck, ShieldCheck } from "lucide-react";
import { PublicMasthead } from "@/components/layout/PublicMasthead";

export const metadata=pageMetadata("/shop","GVB Saree Store & Textile Technology","Explore the GVB Saree Store and browse the customer collection from GVB Tech Solutions.");

const shopUrl="https://gvb-saree-store.satinycornbread2.chatgpt.site/";
const adminUrl="https://saree-finder-by-gvb.satinycornbread2.chatgpt.site/shop-admin.html";
const guide=[
  {icon:Images,title:"Browse the collection",text:"Look through the photos and note the reference on any design you like."},
  {icon:PackageCheck,title:"Ask about a design",text:"Share its product reference so the shop can confirm price, availability and delivery."},
  {icon:ShieldCheck,title:"Inventory tools",text:"Shop staff use a separate sign-in to manage stock and enquiries."},
];

export default function SareeStorePage() {
  return <div className="gvb-public-page">
    <PublicMasthead label="GVB Textiles" title="GVB Saree" accent="Store." description="Browse saree designs and ask us about availability, pricing and delivery.">
      <a className="gvb-public-action" href={shopUrl}>Open saree collection <ArrowUpRight size={17} aria-hidden="true"/></a>
      <Link className="gvb-public-action is-quiet" href="/tools/weavecore">Try WeaveCore <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="gvb-public-action is-quiet" href="/portfolio">Explore our technology <ArrowRight size={17} aria-hidden="true"/></Link>
    </PublicMasthead>
    <div className="gvb-shell gvb-public-body">
      <section className="gvb-public-section" aria-labelledby="shopping-heading">
        <h2 className="gvb-public-section-title" id="shopping-heading">How to shop</h2>
        <div className="gvb-public-card-grid">
          {guide.map(({icon:Icon,title,text})=><article className="gvb-public-card" key={title}><Icon size={25} aria-hidden="true"/><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>
      <section className="gvb-public-section gvb-public-panel-row" aria-labelledby="shop-staff-heading">
        <div><h2 className="gvb-public-section-title" id="shop-staff-heading">Inventory administration</h2><p>For authorized shop staff only.</p></div>
        <a className="gvb-public-inline-cta" href={adminUrl}>Admin sign-in <ArrowUpRight size={17} aria-hidden="true"/></a>
      </section>
    </div>
  </div>;
}
