export type JournalArticle={slug:string;title:string;category:"Automation"|"Applied AI"|"Analytics"|"Engineering";publishedAt?:string;sections:readonly (readonly [string,string])[]};
export const articles:readonly JournalArticle[] = [
{
  "slug": "stock-reconciliation-before-discrepancies-grow",
  "title": "Stock reconciliation: finding discrepancies before they become expensive",
  "category": "Automation",
  "publishedAt": "2026-12-14T10:48:39+05:30",
  "sections": [
    [
      "Define what a stock balance means",
      "Maintain a separate record for each item, variant and storage location. Calculate expected stock from opening quantity plus receipts and transfers in, less dispatches and transfers out, with approved adjustments recorded separately. Reserve quantities for orders without treating reservations as physical dispatches."
    ],
    [
      "Count against a consistent cut-off",
      "A physical count and a system balance must refer to the same moment. In a hypothetical stockroom, 120 opening units plus 30 receipts less 42 dispatches gives 108 expected units. If the count finds 105, investigate the three-unit difference rather than immediately changing the opening balance. Check whether movements during counting were recorded on the correct side of the cut-off."
    ],
    [
      "Prevent duplicate movements",
      "Assign each receipt, dispatch and transfer a unique transaction identifier. A repeated upload or network retry should not create a second movement. Record both sides of a transfer together, or explicitly mark stock as in transit until receipt is confirmed. Keep rejected imports visible so staff can resolve missing records."
    ],
    [
      "Prioritise exceptions by operational impact",
      "Show the expected and counted quantities, last movement, location and responsible reviewer in an exception queue. Review negative balances, unresolved transfers and repeated discrepancies first. A quantity difference alone does not establish theft or loss; timing, units of measure and incorrect variant selection may explain it."
    ],
    [
      "Close the loop with an approved adjustment",
      "Require a reason and supporting evidence before an authorised reviewer posts a correction. Retain the original count and movement history. Start with a small group of items, track unresolved discrepancies and time to resolution, and review whether the same causes recur before expanding the workflow."
    ]
  ]
},
{
  "slug": "from-website-visits-to-qualified-enquiries",
  "title": "From website visits to qualified enquiries: what should a business measure?",
  "category": "Analytics",
  "publishedAt": "2026-12-07T12:01:42+05:30",
  "sections": [
    [
      "Start with the business outcome",
      "A website can attract attention without generating useful enquiries. Identify one primary action for each page: reading a technical article, testing a calculator, requesting a quotation or contacting the right service team. Then distinguish those interactions from a completed form submission and, ultimately, an enquiry that has been reviewed and qualified by a person."
    ],
    [
      "Build a simple measurement funnel",
      "Imagine a hypothetical website with 500 visits, 60 contact-page visits and 12 completed forms in a month. This implies about 2.4 submissions per 100 visits, but it does not prove that every form came from a distinct visitor or that every enquiry is a buyer. Keep contact clicks, form completions, qualified leads and sales separate. Use consistent periods and reconcile submissions with the inbox."
    ],
    [
      "Understand acquisition without guessing identities",
      "Broad traffic channels and deliberately tagged campaign links help compare posts, search and referrals. A visitor may arrive from a shared message, switch devices or return later directly, so attribution is always incomplete. Prefer aggregate measurements, avoid retaining unnecessary identifiers and be clear about what the business collects. Never treat approximate time on a page as proof of purchase intent."
    ],
    [
      "Identify friction before buying more traffic",
      "Measure whether users can reach a service page, find an appropriate call to action and submit a valid enquiry. Check loading, small-screen layout, form errors and the clarity of the offer. If people use a calculator but rarely explore a service, improve the connection between the resource and the next useful step rather than adding intrusive prompts."
    ],
    [
      "Use a review cycle, not a vanity dashboard",
      "Compare weekly and monthly trends using counts alongside percentages. At small volumes, a few visitors can substantially change a conversion rate. Document the content change, give it enough time to produce observations and review actual enquiries before deciding whether it worked. The goal is to make the website a useful route into a conversation, not simply to inflate page views."
    ]
  ]
},
{
  "slug": "designing-an-offline-data-pipeline-with-quality-checks",
  "title": "An offline data pipeline: how to make quality checks repeatable",
  "category": "Engineering",
  "publishedAt": "2026-12-07T12:01:42+05:30",
  "sections": [
    [
      "Define the unit of delivery",
      "An image or video dataset is not useful merely because it is large. Begin with the target format, labelling instructions, accepted quality thresholds and how the receiving team will validate it. A hypothetical image batch might require original files, a separate annotation file and a manifest containing non-personal identifiers and file checksums."
    ],
    [
      "Keep each processing stage separate",
      "Store the incoming files unchanged; create separate working copies for transformations, annotations and approved exports. A manifest ties each derivative back to its original and records the processing version. Re-running a job should not silently overwrite the approved dataset or generate inconsistent identifiers."
    ],
    [
      "Make the review queue explicit",
      "Use automatic checks for unreadable files, duplicates, missing annotations and invalid label classes. Send ambiguous cases to human review instead of inventing labels. For example, a video frame with an unclear object boundary belongs in an exception queue until a reviewer resolves it according to the agreed instructions."
    ],
    [
      "Plan capacity and recovery",
      "Offline processing requires local disk space for originals, working files, backups and outputs. Run a representative sample through the entire pipeline and measure processing time, review time and output size. Test recovery after a deliberately interrupted job and verify that the exported manifest agrees with the files."
    ],
    [
      "Release datasets with evidence",
      "Before handing over a batch, check the delivery specification, confirm that exceptions are resolved or clearly flagged, and record sampling methods and review results. Keep data access and retention aligned with the agreed purpose. These practices make it easier to explain a quality failure and improve the next batch without losing the original evidence."
    ]
  ]
},
{
  "slug": "how-to-read-an-indian-market-update",
  "title": "How to read an Indian market update in five minutes",
  "category": "Analytics",
  "sections": [
    [
      "Start with the close, not the headline",
      "A headline may tell you that the Sensex gained several hundred points without telling you when the figure was recorded or how large it was in percentage terms. First check the trading-session date, whether the figure is an intraday snapshot or a final close, and the percentage change from the previous session. This gives you a consistent basis for comparing different days."
    ],
    [
      "Look beyond the two headline indices",
      "A positive Nifty 50 or Sensex does not necessarily mean most listed companies gained. These benchmarks reflect the weighted performance of their constituent companies. Compare their direction with broader-market indices and, when available, the number of shares that rose or fell. A handful of heavily weighted companies can have an outsized effect on a benchmark."
    ],
    [
      "Ask where the movement came from",
      "Look at which sectors contributed to the change and which moved in the opposite direction. If banking shares are strong while technology shares are weak, a single index figure hides both stories. When a news report discusses a company-specific development, distinguish a confirmed disclosure from commentary about why its share price moved."
    ],
    [
      "Separate evidence from explanation",
      "An interest-rate announcement, changes in crude prices or foreign institutional flows may provide important context. But a market movement and an event occurring on the same day do not by themselves establish causation. Look for the original announcement, the timing of the event and independent reporting before accepting an explanation. Mark provisional flow figures as provisional."
    ],
    [
      "Build a short reading routine",
      "Spend the first minute on benchmark closes, the next on sectors and market breadth, and the remaining time on the two or three developments that materially changed the day's discussion. GVB Markets provides dated closing reports with links to underlying sources. Use each report as a starting point for understanding events, not as a trading signal or a substitute for independent research."
    ]
  ]
},
{
  "slug": "what-does-automating-a-workflow-actually-save",
  "title": "What does automating a workflow actually save?",
  "category": "Automation",
  "sections": [
    [
      "Put one repetitive task under the microscope",
      "Suppose four people spend three hours each week preparing the same operational report. Before discussing software or artificial intelligence, observe the task and write down the steps, including waiting time, manual corrections and approvals. Separate the time spent doing useful judgement from the time spent moving information between systems."
    ],
    [
      "A worked example",
      "Using 48 working weeks, the task requires 4 × 3 × 48 = 576 staff-hours annually. Suppose a pilot could recover half that time. This would free 288 hours, or an illustrative capacity value of ₹115,200 at a fully loaded hourly cost of ₹400. If implementation costs ₹60,000 and ongoing support ₹20,000 per year, the first-year value after these entered costs would be ₹35,200. These are assumptions, not a promise of savings."
    ],
    [
      "The distinction between capacity and cash",
      "Freed staff time has value only if the organisation can put it to use. A team may process more orders, reduce overtime, improve response times or take on previously neglected work. But if nothing changes apart from the staff having more available time, the calculated capacity value is not the same as money appearing in the bank account."
    ],
    [
      "Test the inconvenient cases",
      "Try the proposed workflow with missing information, inconsistent documents, duplicate records and temporary connection failures. Include the time spent reviewing exceptions and maintaining the system when estimating net benefit. A fast demonstration that works only with perfect data can make an automation look more attractive than it will be in daily use."
    ],
    [
      "Compare scenarios before choosing a solution",
      "The free Workflow Calculator in GVB Tech's Tools section lets you adjust team size, hours, hourly cost, assumed time reduction and implementation expenses. Start with conservative assumptions, compare the result against actual observations and test a small pilot. Decide whether to expand based on measurable improvements rather than the most optimistic scenario."
    ]
  ]
},
{
  "slug": "invoice-automation-that-keeps-finance-in-control",
  "title": "Invoice automation that keeps finance in control",
  "category": "Automation",
  "sections": [
    [
      "Start with the evidence, not the PDF",
      "A small business often receives the information for an invoice in a message, a contract, a photograph or a voice note. The document is the last step, not the first. A reliable workflow begins by connecting the customer's identity, agreed scope, billing period, amount and applicable tax treatment to the evidence behind each field. The original receipt or instruction should remain available to the people authorised to check it."
    ],
    [
      "Separate extraction from approval",
      "Optical character recognition can read a photographed document, while speech recognition can turn an instruction into text. Neither should have authority to issue an invoice. Present the extracted fields in an editable draft and flag missing or ambiguous values. A system that asks a short question about an uncertain amount is more useful than one that confidently enters a wrong figure."
    ],
    [
      "Keep numbering and calculations deterministic",
      "Use application logic for totals, rounding, currency and invoice numbering rather than letting a language model invent the result. Check for duplicate reference numbers or repeated uploads. Keep draft and issued states distinct, and require a deliberate confirmation before any document is sent to a customer. Local tax and retention requirements still need to be verified for the particular business."
    ],
    [
      "Preserve a record of what changed",
      "An editable draft is useful, but changing an issued document should not silently remove its history. Record who made an important alteration and when. Restrict access to originals, approvals and signing credentials. Provide a recovery route for mistaken drafts without making it possible for unauthorised users to destroy important records."
    ],
    [
      "Test the workflow against ordinary work",
      "Try a clean email, a blurred receipt, two different prices in the same conversation, and a duplicate invoice request. Measure draft preparation time, correction rate and whether reviewers can locate the underlying evidence. The useful outcome is fewer unnecessary steps with greater confidence in the numbers, not simply a faster PDF generator."
    ]
  ]
},
{
  "slug": "finding-inventory-with-a-photo",
  "title": "Finding inventory with a photo: what image search needs to get right",
  "category": "Applied AI",
  "sections": [
    [
      "The search problem starts in the stockroom",
      "Imagine a textile wholesaler receiving shipments of visually similar products. A customer later sends a photo of one design, but the team has to open several cartons to find the matching item. Instead of treating this as a generic image classification problem, the useful starting point is the inventory identifier: which item, in which carton, and in what available quantity?"
    ],
    [
      "Design variation is not identification error",
      "A product's appearance can change with lighting, camera angle, folds and background. Conversely, two designs may share the same colours but differ in the border or small repeated motif. Separate the visual description of a product from its colour variant and its physical stock record. Test matching on genuine examples that include both difficult photographs and near-duplicate items."
    ],
    [
      "Return candidates when the evidence is weak",
      "A visual embedding can help retrieve similar photographs, but similarity is not proof that two items are identical. Return a ranked set of plausible records, surface the features or regions that support the match, and allow an operator to confirm the result. A well-designed not-found state prevents a weak match from sending someone to the wrong carton."
    ],
    [
      "Make stock records independently reliable",
      "Store the image, stock identifier, carton identifier, variant and quantity as separate attributes. Record arrivals and removals as stock events, and make batch import an explicit operation with validation for repeated images or identifiers. The search layer should read this inventory state, not become the sole source of inventory truth."
    ],
    [
      "Measure the cost of a wrong match",
      "A useful pilot measures not only matching accuracy but search time and how often someone must open the wrong box. Include deliberately confusing products in the test set. If the tool confidently matches the wrong variant, changing the threshold or asking for another photograph may be more valuable than adding a more complicated model."
    ]
  ]
},
{
  "slug": "offline-data-preparation-for-computer-vision",
  "title": "Preparing image and video datasets offline: quality before volume",
  "category": "Engineering",
  "sections": [
    [
      "Agree on the delivery specification first",
      "Before processing a large collection of images or videos, establish what the buyer or model developer needs: accepted formats, resolution, labelling classes, annotation format, permitted transformations and minimum quality requirements. Define the handling of uncertain examples as well. Processing a large batch before resolving these questions can multiply rework."
    ],
    [
      "Keep originals and derivatives separate",
      "A reproducible pipeline assigns an identifier to each original file and records its provenance. Resized images, extracted video frames and cleaned copies should be derivatives rather than replacements. A manifest can record dimensions, checksums, processing status and reasons for rejection, allowing a reviewer to trace a delivered file to its source."
    ],
    [
      "Review labels before scaling annotation",
      "Write clear instructions and annotate a small representative batch first. Include ambiguous boundaries and difficult conditions. Review disagreements between annotators and improve the instructions before scaling. Quality control should catch missing labels, inconsistent class names and misplaced geometry rather than relying on a single percentage score."
    ],
    [
      "Avoid leakage when splitting the data",
      "Images taken from the same video or closely related photographs may reveal almost identical information. Keep related examples together when separating training, validation and test datasets. Otherwise, reported performance may reflect familiarity with repeated scenes rather than the model's ability to handle unseen examples."
    ],
    [
      "Treat offline deployment as an engineering requirement",
      "An offline system should not need a network connection for basic ingestion, labelling, review and export. Plan local storage capacity, backups, access control and recovery from interrupted jobs. Test a small batch from receipt to final export, then use the measured processing time and review effort to estimate realistic throughput."
    ]
  ]
},
{
slug:"automation-that-actually-saves-time",
title:"Automation that actually saves time: start with the workflow, not the tool",
category:"Automation",
sections:[
["The expensive step is often the hand-off","Consider a team that receives orders by email, copies the details into a spreadsheet, and manually notifies the fulfilment desk. The obvious solution is to automate the copying. But first ask why the information arrives in an unstructured format and who is responsible when an order is incomplete. A workflow that passes errors faster is not an improvement. Map the original process from trigger to completed outcome, including decisions, approvals, delays and exceptions."],
["Choose a process with stable inputs","Start with high-frequency work where rules are consistent and the source data is reasonably complete. Record how many cases follow the standard path and how many require judgement. If half the cases are exceptions, a fully automatic workflow may be the wrong starting point. An assisted workflow that prepares information for human review can still save meaningful time without making risky decisions."],
["Design the failure path before the happy path","Every integration will eventually time out or receive incomplete data. Assign an identifier to each job, make repeated requests safe to retry, log the result and route unresolved cases to a person. Where financial, contractual or customer-impacting actions are involved, consider an approval step. A clear recovery process often creates more confidence than a polished dashboard."],
["Measure outcomes, not the number of automations","Before launch, establish the average time per case, weekly volume, correction rate and turnaround time. After launch, measure the same figures and include time spent monitoring or fixing the automation. A ten-minute script that creates two hours of manual reconciliation is not a success. Compare the total operating burden, not just the task that disappeared."],
["A practical first pilot","Select one workflow, one owner and one success metric. Run the new process alongside the existing one for a limited period, review exceptions together and document what the team should do if the automation is unavailable. Expand only after the results are clear."]
]},
{
slug:"practical-ai-for-business",
title:"Where applied AI creates business value — and where it doesn't",
category:"Applied AI",
sections:[
["Start with the decision, not the model","Suppose a service team wants to identify tickets likely to miss their response target. The important question is not whether a model can assign a risk score. It is what an agent will do differently because of that score: change priority, request more information, or escalate a case. Without an operational action, prediction becomes an interesting report rather than a useful system."],
["Check the data before buying intelligence","Examine what a typical record contains, where it was collected and whether labels are reliable. Missing values, inconsistent identifiers and historical policy changes can undermine results even when the model looks accurate in a demonstration. Separate training data from test data by a realistic time period when appropriate, and check performance across the types of cases that matter to the business."],
["Compare AI with a simpler baseline","A clear rules engine, database query or keyword search may solve the same problem at lower cost. Establish a baseline before trying machine learning or a language model. Evaluate the options using error types, response time, running cost, maintenance requirements, privacy obligations and the cost of a wrong answer. The best system is the one that meets the need, not the one with the most parameters."],
["Treat generated answers as proposals","For document assistants, retrieval and citations can help users check evidence, but generated content can still be incomplete or incorrect. Restrict access to permitted records, provide an escalation path, and require review where mistakes could affect people or money. Track not only whether the system answers, but whether those answers are verified and useful."],
["Make the pilot measurable","Choose a limited task, define an acceptable error threshold and determine who reviews borderline cases. Test with genuine examples, record failures and compare against the current process. If a human must correct every second result, the workflow needs redesign before scaling."]
]},
{
slug:"dashboards-that-drive-decisions",
title:"Dashboards that drive decisions, not just display numbers",
category:"Analytics",
sections:[
["A dashboard needs a decision owner","A director might want to know whether delivery performance is improving across regions. A warehouse supervisor needs to identify today's late orders and assign corrective action. These are different questions and usually require different views. Start by asking the audience what they need to decide, how frequently and what they can actually influence."],
["Agree on the definition of each metric","Terms such as revenue, active customer or on-time delivery can hide several calculations. Write down the source system, exclusions, formula, refresh schedule and owner for every important measure. Show when data was last updated. If two teams use different definitions, no amount of chart polish will establish trust."],
["Put exceptions in context","An alert should explain the threshold, the expected range and which part of the operation changed. A rising number might indicate a problem, or simply reflect increased volume. Compare like with like and provide a route from summary to supporting records. Colour can assist, but it must not carry the entire meaning of the alert."],
["Make the next action clear","Present trends at the appropriate level of detail, then let users inspect the underlying cases. A useful operational view might pair the count of overdue orders with the affected customers, reason codes and responsible teams. A decorative gauge may look impressive while giving the user nowhere to go."],
["Test using real tasks","Ask someone unfamiliar with the design to identify the highest-priority issue, explain why it matters and find the supporting records. Measure whether the task is quicker and more accurate than with the previous report. These tests expose confusing labels and misleading charts long before they become a daily frustration."]
]},
{
slug:"building-reliable-digital-products",
title:"Building reliable digital products: five choices that matter early",
category:"Engineering",
sections:[
["Keep the system understandable","Early architecture choices determine how easily a team can change a product. Choose clear responsibility boundaries, document critical dependencies and avoid introducing multiple services simply because they appear modern. Complexity should follow a demonstrated need for scale, security or independent ownership."],
["Build for people using ordinary devices","Test common tasks on a narrow screen, with a keyboard and on a slower connection. Make status messages readable, forms forgiving and the primary next step obvious. Performance is part of usability: a beautiful animation has little value if it delays someone trying to complete a transaction."],
["Assume external dependencies will fail","Payment providers, databases and third-party APIs can return errors or time out. Decide which actions may be retried, when a user should see a clear failure message and what information operators need to investigate an incident. Health checks, structured logs and request identifiers make recovery faster when something goes wrong."],
["Make security routine rather than ceremonial","Validate input at system boundaries, store secrets outside the codebase, keep permissions narrow and review dependencies regularly. For systems handling sensitive information, document retention and access requirements before storing data. A secure default is easier to maintain than a later emergency fix."],
["Release in small, reviewable increments","Use automated checks for types, linting, tests and production builds. Deploy a limited feature, observe whether it solves the intended problem and gather feedback before expanding. Document what changed and how to roll back. A steady release process usually reduces risk more effectively than a large launch with many untested assumptions."],
["Define success beyond launch day","Track a few measures tied to the product's purpose, such as completion time, error rate, adoption or support requests. Review those measures after users have had time to work with the new system. The product is finished only when the intended improvement is visible in real use."]
]}
];
