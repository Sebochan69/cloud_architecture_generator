# Future Feature Backlog

This backlog is written in GitHub issue style so future contributors can copy items into GitHub Issues with minimal editing. Each issue includes a title, description, user story, technical notes, acceptance criteria, dependencies, and suggested labels.

## Epic: AI Improvements

### Issue: Improve Requirement Extraction Accuracy

Description: Improve natural-language requirement extraction so business goals, data sources, outputs, frequency, volume, sensitivity, and constraints are captured more reliably.

User story: As a solution architect, I want the system to extract structured requirements from messy prompts so I can generate a better architecture with fewer manual corrections.

Technical notes: Add structured LLM output behind `backend/app/ai/llm_client.py`. Keep deterministic fallback extraction. Add tests for document processing, ETL, RAG, event-driven, and analytics prompts.

Acceptance criteria:

- Extracted requirements match the existing `ArchitectureRequirements` model.
- Low-confidence or incomplete prompts trigger clarifying questions.
- Unsupported fields are ignored or mapped safely.
- Existing deterministic generation continues to work without an LLM provider.

Dependencies: Existing prompt generation API, `ArchitectureRequirements`, pattern library.

Suggested labels: `epic:ai-improvements`, `backend`, `ai`, `validation`

### Issue: Add Multi-Step Clarification Reasoning

Description: Let the backend ask follow-up questions across multiple rounds before generating an architecture.

User story: As a user with incomplete requirements, I want the planner to ask targeted questions before generating a weak design.

Technical notes: Extend clarification request/response models with session context. Track original prompt, previous answers, unresolved requirement fields, and confidence.

Acceptance criteria:

- Backend can return a second clarification round when answers are still incomplete.
- Frontend preserves previous answers.
- Final generation only occurs after confidence reaches an acceptable threshold.

Dependencies: Clarifying questions flow.

Suggested labels: `epic:ai-improvements`, `backend`, `frontend`, `ai`

### Issue: Add Architecture Confidence Scoring

Description: Score how confident the system is in the selected pattern and generated graph based on prompt clarity, pattern match, validation score, and missing details.

User story: As an architect, I want to know whether the generated architecture is a strong fit or only a rough starting point.

Technical notes: Add a confidence model separate from production-readiness validation. Include confidence reasons in API responses and UI panels.

Acceptance criteria:

- Response includes confidence score and reasons.
- Score changes when prompt specificity improves.
- UI displays confidence without confusing it with validation score.

Dependencies: Pattern selector, validation engine, reasoning report.

Suggested labels: `epic:ai-improvements`, `backend`, `frontend`

### Issue: Support Multi-Pattern Composition

Description: Allow architecture generation from more than one approved pattern, such as document processing plus analytics reporting.

User story: As a cloud architect, I want to combine patterns when a single pattern does not cover the full workflow.

Technical notes: Add composition rules to `architecture_patterns.json`. Merge graph nodes and edges while avoiding duplicates. Validate composed flows.

Acceptance criteria:

- Backend can combine two or more compatible patterns.
- Duplicate services are merged safely.
- Validation identifies disconnected or conflicting pattern segments.

Dependencies: Pattern library, deterministic graph generator.

Suggested labels: `epic:ai-improvements`, `backend`, `architecture`

### Issue: Add Architecture Comparison

Description: Compare two generated or saved architectures and summarize tradeoffs.

User story: As a stakeholder, I want to compare architecture options before choosing one.

Technical notes: Compare nodes, edges, service categories, validation scores, risks, and estimated complexity.

Acceptance criteria:

- User can select two architectures.
- UI shows added, removed, and changed components.
- Comparison includes validation and risk differences.

Dependencies: Save/load, validation results.

Suggested labels: `epic:ai-improvements`, `frontend`, `backend`

### Issue: Add Architecture Diffing

Description: Show structural differences between two versions of the same architecture graph.

User story: As a reviewer, I want to see exactly what changed between versions.

Technical notes: Implement graph diff by node ID, edge ID/source/target, and metadata fields. Use stable IDs where possible.

