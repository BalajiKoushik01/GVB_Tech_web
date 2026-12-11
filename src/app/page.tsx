import { articles as journalArticles } from "./blog/articles";
import { getMarketArticles,formatMarketPublication } from "./markets/articles";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { SystemLayers } from "@/components/experience/SystemLayers";
import { WorkflowDemo } from "@/components/experience/WorkflowDemo";
import "./home-experience.css";
import { AdaptiveGlobe } from "@/components/experience/AdaptiveGlobe";
import { ArrowUpRight, ArrowRight, Layers3, Workflow, BrainCircuit, ChartNoAxesCombined, MonitorSmartphone, Compass, BookOpen, PanelsTopLeft, Newspaper } from "lucide-react";
export const metadata=pageMetadata("/","Custom Software & Business Automation in India","GVB Tech Solutions in Andhra Pradesh builds custom software, workflow automation, AI systems, dashboards and websites. Explore our free tools or discuss a project.");
const capabilities = [
  {href:"/services/custom-software-development",number:"01",title:"Custom software",icon:Layers3,description:"Purpose-built applications, internal platforms and business tools designed around the way your teams work."},
  {href:"/services/ai-integration",number:"02",title:"Applied AI",icon:BrainCircuit,description:"Practical AI-assisted experiences and intelligent systems grounded in real business needs."},
  {href:"/services/business-process-automation",number:"03",title:"Workflow automation",icon:Workflow,description:"Streamline repetitive processes, connect tools and create more reliable operational workflows."},
  {href:"/services/data-analytics-dashboards",number:"04",title:"Data & analytics",icon:ChartNoAxesCombined,description:"Accessible reporting and decision-support dashboards that bring clarity to complex information."},
  {href:"/services/website-development",number:"05",title:"Web & digital products",icon:MonitorSmartphone,description:"Responsive web experiences and modern applications with usability and performance built in."},
  {href:"/services/technology-consulting",number:"06",title:"Technology consulting",icon:Compass,description:"Product discovery, architecture planning, feasibility studies and hands-on technical guidance."}
];
const process = [
  {n:"01",t:"Discover",d:"We learn the context, stakeholders and operational challenge."},
  {n:"02",t:"Define",d:"Together we map priorities, scope and a practical technical direction."},
  {n:"03",t:"Develop",d:"We build iteratively, review regularly and test what matters."},
  {n:"04",t:"Improve",d:"We refine the experience around feedback and adoption."}
];
export default function Home() {
 const latestMarket = getMarketArticles()[0];
 const latestJournal = journalArticles.reduce<(typeof journalArticles)[number] | undefined>((latest, article) => {
   const published = Date.parse(article.publishedAt ?? "");
   return published > (latest?.publishedAt ? Date.parse(latest.publishedAt) : -Infinity) ? article : latest;
 }, undefined);
 return <div className="gvb-premium">
   <section className="gvb-hero">
     <div className="gvb-shell gvb-hero-grid">
       <div className="gvb-hero-copy">
         <p className="gvb-eyebrow"><span className="gvb-dot"/>Technology & consulting · India</p>
         <h1>Custom software<br/>&amp; <span>business automation.</span></h1>
         <p className="gvb-lede">We build software for teams in India, from inventory tools and dashboards to websites and tools that cut repetitive work.</p>
         <div className="gvb-actions">
           <Link href="/contact" className="gvb-btn gvb-btn-primary">Discuss your project <ArrowUpRight size={18}/></Link>
           <Link href="/tools/workflow-estimator" className="gvb-btn gvb-btn-quiet">Try the free calculator <ArrowRight size={18}/></Link>
         </div>
         <div className="gvb-hero-note"><span className="gvb-note-line"/>Not sure where to start? <Link href="/#project-guide" className="underline">Use the interactive project guide.</Link></div>
       </div>
       <SystemLayers />
     </div>
   </section>
   <WorkflowDemo />
   <section className="gvb-project-start" id="project-guide" aria-labelledby="project-start-title">
     <div className="gvb-shell gvb-project-start-grid">
       <div className="gvb-project-start-copy">
         <h2 id="project-start-title">Turn a business problem into a project brief</h2>
         <p>Pick a challenge, review a suggested first step, and prepare a brief you can share with your team or send to us.</p>
       </div>
       <AdaptiveGlobe />
     </div>
   </section>
   <section className="gvb-resources gvb-discovery" aria-labelledby="discover-resources"><div className="gvb-shell"><div className="gvb-resources-header"><div><p className="gvb-label">FREE PUBLIC RESOURCES</p><h2 id="discover-resources">Free tools, guides and market updates</h2></div><p>Try the calculator or textile editor, or read the journal and market updates. No account needed.</p></div><div className="gvb-discover-grid">
   {[
    {href:"/tools/workflow-estimator",label:"BUSINESS TOOL",title:"Automation ROI calculator",description:"Estimate time recovered, annual capacity value and indicative payback.",icon:ChartNoAxesCombined},
    {href:"/markets",label:"MARKET UPDATES",title:"Indian stock market news",description:"Read source-linked trading-day editions and browse the archive.",icon:Newspaper},
    {href:"/blog",label:"THE JOURNAL",title:"Technology and business guides",description:"Practical explanations of automation, analytics and applied AI.",icon:BookOpen},
    {href:"/tools/weavecore",label:"TEXTILE DESIGN",title:"Try WeaveCore",description:"Explore indexed colour editing, repeats and 8-bit BMP export.",icon:Layers3}
   ].map(item=><Link href={item.href} key={item.href} className="gvb-resource-link"><item.icon size={24}/><span>{item.label}</span><h3>{item.title}</h3><p>{item.description}</p><strong>Explore <ArrowUpRight size={17}/></strong></Link>)}
   </div></div></section>
   <section className="gvb-resources" aria-labelledby="latest-gvb-title">
     <div className="gvb-shell">
       <div className="gvb-resources-header">
         <div><p className="gvb-label">LATEST FROM GVB</p><h2 id="latest-gvb-title">Latest articles and market updates</h2></div>
         <p>Market prices are taken at the time stated in each edition.</p>
       </div>
       <div className="gvb-resource-grid">
         {latestMarket ? (
           <Link className="gvb-resource-link" href={"/markets/" + latestMarket.slug}>
             <Newspaper size={24} aria-hidden="true" />
             <span>{latestMarket.category} · <time dateTime={latestMarket.publishedAt}>{formatMarketPublication(latestMarket.publishedAt)}</time></span>
             <h3>{latestMarket.title}</h3>
             <p>{latestMarket.summary}</p>
             <strong>Read market edition <ArrowUpRight size={17} aria-hidden="true" /></strong>
           </Link>
         ) : (
           <Link className="gvb-resource-link" href="/markets">
             <h3>Market updates</h3><p>No editions are available yet. Visit Markets for official exchange links.</p>
           </Link>
         )}
         {latestJournal?.publishedAt ? (
           <Link className="gvb-resource-link" href={"/blog/" + latestJournal.slug}>
             <BookOpen size={24} aria-hidden="true" />
             <span>Journal · <time dateTime={latestJournal.publishedAt}>{formatMarketPublication(latestJournal.publishedAt)}</time></span>
             <h3>{latestJournal.title}</h3>
             <p>{latestJournal.sections[0][1]}</p>
             <strong>Read journal article <ArrowUpRight size={17} aria-hidden="true" /></strong>
           </Link>
         ) : (
           <Link className="gvb-resource-link" href="/blog">
             <h3>GVB Journal</h3><p>No dated articles are available yet. Browse the journal for existing guides.</p>
           </Link>
         )}
       </div>
     </div>
   </section>
   <section className="gvb-section gvb-intro" id="approach">
     <div className="gvb-shell gvb-split">
       <div><p className="gvb-label">OUR POINT OF VIEW</p><h2>What’s taking too much time at work?</h2></div>
       <div className="gvb-intro-right"><p>Maybe stock is hard to find, the weekly report takes a day to put together, or the team enters the same details twice. That’s where we start.</p><p>We talk to the people who do the work, agree on what would count as an improvement, and plan who will maintain the software.</p><Link href="/about" className="gvb-text-link">Meet GVB Tech <ArrowUpRight size={17}/></Link></div>
     </div>
   </section>
   <section className="gvb-section gvb-capabilities" id="capabilities">
    <div className="gvb-shell">
      <div className="gvb-section-heading"><div><p className="gvb-label">WHAT WE DO</p><h2>Software and services</h2></div><p>See what we build and what you can expect from a first project.</p></div>
      <div className="gvb-service-grid">{capabilities.map(item=><Link href={item.href} key={item.number} className="gvb-service-card"><div className="gvb-service-top"><span>{item.number} / 06</span><item.icon size={24} strokeWidth={1.6}/></div><h3>{item.title}</h3><p>{item.description}</p><span className="gvb-service-arrow"><ArrowUpRight size={20}/></span></Link>)}</div>
    </div>
   </section>
   <section className="gvb-resources" aria-labelledby="gvb-resources-title"><div className="gvb-shell"><div className="gvb-resources-header"><div><p className="gvb-label">WORK & WRITING</p><h2 id="gvb-resources-title">Projects and articles</h2></div><p>See project examples and read how we approach common software problems.</p></div><div className="gvb-resource-grid"><Link href="/portfolio" className="gvb-resource-link"><PanelsTopLeft size={23} strokeWidth={1.5}/><span>SELECTED WORK</span><h3>Explore projects and prototypes</h3><p>See the kinds of technical problems our team works on, from applications to data systems.</p><strong>See our work <ArrowUpRight size={17}/></strong></Link><Link href="/blog" className="gvb-resource-link"><BookOpen size={23} strokeWidth={1.5}/><span>INSIGHTS</span><h3>Read useful engineering notes</h3><p>Practical writing on automation, AI evaluation, dashboards and reliable software.</p><strong>Read the journal <ArrowUpRight size={17}/></strong></Link></div></div></section>
   <section className="gvb-section gvb-method">
    <div className="gvb-shell">
     <div className="gvb-section-heading"><div><p className="gvb-label">HOW WE WORK</p><h2>How a project runs</h2></div><p>We agree on a scope, test a first version, and plan how to support it after launch.</p></div>
     <div className="gvb-steps">{process.map(x=><div key={x.n} className="gvb-step"><span>{x.n}</span><h3>{x.t}</h3><p>{x.d}</p></div>)}</div>
    </div>
   </section>
   <section className="gvb-first-conversation" aria-labelledby="gvb-first-conversation-title"><div className="gvb-shell gvb-first-conversation-grid"><div><p className="gvb-label">BEFORE OUR FIRST CALL</p><h2 id="gvb-first-conversation-title">Three useful things to bring to the table.</h2><p>You do not need a formal requirements document. The most productive starting point is an accurate description of the work as it happens today.</p><Link href="/#project-guide">Use the project guide</Link></div><ol><li><span>01</span><div><h3>Where does the work slow down?</h3><p>Describe the task, how frequently it happens and where people repeat, wait or correct information.</p></div></li><li><span>02</span><div><h3>Who needs the result?</h3><p>Identify the people doing the work, the systems they use and who should review important decisions.</p></div></li><li><span>03</span><div><h3>What would improvement look like?</h3><p>Faster turnaround, fewer corrections or clearer visibility are better measures than a list of new features.</p></div></li></ol></div></section>
   <section className="gvb-section gvb-final">
    <div className="gvb-shell gvb-final-inner"><p className="gvb-label">THE NEXT STEP</p><h2>Tell us about your project</h2><p>Whether it starts with an idea or an operational challenge, we’d love to hear what you are building.</p><Link href="/contact" className="gvb-btn gvb-btn-primary">Talk to us <ArrowUpRight size={18}/></Link><div className="gvb-final-email">Or email <a href="mailto:info@gvbtech.in">info@gvbtech.in</a></div></div>
   </section>
 </div>;
}