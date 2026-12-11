import { PublicMasthead } from "@/components/layout/PublicMasthead";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { InsightsExplorer } from "@/components/content/InsightsExplorer";

export const metadata=pageMetadata("/blog","Technology Journal: Automation, AI & Data Analytics","Practical guides to workflow automation, software engineering, AI evaluation, dashboards and decision-making, from GVB Tech Solutions.");

export default function BlogPage() {
  return <div className="gvb-journal gvb-public-page">
    <PublicMasthead label="GVB Journal" title="Software, data and" accent="automation." description="Read about choosing what to automate, checking whether an AI tool works, and making reports people can use."/>
    <div className="gvb-shell gvb-public-body">
      <InsightsExplorer />
      <footer className="gvb-journal-footer"><BookOpen size={23}/><p>Working through a similar problem? Tell us where you’re stuck.</p><Link href="/contact">Discuss a problem <ArrowUpRight size={17}/></Link></footer>
    </div>
  </div>;
}