Acceptance criteria:

- Diff identifies added, removed, and modified nodes.
- Diff identifies added, removed, and modified edges.
- UI highlights changes in a readable summary.

Dependencies: Save/load, version history.

Suggested labels: `epic:ai-improvements`, `frontend`, `backend`

### Issue: Add Cost Estimation AI

Description: Suggest rough cost drivers and cost optimization opportunities from the graph and catalog metadata.

User story: As an architect, I want early cost guidance before committing to a design.

Technical notes: Start with qualitative cost notes from catalog data. Later integrate provider pricing APIs or offline pricing tables.

Acceptance criteria:

- Report identifies likely high-cost services.
- Suggestions are tied to existing graph components.
- AI does not invent pricing numbers without a pricing source.

Dependencies: Azure service catalog, reasoning report.

Suggested labels: `epic:ai-improvements`, `ai`, `cost`

### Issue: Add Scalability Estimation AI

Description: Estimate scalability risks based on volume, frequency, service categories, and architecture pattern.

User story: As an engineer, I want to understand where my architecture may struggle under higher load.

Technical notes: Use graph structure, requirements volume, validation results, and catalog metadata. Keep suggestions non-mutating.

Acceptance criteria:

- Scalability report identifies likely bottlenecks.
- Recommendations cite graph nodes or edges.
- User must approve any graph changes.

Dependencies: Validation engine, optimization suggestions.

Suggested labels: `epic:ai-improvements`, `ai`, `scalability`

## Epic: Cloud Expansion

### Issue: Add AWS Support

Description: Add an AWS service catalog, AWS architecture patterns, and AWS-specific validation rules.

User story: As an AWS architect, I want to generate and validate AWS architecture diagrams with the same workflow.

Technical notes: Introduce provider-neutral service categories and provider-specific catalog files.

Acceptance criteria:

- Backend exposes AWS services and patterns.
- Prompt generation can select AWS when requested.
- Frontend displays AWS services without Azure-specific labels.

Dependencies: Catalog loader refactor.

Suggested labels: `epic:cloud-expansion`, `backend`, `frontend`, `aws`

### Issue: Add GCP Support

Description: Add a GCP service catalog, GCP architecture patterns, and GCP-specific validation rules.

User story: As a GCP architect, I want the planner to support GCP-native service choices and risks.

Technical notes: Use the same provider abstraction created for AWS support.

Acceptance criteria:

- Backend exposes GCP services and patterns.
- Validation recognizes GCP monitoring, security, storage, and analytics services.
- Frontend can render GCP graphs.

Dependencies: Provider abstraction, catalog loader refactor.

Suggested labels: `epic:cloud-expansion`, `backend`, `frontend`, `gcp`

### Issue: Add Multi-Cloud Architecture Generation

Description: Generate architecture graphs that intentionally span multiple cloud providers.

User story: As an enterprise architect, I want to design multi-cloud workflows with provider-specific components.

Technical notes: Add provider metadata to nodes and provider-aware validation rules.

Acceptance criteria:

- Nodes indicate cloud provider.
- Validation warns about cross-cloud networking and identity gaps.
- Exports preserve provider information.

Dependencies: AWS support, GCP support.

Suggested labels: `epic:cloud-expansion`, `backend`, `architecture`

### Issue: Add Hybrid Cloud Support

Description: Support architectures that include on-premises systems alongside cloud services.

User story: As an enterprise architect, I want to model hybrid systems that connect existing data centers to cloud services.

Technical notes: Add on-prem categories, connectivity patterns, and validation checks for networking, identity, and security boundaries.

Acceptance criteria:

- Graph supports on-prem components.
- Validation detects missing connectivity/security details.
- Documentation explains hybrid assumptions.

Dependencies: Provider-neutral graph metadata.

Suggested labels: `epic:cloud-expansion`, `hybrid-cloud`, `backend`

## Epic: Architecture Intelligence

### Issue: Add Bottleneck Detection

Description: Detect services or edges that are likely throughput bottlenecks.

