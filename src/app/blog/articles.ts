export const articles = [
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
] as const;
