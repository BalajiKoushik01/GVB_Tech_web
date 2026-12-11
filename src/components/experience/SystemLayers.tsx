import Link from "next/link";
import { ArrowUpRight, ChartNoAxesCombined, Layers3, Workflow } from "lucide-react";

const layers = [
  { title: "Custom software", href: "/services/custom-software-development", icon: Layers3 },
  { title: "Workflow automation", href: "/services/business-process-automation", icon: Workflow },
  { title: "Data & analytics", href: "/services/data-analytics-dashboards", icon: ChartNoAxesCombined },
];

export function SystemLayers() {
  return (
    <section className="gvb-system-layers" aria-labelledby="system-layers-heading">
      <div className="gvb-system-scene" aria-hidden="true">
        {layers.map(({ title, icon: Icon }) => (
          <div key={title} className="gvb-system-plane">
            <Icon size={36} strokeWidth={1.4} />
          </div>
        ))}
      </div>
      <div className="gvb-system-content">
        <h2 id="system-layers-heading">Explore what we build</h2>
        <ul>
          {layers.map(({ title, href, icon: Icon }) => (
            <li key={href}>
              <Link href={href}>
                <Icon size={17} aria-hidden="true" />
                <span>{title}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        <a className="gvb-system-demo-link" href="#workflow-demo">Try the workflow demo <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
    </section>
  );
}