User story: As an engineer, I want warnings when the architecture may not handle expected load.

Technical notes: Use graph topology, frequency, volume, flow type, and known service categories.

Acceptance criteria:

- Validation identifies likely bottleneck nodes or edges.
- Recommendations cite specific components.
- Findings appear in validation and documentation.

Dependencies: Validation engine, requirements volume.

Suggested labels: `epic:architecture-intelligence`, `backend`, `validation`

### Issue: Add Single Point of Failure Detection

Description: Detect critical paths that lack redundancy, failover, queueing, or backup/recovery notes.

User story: As a reviewer, I want to know where a component failure could stop the entire workflow.

Technical notes: Analyze graph paths and critical processing nodes. Add metadata for redundancy and failover where needed.

Acceptance criteria:

- Validation flags likely SPOFs.
- Recommendations include concrete mitigation options.
- Existing templates can be reviewed for SPOF risks.

Dependencies: Graph validator.

Suggested labels: `epic:architecture-intelligence`, `backend`, `reliability`

### Issue: Add Security Anti-Pattern Detection

Description: Detect common security gaps such as missing identity, missing secret management, public data exposure, and weak storage notes.

User story: As a security reviewer, I want early warnings for architecture security anti-patterns.

Technical notes: Extend current security validation checks and map findings to catalog-approved services.

Acceptance criteria:

- Validation includes anti-pattern warnings.
- Recommendations cite specific graph nodes.
- Optimization suggestions can propose approved mitigations.

Dependencies: Graph validator, service catalog.

Suggested labels: `epic:architecture-intelligence`, `security`, `backend`

### Issue: Add Compliance Review

Description: Add lightweight compliance checks for common domains such as PII handling, logging, retention, encryption, and auditability.

User story: As a compliance stakeholder, I want to understand compliance gaps before implementation.

Technical notes: Start with generic controls. Later add mappings for SOC 2, ISO 27001, HIPAA, GDPR, or internal controls.

Acceptance criteria:

- Review lists applicable compliance concerns.
- Findings are grounded in graph metadata.
- No formal compliance claims are made without explicit framework support.

Dependencies: Validation engine, security metadata.

Suggested labels: `epic:architecture-intelligence`, `compliance`, `backend`

### Issue: Add Performance Optimization Suggestions

Description: Suggest performance improvements based on flow type, latency sensitivity, and service categories.

User story: As an engineer, I want suggestions to reduce latency or improve throughput.

Technical notes: Keep suggestions non-mutating and user-approved. Tie recommendations to validation or catalog rules.

Acceptance criteria:

- Suggestions cite current graph components.
- User can approve suggested changes.
- Re-validation runs after approved changes.

Dependencies: Optimization suggestions.

Suggested labels: `epic:architecture-intelligence`, `performance`, `ai`

## Epic: Collaboration Features

### Issue: Add Multi-User Editing

Description: Allow multiple users to edit the same architecture project.

User story: As a team member, I want to collaborate on an architecture diagram with others.

Technical notes: Requires database persistence, user identity, locking or conflict resolution, and real-time state sync.

Acceptance criteria:

- Multiple users can open the same project.
- Changes are synchronized or safely versioned.
- Conflicts do not silently overwrite work.

Dependencies: Authentication, database persistence.

Suggested labels: `epic:collaboration`, `frontend`, `backend`

### Issue: Add Shared Projects

Description: Group saved architectures into named projects that can be shared with teammates.

User story: As a project owner, I want to organize architectures and share them with a team.

Technical notes: Add project model, ownership, membership, and permissions.

Acceptance criteria:

- Users can create projects.
- Architectures can be assigned to projects.
- Project members can view shared architectures.

Dependencies: Authentication, RBAC.

Suggested labels: `epic:collaboration`, `backend`, `frontend`

### Issue: Add Architecture Comments

Description: Allow users to comment on nodes, edges, and whole architectures.

User story: As a reviewer, I want to leave feedback directly on architecture components.

Technical notes: Comments should reference graph IDs and survive save/load.

Acceptance criteria:

