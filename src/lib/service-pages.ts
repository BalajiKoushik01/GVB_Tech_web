export const servicePages = [
 {
  slug:"custom-software-development",anchor:"software",name:"Custom software development",service:"web-app",
  description:"Custom software development for business teams in India: internal applications, portals, operational tools and reliable replacements for spreadsheets.",
  intro:"When your business process outgrows a spreadsheet or a generic application, a purpose-built system can bring the tasks, data and permissions together. GVB Tech Solutions starts with how the team works, rather than asking people to adapt to a predetermined product.",
  useCases:["Internal applications for tracking orders, operations and exceptions","Customer or partner portals with role-specific access","Structured data entry and approval tools that replace duplicated spreadsheets"],
  approach:"We map the people, records, permissions and hand-offs involved in one workflow. A prototype helps test the difficult parts before the team commits to a larger build. We define acceptance criteria and discuss how data, access and ongoing maintenance will be managed.",
  question:"Can existing spreadsheets or software be connected?",
  answer:"Possibly. We review the available APIs, data formats and permissions first. Where integrations are impractical, we discuss a controlled import or simpler alternative rather than promising a connection.",
  related:{path:"/blog/building-reliable-digital-products",label:"Read: Building reliable digital products"}
 },
 {
  slug:"business-process-automation",anchor:"automation",name:"Business process automation",service:"automated-tools",
  description:"Workflow automation services in India for repetitive data entry, invoice processing, approvals, notifications and API integrations. Estimate potential time savings.",
  intro:"Repetitive administration costs more than the minutes spent typing. It can delay decisions, introduce inconsistent records and leave exceptions unhandled. We help identify the steps that are reliable candidates for automation while keeping people responsible for judgement.",
  useCases:["Moving records between spreadsheets, databases and existing tools","Invoice and order workflows with review and exception queues","Scheduled reporting, approvals and follow-up notifications"],
  approach:"We measure the baseline, map triggers and failure paths, then define a narrow pilot. We distinguish recovered staff capacity from cash savings. The calculation should include implementation, running costs, human review and the time spent on unusual cases.",
  question:"How do I estimate whether automation is worth the cost?",
  answer:"Record hours spent on one task, the share that could realistically be recovered and the expected build and support costs. Use our free calculator to compare scenarios, then validate the assumptions in a pilot.",
  related:{path:"/tools/workflow-estimator",label:"Try the free automation ROI calculator"},
  second:{path:"/blog/invoice-automation-that-keeps-finance-in-control",label:"Read: Invoice automation that keeps finance in control"}
 },
 {
  slug:"data-analytics-dashboards",anchor:"analytics",name:"Data analytics & business dashboards",service:"dashboards",
  description:"Business analytics and dashboard development in India. Bring operational data, consistent KPIs and exception reporting together for decision-making.",
  intro:"A dashboard is useful when the reader knows what a number means and which action it supports. We help business teams organise operational information, agree on metrics and make exceptions visible without creating another reporting burden.",
  useCases:["Management dashboards for orders, inventory and operational performance","Consolidated reports from multiple spreadsheets and systems","Exception alerts and monitoring views with clear metric definitions"],
  approach:"We identify the recurring decisions first, agree on metric definitions, then examine the data sources and refresh requirements. A sample dashboard exposes missing data, duplicate records and misleading totals before visual design becomes the focus.",
  question:"Can you build a dashboard from our existing data?",
  answer:"We can assess spreadsheets, exports and available APIs. The design and refresh frequency depend on source quality, access and how timely the decisions need to be.",
  related:{path:"/blog/dashboards-that-drive-decisions",label:"Read: Dashboards that drive decisions"}
 },
 {
  slug:"ai-integration",anchor:"applied-ai",name:"AI integration & applied AI development",service:"applied-ai",
  description:"Practical AI integration services in India: document extraction, classification, computer vision and AI-assisted workflows with evaluation and human review.",
  intro:"AI can help when a task involves unstructured documents, images or language that a conventional rule struggles to handle. It is not a requirement for every software project. We compare simpler alternatives and evaluate the quality of an AI-assisted workflow before suggesting wider use.",
  useCases:["Extracting structured fields from documents for human review","Image classification and visual search for controlled workflows","AI-assisted internal tools with defined data access and approval rules","Image and video data preparation with quality checks"],
  approach:"We establish a baseline, select real representative examples, define error tolerances and check privacy constraints. A proof of concept should show both correct and incorrect results, including how the user notices and corrects an uncertain output.",
  question:"Can AI make every decision automatically?",
  answer:"No. Reliability depends on task and data quality. A review step or conventional rule may be more appropriate, especially where an error has significant consequences.",
  related:{path:"/blog/practical-ai-for-business",label:"Read: Practical AI for business"},
  second:{path:"/blog/finding-inventory-with-a-photo",label:"Read: Finding inventory with a photo"}
 },
 {
  slug:"website-development",anchor:"web-products",name:"Website & web application development",service:"web-app",
  description:"Responsive business website and web application development in India, with clear content, accessible interactions, search foundations and maintainability.",
  intro:"A website should make the useful next action obvious, whether a visitor is exploring services, submitting an enquiry or using an interactive tool. We build around the content, the audience and the actual tasks the website needs to support.",
  useCases:["Business and service websites with clear enquiry journeys","Interactive calculators, customer tools and information portals","Connected web applications that support internal operations"],
  approach:"We define the information architecture, key pages and primary actions, then check how the interface behaves on smaller screens and with keyboard navigation. Search-friendly page content, descriptive URLs and measurement are built into the plan; rankings and conversion outcomes cannot be guaranteed.",
  question:"Can we improve an existing website rather than rebuild it?",
  answer:"Yes, where the existing implementation is maintainable. We review its content, interface, technical constraints and the most important conversion actions before recommending changes.",
  related:{path:"/blog/building-reliable-digital-products",label:"Read: Building reliable digital products"},
  second:{path:"/blog/from-website-visits-to-qualified-enquiries",label:"Read: From website visits to qualified enquiries"}
 },
 {
  slug:"technology-consulting",anchor:"advisory",name:"Technology consulting & software advisory",service:"strategy",
  description:"Technology consulting for Indian businesses: software feasibility, product discovery, architecture review and decisions about integrations or custom development.",
  intro:"Not every operational problem requires a new application. Sometimes a process change, a better data model or a small integration is enough. Our advisory work helps clarify the problem and compare potential technical directions before committing to development.",
  useCases:["Early feasibility reviews and product requirements discovery","Comparing existing tools, integrations and custom development options","Technical planning for a prototype or an operational improvement"],
  approach:"We map objectives, constraints, costs and risks, then compare the smallest workable options. The output may be a discovery brief, an evaluation plan or a prioritised roadmap. We identify assumptions that need validation rather than treating an early estimate as a final commitment.",
  question:"What do I need to prepare before a discussion?",
  answer:"A short description of what happens today, where the work breaks down and what a useful improvement would look like is enough. Our project guide can help organise those thoughts.",
  related:{path:"/#project-guide",label:"Use the interactive project guide"},
  second:{path:"/brochure",label:"View our company profile"}
 }
] as const;
export const enquiryChoices=[
 ["automated-tools","Automation and integrations"],["dashboards","Data and dashboards"],["web-app","Custom software and web products"],["applied-ai","AI integration and applied AI"],["strategy","Technology advisory"],["not-sure","Not sure yet / other"]
] as const;
export function validEnquiryService(value:unknown):string{return typeof value==="string"&&enquiryChoices.some(([key])=>key===value)?value:"not-sure";}
