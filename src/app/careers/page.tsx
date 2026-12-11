import Link from "next/link";
import { ArrowRight, Brain, Code2, Workflow } from "lucide-react";
import { PublicMasthead } from "@/components/layout/PublicMasthead";

const areas = [
    { title:"Automation and systems", icon:Workflow, text:"Make recurring tasks easier to run, review and maintain. Examples include background jobs and integrations." },
    { title:"Web and full-stack development", icon:Code2, text:"Build dependable applications that are straightforward for people to use on a phone or desktop." },
    { title:"Applied AI and data", icon:Brain, text:"Prepare data, test AI approaches against a baseline, and document where a model needs human review." },
];
const steps = [
    { title:"Share a work sample", text:"Pick one project and tell us what part you owned." },
    { title:"Walk us through it", text:"Explain a trade-off, something you debugged, and what you’d change now." },
    { title:"Discuss fit", text:"If there’s a suitable opportunity, we’ll talk through the scope and expectations." },
];

export default function CareersPage() {
    return <div className="gvb-careers-editorial gvb-public-page">
        <PublicMasthead label="GVB Careers" title="Work on" accent="practical problems." description="Tell us what you’ve built, what part you owned, and what you’d like to work on next. This is an expression of interest, not an advertised vacancy.">
            <Link className="gvb-public-action" href="/contact">Share an introduction <ArrowRight size={17} aria-hidden="true"/></Link>
        </PublicMasthead>
        <div className="gvb-shell gvb-public-body">
            <section className="gvb-public-section" aria-labelledby="areas-heading">
                <h2 className="gvb-public-section-title" id="areas-heading">Areas we work in</h2>
                <div className="gvb-public-card-grid">
                    {areas.map(({title,icon:Icon,text})=><article key={title} className="gvb-public-card"><Icon size={25} aria-hidden="true"/><h3>{title}</h3><p>{text}</p></article>)}
                </div>
            </section>
            <section className="gvb-public-section" aria-labelledby="review-heading">
                <h2 className="gvb-public-section-title" id="review-heading">How we review introductions</h2>
                <ol className="gvb-public-card-grid">{steps.map((step,index)=><li className="gvb-public-card" key={step.title}><strong className="gvb-public-step-number">{String(index+1).padStart(2,"0")}</strong><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
            </section>
        </div>
    </div>;
}