- Users can add comments to nodes and edges.
- Comments appear in a review panel.
- Comments are preserved with saved projects.

Dependencies: Shared projects, persistence.

Suggested labels: `epic:collaboration`, `frontend`, `backend`

### Issue: Add Review Workflow

Description: Support draft, review requested, approved, and rejected states for architecture versions.

User story: As a team lead, I want a structured review process before an architecture is approved.

Technical notes: Add review status, reviewers, decisions, and change history.

Acceptance criteria:

- Architecture versions can enter review.
- Reviewers can approve or request changes.
- Status appears in project and architecture views.

Dependencies: Version history, comments, authentication.

Suggested labels: `epic:collaboration`, `workflow`, `backend`

### Issue: Add Version History

Description: Track saved versions of each architecture graph and allow restore or comparison.

User story: As a user, I want to recover previous versions and understand how designs evolved.

Technical notes: Store immutable snapshots and metadata for each save.

Acceptance criteria:

- Each save creates or updates a version record.
- Users can view previous versions.
- Users can restore a previous version.

Dependencies: Persistence model upgrade.

Suggested labels: `epic:collaboration`, `backend`, `frontend`

## Epic: Diagram Features

### Issue: Add Better Layout Engine

Description: Replace simple layout logic with a graph layout engine for cleaner diagrams.

User story: As a user, I want diagrams to look organized without manual rearrangement.

Technical notes: Evaluate Dagre, ELK, or another layout engine compatible with React Flow.

Acceptance criteria:

- Layout works for templates, generated graphs, and edited graphs.
- Layers and groups are visually respected.
- Layout does not overlap labels or controls.

Dependencies: React Flow canvas.

Suggested labels: `epic:diagram-features`, `frontend`, `layout`

### Issue: Add Swimlanes

Description: Render architecture layers as swimlanes in the diagram.

User story: As a presenter, I want stakeholders to see which layer each component belongs to.

Technical notes: Use graph groups or layer metadata to create visual regions.

Acceptance criteria:

- Nodes are grouped by layer.
- Swimlanes resize with contained nodes.
- Exports can optionally include layer grouping.

Dependencies: Better layout engine, group metadata.

Suggested labels: `epic:diagram-features`, `frontend`

### Issue: Add Group Collapsing

Description: Allow users to collapse and expand logical groups or layers.

User story: As a user with a large architecture, I want to focus on one part of the diagram at a time.

Technical notes: Preserve hidden node/edge state in frontend only at first. Later persist layout state.

Acceptance criteria:

- Users can collapse a group.
- Collapsed groups show a readable summary.
- Expanding restores the original nodes and edges.

Dependencies: Swimlanes, group metadata.

Suggested labels: `epic:diagram-features`, `frontend`

### Issue: Add Animated Payload Simulation

Description: Animate payload movement through the graph for walkthroughs and demos.

User story: As a presenter, I want to show data moving through the architecture step by step.

Technical notes: Use existing edge payload metadata and presentation mode step data.

Acceptance criteria:

- Animation follows graph edges.
- Current payload details are visible.
- Animation can pause, resume, and step forward.

Dependencies: Presentation mode, payload metadata.

Suggested labels: `epic:diagram-features`, `frontend`, `presentation`

### Issue: Add Live Graph Minimap

Description: Add a minimap for navigating larger architecture diagrams.

User story: As a user, I want to navigate large graphs without losing context.

Technical notes: Use React Flow minimap or custom implementation if needed.

Acceptance criteria:

- Minimap appears on large diagrams.
- Current viewport is visible.
- Minimap styling fits the planner UI.

Dependencies: React Flow canvas.

Suggested labels: `epic:diagram-features`, `frontend`

## Epic: Export Features

### Issue: Add PNG Export

Description: Export the current diagram as a PNG image.

User story: As a user, I want a quick image export for slides, docs, and chat messages.

Technical notes: Use React Flow viewport capture or an HTML-to-image library.

Acceptance criteria:

- Export includes the visible graph.
- Output is readable at common screen sizes.
- Export works after editing.

