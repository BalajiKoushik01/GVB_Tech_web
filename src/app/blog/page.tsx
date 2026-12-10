import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { InsightsExplorer } from "@/components/content/InsightsExplorer";

export const metadata=pageMetadata("/blog","Technology Journal: Automation, AI & Data Analytics","Practical guides to workflow automation, software engineering, AI evaluation, dashboards and decision-making, from GVB Tech Solutions.");

export default function BlogPage() {
  return <div className="gvb-journal">
    <div className="gvb-shell">
      <header className="gvb-journal-intro">
        <p className="gvb-label">GVB JOURNAL</p>
        <h1>Software, data and automation</h1>
        <p>Read about choosing what to automate, checking whether an AI tool is working, and making reports people can use.</p>
      </header>
      <InsightsExplorer />
      <footer className="gvb-journal-footer"><BookOpen size={23}/><p>Working through a similar problem? Tell us where you’re stuck.</p><Link href="/contact">Discuss a problem <ArrowUpRight size={17}/></Link></footer>
    </div>
  </div>;
}
