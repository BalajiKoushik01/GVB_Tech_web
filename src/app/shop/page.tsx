import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, ShoppingBag, ShieldCheck, Images, PackageCheck } from "lucide-react";

export const metadata=pageMetadata("/shop","GVB Saree Store & Textile Technology","Explore the GVB Saree Store project and its customer collection from GVB Tech Solutions.");

const shopUrl = "https://gvb-saree-store.satinycornbread2.chatgpt.site/";
const adminUrl = "https://saree-finder-by-gvb.satinycornbread2.chatgpt.site/shop-admin.html";

export default function SareeStorePage() {
  return (
    <div className="gvb-premium">
      <section className="gvb-section" style={{paddingTop:"clamp(70px,9vw,132px)",paddingBottom:"clamp(60px,8vw,92px)"}}>
        <div className="gvb-shell">
          <p className="gvb-eyebrow"><span className="gvb-dot"/>GVB product experience · Textile technology</p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",gap:"clamp(25px,5vw,74px)",alignItems:"center"}}>
            <div>
              <h1 style={{fontSize:"clamp(44px,7vw,84px)",lineHeight:1.02,letterSpacing:"-.05em",margin:"12px 0 22px"}}>GVB Saree <span style={{color:"var(--gvb-accent-light)"}}>Store.</span></h1>
              <p className="gvb-lede">Browse the saree collection, shortlist designs and contact the team about availability and fulfilment. The supporting inventory tools help the team locate items without opening every box.</p>
              <div className="gvb-actions">
                <a className="gvb-btn gvb-btn-primary" href={shopUrl}>Open saree collection <ArrowUpRight size={18}/></a>
                <Link className="gvb-btn gvb-btn-quiet" href="/portfolio">Explore our technology</Link>
              </div>
            </div>
            <div style={{background:"var(--gvb-panel)",padding:"clamp(20px,4vw,36px)",border:"1px solid var(--gvb-line)",borderRadius:20}}>
              <p style={{fontSize:12,textTransform:"uppercase",letterSpacing:".15em",color:"var(--gvb-accent-light)"}}>A separate shopping experience</p>
              <ShoppingBag color="var(--gvb-accent-light)" size={47} aria-hidden="true" style={{margin:"20px 0"}}/>
              <h2 style={{fontSize:28,marginBottom:12}}>Explore actual listings</h2>
              <p style={{color:"var(--gvb-muted)",lineHeight:1.7}}>The collection is hosted separately from the engineering website. Only products approved by the inventory team appear in the publicly accessible shop.</p>
              <a href={shopUrl} style={{display:"inline-flex",alignItems:"center",gap:8,marginTop:22,color:"var(--gvb-ice)",fontWeight:700}}>Visit the collection <ArrowUpRight size={17}/></a>
            </div>
          </div>
        </div>
      </section>
      <section className="gvb-section" style={{paddingTop:0}}>
        <div className="gvb-shell">
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,260px),1fr))",gap:16}}>
            {[{icon:Images,title:"A visual collection",text:"Browse approved cropped product photos, inspect colours, and shortlist designs."},{icon:PackageCheck,title:"Order requests",text:"Use the selected product reference when making an enquiry. Availability, final pricing and fulfilment are confirmed by the shop team."},{icon:ShieldCheck,title:"A protected workspace",text:"Image identification, physical box numbers, model weights, stock records and customer requests are restricted to authorized administrators."}].map(({icon:Icon,title,text})=><article key={title} style={{border:"1px solid var(--gvb-line)",borderRadius:14,padding:23,background:"var(--gvb-navy)"}}><Icon size={28} color="var(--gvb-accent-light)" aria-hidden="true"/><h2 style={{fontSize:21,margin:"14px 0 9px"}}>{title}</h2><p style={{color:"var(--gvb-muted)",fontSize:15,lineHeight:1.65}}>{text}</p></article>)}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:20,flexWrap:"wrap",marginTop:36,padding:"22px 0",borderTop:"1px solid var(--gvb-line)"}}>
            <div><h2 style={{fontSize:22}}>Inventory administration</h2><p style={{color:"var(--gvb-muted)",lineHeight:1.6,marginTop:6}}>For authorized staff only. Sign in with your approved account.</p></div>
            <a className="gvb-btn gvb-btn-quiet" href={adminUrl}>Admin sign-in <ArrowUpRight size={17}/></a>
          </div>
        </div>
      </section>
    </div>
  );
}
