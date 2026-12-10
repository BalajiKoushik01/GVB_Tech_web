"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardCopy, RotateCcw } from "lucide-react";
import { calculateEstimator, initialEstimator as initial, normalizeEstimatorInput, inputLimits, type EstimatorValues as Values } from "./estimator";

const INR = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});
const hoursFormat = new Intl.NumberFormat("en-IN",{maximumFractionDigits:2});
type Field={key:keyof Values,label:string,description:string,step:number,suffix?:string};
const fields:Field[]=[{key:"people",label:"People doing the task",description:"Whole number of people who regularly perform the manual work",step:1}];
const additionalFields:Field[]=[
{key:"hours",label:"Hours per person, each week",description:"Only the time spent on this specific task",step:.5},
{key:"workingWeeks",label:"Working weeks per year",description:"Choose 1–52 whole weeks; the default is 48",step:1},
{key:"rate",label:"Fully loaded hourly cost",description:"Illustrative cost per hour, including employment overhead",step:50,suffix:"₹"},
{key:"reduction",label:"Time you believe could be recovered",description:"An assumption you control, not a claim of expected improvement",step:5,suffix:"%"},
{key:"setup",label:"One-time design and implementation cost",description:"Enter your own working budget, if known",step:5000,suffix:"₹"},
{key:"maintenance",label:"Annual support and running cost",description:"Include hosting, licences, maintenance and oversight",step:5000,suffix:"₹"}
];