Dependencies: React Flow canvas.

Suggested labels: `epic:export-features`, `frontend`

### Issue: Add PDF Export

Description: Export architecture documentation and diagram views as a PDF.

User story: As a consultant, I want a polished PDF for stakeholders.

Technical notes: Combine generated Markdown, validation results, and diagram image.

Acceptance criteria:

- PDF includes overview, diagram, validation, and risks.
- Download works from the frontend.
- Content matches the current graph.

Dependencies: Documentation generator, PNG export.

Suggested labels: `epic:export-features`, `frontend`, `docs`

### Issue: Add PowerPoint Export

Description: Generate a presentation deck from the architecture graph, documentation, and walkthrough steps.

User story: As a solutions engineer, I want a ready-to-present deck from the architecture.

Technical notes: Create slides for overview, component responsibilities, data flow, validation, and recommendations.

Acceptance criteria:

- Export creates a `.pptx` file.
- Slides include graph data and walkthrough steps.
- No unsupported services or invented flows appear.

Dependencies: Presentation mode, documentation generator.

Suggested labels: `epic:export-features`, `frontend`, `presentation`

### Issue: Add ADR Export

Description: Export architecture decisions as Architecture Decision Records.

User story: As an engineering team, I want architecture choices documented as ADRs.

Technical notes: Use graph metadata, selected pattern, reasoning report, and approved optimization suggestions.

Acceptance criteria:

- Export includes decision, context, options, consequences, and status.
- ADR content references existing graph data.
- User can download Markdown ADR files.

Dependencies: Documentation generator, reasoning report.

Suggested labels: `epic:export-features`, `docs`, `backend`

### Issue: Add Infrastructure Report Export

Description: Generate a structured infrastructure readiness report.

User story: As a reviewer, I want a report that summarizes production readiness, risks, and missing details.

Technical notes: Combine validation, optimization suggestions, documentation, and catalog metadata.

Acceptance criteria:

- Report includes security, reliability, observability, data, and export readiness.
- Report includes validation score and critical issues.
- Report can be downloaded.

Dependencies: Validation engine, documentation generator.

Suggested labels: `epic:export-features`, `backend`, `frontend`

## Epic: Enterprise Features

### Issue: Add Authentication

Description: Add user login and authenticated API access.

User story: As an organization, I want only authorized users to access saved architecture projects.

Technical notes: Evaluate OAuth/OIDC support. Keep local development simple.

Acceptance criteria:

- Users can sign in and sign out.
- API routes protect project data.
- Local demo mode remains available.

Dependencies: Database persistence.

Suggested labels: `epic:enterprise`, `auth`, `backend`, `frontend`

### Issue: Add RBAC

Description: Add role-based access control for project owners, editors, reviewers, and viewers.

User story: As a team lead, I want different users to have appropriate access levels.

Technical notes: Add roles, permissions, and route-level checks.

Acceptance criteria:

- Project roles control view/edit/delete/review actions.
- Unauthorized actions are blocked.
- UI hides unavailable actions.

Dependencies: Authentication, shared projects.

Suggested labels: `epic:enterprise`, `rbac`, `backend`

### Issue: Add Teams and Projects

Description: Add organization/team-level project management.

User story: As an enterprise user, I want architecture work organized by team and project.

Technical notes: Model teams, memberships, projects, and architecture records.

Acceptance criteria:

- Users can belong to teams.
- Teams can own projects.
- Projects can contain multiple architectures.

Dependencies: Authentication, RBAC.

Suggested labels: `epic:enterprise`, `backend`, `frontend`

### Issue: Add Audit Logging

Description: Track important project and architecture actions.

User story: As an administrator, I want an audit trail of architecture changes and approvals.

Technical notes: Log create, update, delete, approve, export, and permission changes.

Acceptance criteria:

- Audit events include actor, action, timestamp, and target.
- Admin users can inspect audit history.
- Sensitive values are not logged.

Dependencies: Authentication, version history.

Suggested labels: `epic:enterprise`, `audit`, `backend`

### Issue: Add Usage Analytics

