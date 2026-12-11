"use client";

import { useState } from "react";
import { ArrowDown, Check, FileText, ScanLine, ShieldCheck } from "lucide-react";

const stages = [
  { label: "Capture", icon: FileText, title: "Read the incoming invoice", description: "Capture the invoice reference, supplier and amount from an incoming document.", status: "Ready for matching", state: "Captured" },
  { label: "Match", icon: ScanLine, title: "Find the matching purchase order", description: "Compare the invoice against the order and flag differences for review.", status: "Supplier and amount match", state: "Matched" },
  { label: "Approve", icon: ShieldCheck, title: "Record the approval", description: "A reviewer confirms the match before the invoice moves to payment.", status: "Approved by a reviewer", state: "Approved" },
] as const;

export function WorkflowDemo() {
  const [selected, setSelected] = useState(0);
  const stage = stages[selected];

  return (
    <section className="gvb-workflow-demo" id="workflow-demo" aria-labelledby="workflow-demo-title">
      <div className="gvb-shell gvb-workflow-layout">
        <div className="gvb-workflow-copy">
          <h2 id="workflow-demo-title">See an invoice move from inbox to approval.</h2>
          <p>Try each step in an example workflow. A routine invoice moves forward, with a person making the final decision.</p>
        </div>
        <div className="gvb-workflow-console">
          <div className="gvb-workflow-controls" role="group" aria-label="Invoice workflow steps">
            {stages.map(({ label, icon: Icon }, index) => (
              <button type="button" key={label} aria-pressed={selected === index} onClick={() => setSelected(index)}>
                <Icon size={17} aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <div className="gvb-workflow-result" aria-live="polite" aria-atomic="true">
            <h3>{stage.title}</h3>
            <p>{stage.description}</p>
            <div className="gvb-workflow-record" key={stage.label}>
              <div className="gvb-workflow-document">
                <FileText size={24} aria-hidden="true" />
                <div><strong>Sample invoice</strong><span>INV-024 · ₹24,500</span></div>
                <span className="gvb-workflow-state">{stage.state}</span>
              </div>
              <div className="gvb-workflow-connector" aria-hidden="true"><ArrowDown size={16} /></div>
              <div className="gvb-workflow-status"><Check size={18} aria-hidden="true" />{stage.status}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