export default function WorkflowEstimator(){
 const [values,setValues]=useState<Values>(initial);
 const [drafts,setDrafts]=useState<Partial<Record<keyof Values,string>>>({});
 const [feedback,setFeedback]=useState("");
 function fieldError(key:keyof Values, raw:string){
   const {min,max,whole}=inputLimits[key];
   if(!raw.trim()) return "Enter a number.";
   if(!/^\d+(?:\.\d+)?$/.test(raw.trim())) return whole?"Enter a whole number.":"Enter a number, such as 2.5.";
   const entered=Number(raw);
   if(whole&&!Number.isInteger(entered)) return "Enter a whole number.";
   if(entered<min||entered>max) return `Enter a number from ${min.toLocaleString("en-IN")} to ${max.toLocaleString("en-IN")}.`;
   return "";
 }
 const invalid=Object.entries(drafts).some(([key,raw])=>fieldError(key as keyof Values,raw));

 function update(key:keyof Values,value:string){
   setDrafts(previous=>({...previous,[key]:value}));
   if(!fieldError(key,value)) setValues(previous=>({...previous,[key]:normalizeEstimatorInput(key,value)}));
   setFeedback("");
 }
 const {baselineHours,recovered,annualGross,firstYearNet,subsequentAnnualNet,payback,hoursRemaining}=calculateEstimator(values);
 const assumptions=`GVB TECH — WORKFLOW SCENARIO (NOT A QUOTE)\nPeople: ${values.people}\nHours per person per week: ${values.hours}\nHourly cost: ${INR.format(values.rate)}\nAssumed time reduction: ${values.reduction}%\nImplementation budget: ${INR.format(values.setup)}\nAnnual running costs: ${INR.format(values.maintenance)}\nWorking weeks per year: ${values.workingWeeks}\n\nEstimated annual hours freed: ${hoursFormat.format(recovered)}\nAnnual gross capacity value: ${INR.format(annualGross)}\nFirst-year net value after entered costs: ${INR.format(firstYearNet)}\nOngoing annual net value: ${INR.format(subsequentAnnualNet)}\n\nThese values are arithmetic scenarios, not savings guarantees. Recovered time only produces financial savings if it reduces actual spend or creates measurable additional output.`;
 return <div className="gvb-estimator">
 <header className="gvb-estimator-hero"><div className="gvb-shell"><p className="gvb-label">A PRACTICAL PLANNING TOOL</p><h1>Free workflow automation ROI calculator</h1><p>Estimate how many hours one task could free up, what those hours are worth, and when the project might pay back.</p><Link href="/services/business-process-automation">How we approach automation <ArrowUpRight size={16}/></Link></div></header>
 <div className="gvb-shell gvb-estimator-columns">
  <section className="gvb-estimator-inputs" aria-labelledby="gvb-estimator-input-heading"><div className="gvb-estimator-head"><div><span>01 / ASSUMPTIONS</span><h2 id="gvb-estimator-input-heading">Time and costs</h2></div><button type="button" data-gvb-action="calculator_reset" onClick={()=>{setValues(initial);setDrafts({});setFeedback("")}}><RotateCcw size={15}/> Reset</button></div>
   <p className="gvb-estimator-help">Start with one task, not an entire department. The default of 48 working weeks is adjustable to match your actual schedule.</p>
   <div className="gvb-estimator-fields">{[...fields,...additionalFields].map(field=>{
      const raw=drafts[field.key]??String(values[field.key]);
      const error=drafts[field.key]===undefined?"":fieldError(field.key,raw);
      const id="estimate-"+field.key;
      return <div key={field.key} className="gvb-estimator-field"><span><label htmlFor={id}><strong>{field.label}</strong></label><small id={id+"-help"}>{field.description}</small>{error&&<small className="gvb-estimator-error" id={id+"-error"}>{error}</small>}</span><span className="gvb-estimator-field-input">{field.suffix==="₹"&&<span aria-hidden="true">₹</span>}<input id={id} type="text" inputMode={inputLimits[field.key].whole?"numeric":"decimal"} data-gvb-action="calculator_changed" aria-describedby={id+"-help"+(error?" "+id+"-error":"")} aria-invalid={Boolean(error)} value={raw} onChange={e=>update(field.key,e.target.value)}/>{field.suffix==="%"&&<span aria-hidden="true">%</span>}</span></div>;
   })}</div>
  </section>
  <section className="gvb-estimator-results" aria-labelledby="gvb-estimator-results-heading"><div className="gvb-estimator-head"><div><span>02 / SCENARIO</span><h2 id="gvb-estimator-results-heading">Your estimate</h2></div></div>
   {invalid&&<p role="status" className="gvb-estimator-error">Some entries need attention. These results use the last valid values.</p>}
   <div className="gvb-estimator-primary"><span>Estimated annual working hours freed</span><strong>{hoursFormat.format(recovered)}</strong><small>From {hoursFormat.format(baselineHours)} hours in this task each year</small><div className="gvb-estimator-bar" aria-hidden="true"><span style={{width:values.reduction+"%"}}/></div><div className="gvb-estimator-bar-legend"><span>Time potentially recovered: {values.reduction}%</span><span>Remaining: {hoursFormat.format(hoursRemaining)} h</span></div></div>
   <dl className="gvb-estimator-metrics">
    <div><dt>Gross value of recovered capacity / year</dt><dd>{INR.format(annualGross)}</dd></div>
    <div className={firstYearNet<0?"is-negative":""}><dt>First-year result after entered costs</dt><dd>{INR.format(firstYearNet)}</dd></div>
    <div><dt>Subsequent annual result after running costs</dt><dd>{INR.format(subsequentAnnualNet)}</dd></div>
    <div><dt>Indicative payback, assuming recovered value and running costs accrue evenly</dt><dd>{payback===null?"Not reached":payback===0?"Immediate":payback>120?"> 10 years":payback.toFixed(1)+" months"}</dd></div>
   </dl>
   <div className="gvb-estimator-caveat"><strong>Hours freed are not always cash saved.</strong><p>Use the estimate to decide what to measure in a pilot. The hours become a financial benefit only if they reduce spending or let the team do more work.</p></div>
   <div className="gvb-estimator-actions"><button type="button" disabled={invalid} data-gvb-action="calculator_copy" onClick={async()=>{try{await navigator.clipboard.writeText(assumptions);setFeedback("Scenario copied.")}catch{setFeedback("Clipboard access is unavailable. Use Download scenario instead.")}}}><ClipboardCopy size={17}/> Copy scenario</button><button type="button" disabled={invalid} onClick={()=>{const url=URL.createObjectURL(new Blob([assumptions],{type:"text/plain;charset=utf-8"}));const anchor=document.createElement("a");anchor.href=url;anchor.download="gvb-workflow-estimate.txt";anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setFeedback("Scenario download requested.");}}>Download scenario</button><Link href="/contact?service=automated-tools">Ask about automation</Link></div><p role="status" className="gvb-estimator-feedback">{feedback}</p>
  </section>
 </div>
 <div className="gvb-shell gvb-estimator-footer"><h2>Check your estimate against real work</h2><p>Time the task over a typical week. Include exceptions and review time, then update the estimate before committing to a build.</p><p><Link href="/blog/what-does-automating-a-workflow-actually-save" className="underline">Read a worked example of estimating automation savings.</Link></p></div>
 </div>;
}