Description: Track feature usage and common generation/validation outcomes.

User story: As a product owner, I want to understand how users use the platform.

Technical notes: Capture aggregate events without storing prompt secrets by default.

Acceptance criteria:

- Analytics track major actions such as generate, validate, save, export, and present.
- Sensitive prompt/graph details are not collected without explicit policy.
- Dashboard or report summarizes usage.

Dependencies: Authentication, audit model.

Suggested labels: `epic:enterprise`, `analytics`, `product`

## Epic: Infrastructure-as-Code

### Issue: Add Terraform Export

Description: Generate Terraform skeletons from supported architecture graph nodes.

User story: As an engineer, I want to convert approved architecture diagrams into starting Terraform modules.

Technical notes: Start with a limited set of Azure services and clear unsupported-service warnings.

Acceptance criteria:

- Export creates Terraform files for supported nodes.
- Unsupported services are listed clearly.
- Generated code is labeled as a starter skeleton.

Dependencies: Azure service catalog, graph metadata.

Suggested labels: `epic:iac`, `terraform`, `backend`

### Issue: Add Bicep Export

Description: Generate Azure Bicep templates from supported graph nodes.

User story: As an Azure engineer, I want Azure-native IaC output from the graph.

Technical notes: Map catalog service IDs to Bicep resource templates.

Acceptance criteria:

- Export creates Bicep for supported Azure services.
- Required missing parameters are listed.
- Validation warns when graph metadata is insufficient.

Dependencies: Azure service catalog, IaC metadata.

Suggested labels: `epic:iac`, `bicep`, `azure`

### Issue: Add Pulumi Export

Description: Generate Pulumi starter code from supported graph nodes.

User story: As a platform engineer, I want infrastructure output in Pulumi.

Technical notes: Decide initial language target, such as TypeScript or Python.

Acceptance criteria:

- Export creates Pulumi code for supported services.
- Unsupported resources are reported.
- Generated output references graph node IDs and labels.

Dependencies: IaC metadata, provider mapping.

Suggested labels: `epic:iac`, `pulumi`, `backend`

### Issue: Reverse Engineer Architecture from IaC

Description: Parse existing IaC files and create an `ArchitectureGraph`.

User story: As an engineer, I want to visualize existing infrastructure definitions.

Technical notes: Start with Terraform or Bicep. Build parser/import services separate from export services.

Acceptance criteria:

- Import creates nodes for recognized resources.
- Import creates edges where dependencies are explicit.
- Unknown resources are preserved as custom nodes or warnings.

Dependencies: Import systems, IaC parser.

Suggested labels: `epic:iac`, `import`, `backend`

## Epic: Import Systems

### Issue: Import draw.io Diagrams

Description: Convert draw.io XML diagrams into architecture graphs.

User story: As a user with existing diagrams, I want to import them instead of rebuilding from scratch.

Technical notes: Parse mxGraph XML, map shapes to nodes, and preserve labels and edges.

Acceptance criteria:

- Import reads `.drawio` or XML files.
- Nodes and edges are created from diagram elements.
- Unknown metadata is represented as missing details.

Dependencies: Graph schema, upload flow.

Suggested labels: `epic:imports`, `drawio`, `backend`, `frontend`

### Issue: Import Terraform

Description: Parse Terraform files and create architecture graphs.

User story: As a platform engineer, I want to visualize infrastructure already described in Terraform.

Technical notes: Use an HCL parser instead of string parsing.

Acceptance criteria:

- Import recognizes common Azure resources.
- Dependencies become edges when available.
- Unsupported resources are listed.

Dependencies: IaC reverse engineering.

Suggested labels: `epic:imports`, `terraform`, `backend`

### Issue: Import Azure ARM Templates

Description: Parse ARM templates and convert resources into architecture graph nodes.

User story: As an Azure user, I want to visualize existing ARM deployments.

Technical notes: Parse JSON ARM resources and dependencies.

Acceptance criteria:

- ARM resources become graph nodes.
- Explicit dependencies become edges.
- Validation runs after import.

Dependencies: Azure catalog, import framework.

Suggested labels: `epic:imports`, `azure`, `backend`

### Issue: Import Architecture Screenshots

Description: Explore screenshot-based import for existing architecture images.

User story: As a user, I want to turn a screenshot into a starting architecture graph.

Technical notes: This is advanced and likely requires vision AI. Imported results must be marked low-confidence and user-reviewed.

Acceptance criteria:

- User can upload an image.
- System returns a draft graph or structured extraction result.
- User must approve or edit detected components.

Dependencies: AI provider integration, import framework.

Suggested labels: `epic:imports`, `ai`, `research`

## Epic: Advanced AI Features

### Issue: Add Architecture Chat Assistant

Description: Add a chat interface that can answer questions about the current architecture graph.

User story: As a user, I want to ask questions about my architecture without manually reading every panel.

Technical notes: Ground responses in current graph, validation, catalog, and reasoning report. Do not mutate graph through chat without explicit approval.

Acceptance criteria:

- Assistant answers graph-specific questions.
- Responses cite graph components or validation findings.
- Unsupported services or flows are not invented.

Dependencies: AI provider integration, graph context builder.

Suggested labels: `epic:advanced-ai`, `chat`, `frontend`, `backend`

### Issue: Add Explain This Architecture

Description: Generate stakeholder-friendly and technical explanations of the current architecture.

User story: As a presenter, I want concise explanations tailored to different audiences.

Technical notes: Use existing graph, payloads, reasoning report, and validation output.

Acceptance criteria:

- User can choose business, technical, or security explanation.
- Explanation matches the graph.
- No unsupported components are invented.

Dependencies: Documentation generator, presentation mode.

Suggested labels: `epic:advanced-ai`, `ai`, `docs`

### Issue: Add Optimize for Lower Cost

Description: Suggest cost-oriented architecture improvements without automatically changing the graph.

User story: As a user, I want to understand lower-cost alternatives and tradeoffs.

Technical notes: Use catalog cost notes first. Add pricing data later.

Acceptance criteria:

- Suggestions are catalog-approved.
- Tradeoffs and risks are shown.
- User approval is required before graph changes.

Dependencies: Cost estimation AI, optimization suggestions.

Suggested labels: `epic:advanced-ai`, `cost`, `ai`

### Issue: Add Optimize for Scalability

Description: Suggest scalability-oriented improvements for the current architecture.

User story: As an engineer, I want to improve scalability while understanding tradeoffs.

Technical notes: Use volume, frequency, bottleneck detection, and catalog metadata.

Acceptance criteria:

- Suggestions cite bottleneck or validation findings.
- Proposed services are catalog-approved.
- Approved changes trigger re-validation.

Dependencies: Scalability estimation AI, bottleneck detection.

Suggested labels: `epic:advanced-ai`, `scalability`, `ai`

### Issue: Add Convert to Event-Driven

Description: Suggest a user-approved transformation from a batch or synchronous graph into an event-driven architecture.

User story: As an architect, I want to explore an event-driven version of my architecture.

Technical notes: Use architecture patterns and service connection rules. Present changes as a preview diff.

Acceptance criteria:

- System proposes graph changes but does not apply them automatically.
- User can review added/removed/updated nodes and edges.
- Final graph validates after approval.

Dependencies: Architecture diffing, event-driven patterns.

Suggested labels: `epic:advanced-ai`, `architecture`, `ai`

### Issue: Add Convert to RAG Pipeline

Description: Suggest a user-approved transformation from a document or search workflow into a RAG pipeline.

User story: As an AI engineer, I want to see how my document architecture would become a RAG architecture.

Technical notes: Use the RAG pattern and catalog-approved services such as Azure AI Search. Keep unsupported services rejected.

Acceptance criteria:

- Proposed RAG graph changes are previewed.
- User approval is required.
- Resulting graph contains only supported catalog services or explicit custom nodes.

Dependencies: Architecture diffing, RAG pattern, catalog validation.

Suggested labels: `epic:advanced-ai`, `rag`, `ai`

