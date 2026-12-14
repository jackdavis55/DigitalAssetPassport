# ModulePass Nuclear
## Product and implementation specification
**Version:** 2.0 | **Project:** North Gare SMR | **Target:** Next.js / VS Code / Codex

> North Gare SMR is fictional. Xe-100 is a real X-energy reactor design; all identifiers, suppliers, records, dates, configurations and statuses below are invented demonstration data, not vendor specifications or actual plant information. This application is an administrative evidence-management prototype, not a safety system, engineering authority or plant control interface.

> V2 consolidated specification: sections 14–23 extend and supersede conflicting baseline requirements in sections 1–13.

## 1. Product objective
Build a vendor-independent digital passport platform that connects manufactured assets to their controlled lifecycle evidence, from procurement and manufacture through delivery, installation, commissioning and operational handover. Support FOAK learning and controlled replication to NOAK projects. A passport is an index of identity, provenance, evidence and recorded decisions, not a certificate of nuclear safety.

### Success criteria
- Find a passport by identifier, serial number, module, supplier or QR scan in seconds.
- Identify missing, superseded or unreviewed evidence without opening multiple systems.
- Show custody, revision and recorded acceptance history with attributable audit events.
- Compare equivalent assets across deployments without inheriting approvals automatically.
- Export a reproducible evidence index for an authorised reviewer.

## 2. Scope and users
| Role | Responsibilities |
|---|---|
| Viewer | Read permitted passports and dashboards |
| Supplier contributor | Submit evidence for assigned assets only |
| Quality reviewer | Review submissions, request corrections, record disposition |
| Handover coordinator | Manage administrative handover packs and dependencies |
| Project administrator | Configure templates, membership and reference data |
| Auditor | Read immutable history and export permitted records |

Enforce permissions server-side and at object level. Contributors cannot accept their own submissions. No application role can authorise actual nuclear activities. Production identity federation and customer-specific assurance are outside MVP scope.

## 3. Technical architecture
- Next.js App Router, TypeScript strict mode, React, Node.js LTS; use current mutually compatible stable versions and commit the lockfile.
- Tailwind CSS, shadcn/ui (Radix primitives), Lucide React, Recharts, TanStack Table, React Hook Form and Zod.
- PostgreSQL with Prisma ORM; local Docker Compose database; migrations and deterministic seed script.
- Auth.js with local development accounts; production OIDC integration behind an adapter. No hard-coded production credentials.
- Private object storage adapter (local filesystem for demo, S3-compatible for deployment); metadata in PostgreSQL. Files never in public assets directory.
- Server Components for initial reads; Client Components for interactive tables, charts and forms; Route Handlers for integrations and exports; server-side service layer for mutations.
- Vitest for domain tests, Playwright for browser tests, ESLint and TypeScript checks.
- Use npm; provide `.env.example`, `README.md`, Docker Compose, migrations and seed command. No external paid service required for local demo.

```text
src/
  app/(auth)/login/
  app/(workspace)/dashboard/
  app/(workspace)/passports/[id]/
  app/(workspace)/modules/
  app/(workspace)/evidence/
  app/(workspace)/suppliers/
  app/(workspace)/handover/
  app/(workspace)/learning/
  app/(workspace)/audit/
  app/(workspace)/settings/
  app/api/
  components/{layout,passports,evidence,charts,ui}/
  lib/{auth,db,validation,permissions,storage}/
  services/{passports,evidence,workflow,audit,exports}/
prisma/{schema.prisma,seed.ts}
tests/{unit,e2e}/
```

## 4. Visual design system
Modern technical engineering workstation: restrained, information-dense, precise and readable. Default dark theme with optional light theme. No gradients, excessive glass effects or decorative stock photography.

| Token | Dark | Light |
|---|---|---|
| Canvas | #0B1220 | #F3F6FA |
| Surface | #111C2C | #FFFFFF |
| Elevated | #18263A | #EAF0F6 |
| Border | #304158 | #CBD5E1 |
| Primary text | #E7EDF5 | #172436 |
| Secondary text | #A8B8CC | #475569 |
| Accent | #38BDF8 | #0369A1 |
| Accepted | #34D399 | #047857 |
| Attention | #FBBF24 | #92400E |
| Blocked | #FB7185 | #BE123C |

Typography: IBM Plex Sans for UI, IBM Plex Mono for identifiers, dates and numeric metrics; use locally bundled or next/font fonts with system fallback. Body 14px, table 13px, page titles 26px, metrics 30px. 4px spacing base, 8px card radius, thin borders. WCAG AA contrast, visible focus, keyboard navigation, status labels plus icons (never colour alone). Responsive desktop-first layout; tables scroll horizontally on mobile.

Lucide icons: LayoutDashboard, Package, Boxes, FileCheck2, Factory, Truck, ClipboardCheck, GitCompare, History, ShieldCheck, Settings, Search, QrCode, AlertTriangle, Download, ChevronRight, ScanLine. Use 18–20px navigation icons; 16px inline icons.

### Workspace shell
Left sidebar (240px, collapsible), top bar with project selector, global search, theme toggle and user menu. Breadcrumbs and page actions below. Persistent `DEMONSTRATION DATA` label. Main navigation: Overview, Passports, Module hierarchy, Evidence, Suppliers, Handover, Fleet learning, Audit, Settings. Avoid dead buttons; implement or explicitly disable with explanation.

## 5. Screens and interactions
### Dashboard
KPI cards: registered passports, evidence reviewed/required, unresolved issues, handover packs ready for review. Charts: lifecycle distribution, evidence status by module, overdue reviews, supplier submission status. Recent audit activity and actionable exception table. All metrics derived from database records and filtered by project; clicking a metric opens the matching filtered list. No readiness percentage implies safety acceptance.

### Passport register
Search, sortable columns, pagination, filters for project, parent module, supplier, lifecycle stage, evidence status and open issues. Columns: passport ID, title, asset tag, supplier, revision, stage, evidence coverage, exceptions, updated date. Create passport, CSV export, saved filter state in URL. Bulk export only; no bulk approval.

### Passport detail
Header: ID, name, serial, revision, supplier, parent module, stage, QR and export actions. Tabs:
- Overview: metadata, ownership, administrative status, linked assets and open actions.
- Evidence: requirement checklist, submissions, revision history, reviewer and decision; upload and review actions.
- Configuration: declared reference revision and recorded changes; no engineering calculations.
- Issues: non-conformance references, administrative actions, owners and due dates.
- Custody: chronological transfers, recorded condition and attachments.
- Handover: evidence index, missing prerequisites, recorded decisions.
- History: audit events and previous passport revisions.

QR encodes an opaque passport URL or UUID only; authenticated access required. Generate real QR codes with a library; allow printable labels and manual lookup. Optional camera scanning with permission and manual fallback.

### Module hierarchy
Expandable tree: project > unit > module > component. Show aggregate evidence counts and unresolved issues; drill down to passport. Reject cycles and cross-project parent links.

### Evidence workspace
Queue for submitted, under review, correction requested, accepted and superseded evidence. Preview safe file types, download authorised originals, compare metadata revisions, record reviewer comments. File hash (SHA-256), upload timestamp and uploader captured automatically. Restrict file size/type; quarantine unscanned files in production. Never execute uploaded content.

### Suppliers
Supplier profiles, assigned passports, submission status, outstanding administrative actions and contact role (fictional data only). Supplier users see only assigned records.

### Handover
Build a versioned pack containing passport metadata, required evidence index, document revisions, hashes, unresolved exceptions and recorded reviewer decisions. Export PDF summary and CSV manifest; optionally ZIP authorised files. Snapshot the pack at generation. A pack can be ready for review, not automatically approved for physical use.

### Fleet learning
Compare reference asset types across fictional FOAK and NOAK deployments. Record lesson, applicability assessment, owner, action and verification evidence. Clone templates and requirement definitions only; never clone acceptance decisions, evidence, serials or custody history.

### Audit and settings
Filter audit events by actor, date, entity and action; export authorised events. Configure project, users, suppliers, evidence templates and role assignments. Append-only audit events with before/after metadata and correlation ID; production tamper resistance requires separate protected storage.

## 6. Data model
Use UUID primary keys, UTC timestamps, foreign keys and project-scoped unique constraints. Store enum values as stable machine keys. All mutable entities include createdAt, updatedAt and optimistic version where appropriate.

| Entity | Essential fields |
|---|---|
| Project | id, code, name, designLabel, deploymentType, demoFlag |
| User / Membership | id, email, displayName; projectId, userId, role, supplierId nullable |
| Supplier | id, projectId, code, name, status |
| Passport | id, projectId, parentId nullable, supplierId nullable, passportCode, assetTag, serial, title, assetType, referenceRevision, lifecycleStage, ownerId, version |
| EvidenceTemplate | id, projectId, assetType, name, version |
| EvidenceRequirement | id, passportId, templateVersion, code, title, required, dueDate |
| EvidenceSubmission | id, requirementId, revision, fileId, sourceRef, status, submittedBy, submittedAt, supersedesId |
| FileObject | id, storageKey, filename, mimeType, sizeBytes, sha256, scanStatus |
| ReviewDecision | id, submissionId, reviewerId, outcome, rationale, decidedAt |
| Issue | id, passportId, reference, title, category, status, ownerId, dueDate, resolutionRef |
| CustodyEvent | id, passportId, fromParty, toParty, recordedAt, conditionNote, evidenceId |
| ConfigurationEvent | id, passportId, previousRevision, newRevision, changeRef, recordedBy, recordedAt |
| HandoverPack | id, passportId, version, status, manifestJson, generatedBy, generatedAt |
| Lesson / Applicability | id, sourcePassportId, title, description; lessonId, targetPassportId, status, ownerId, verificationRef |
| AuditEvent | id, projectId, actorId, entityType, entityId, action, beforeJson, afterJson, correlationId, timestamp |

Indexes: project+passportCode unique; project+assetTag unique; passport+requirement code unique; requirement+revision unique; project+stage; submission status; audit entity+timestamp. Restrict destructive deletes; archive records and retain references.

## 7. Workflow and business rules
Lifecycle stages: REGISTERED, MANUFACTURING, FACTORY_REVIEW, IN_TRANSIT, RECEIVED, INSTALLATION_RECORDS, COMMISSIONING_RECORDS, HANDOVER_REVIEW, IN_SERVICE, RETIRED. These describe recorded administrative milestones only. Stage changes require authorised user, reason and supporting reference; no automatic advancement from a dashboard score.

Evidence transitions: DRAFT → SUBMITTED → UNDER_REVIEW → ACCEPTED or CORRECTION_REQUESTED. Corrections create new revisions; accepted revisions may become SUPERSEDED only when replacement is accepted. Preserve previous decisions. Reviewer cannot be submitter. Required evidence counts as covered only when a current accepted revision exists. Optional evidence excluded from denominator. Zero required items displays N/A, not 100%.

Handover readiness: all mandatory evidence covered and no unresolved designated blocking administrative issue. Missing prerequisites shown individually. Authorised external acceptance reference is separate from calculated readiness. No override of regulatory or engineering requirements. All mutations transactional with audit event; stale updates return conflict.

## 8. API contract
JSON responses with typed DTOs; validate inputs with Zod; enforce membership and supplier scope on every request. Use 400 validation, 401 unauthenticated, 403 forbidden, 404 unavailable, 409 conflict. Paginated lists return items, total, page, pageSize. Use opaque IDs, not raw storage paths.

| Method | Route | Purpose |
|---|---|---|
| GET/POST | /api/passports | List/create |
| GET/PATCH | /api/passports/:id | Detail/update metadata |
| POST | /api/passports/:id/stage | Record lifecycle milestone |
| POST | /api/requirements/:id/submissions | Submit evidence |
| POST | /api/submissions/:id/reviews | Record review decision |
| GET | /api/files/:id/download | Authorised download |
| POST | /api/passports/:id/issues | Create issue |
| POST | /api/passports/:id/custody | Record custody |
| POST | /api/passports/:id/handover | Generate snapshot |
| GET | /api/handover/:id/export | Export manifest |
| GET | /api/dashboard | Derived project metrics |
| GET | /api/audit | Scoped audit history |

## 9. Fictional North Gare SMR seed dataset
Project `NG-SMR-FOAK`, North Gare SMR, design label `Xe-100 (illustrative)`, unit `NG-U01`. Second fictional project `NG-SMR-NOAK`, unit `NG-U02`, for template replication. No actual plant layout, dimensions, operating parameters, safety classifications or engineering acceptance criteria are represented. Asset categories are generic illustrative records, not an authenticated Xe-100 bill of materials.

### Parent module records
| ID | Title |
|---|---|
| NG-M01 | Heat transfer equipment group |
| NG-M02 | Auxiliary mechanical equipment group |
| NG-M03 | Electrical services group |
| NG-M04 | Instrumentation services group |
| NG-M05 | Structural and handling equipment group |

### Component passports
All suppliers are fictional. Coverage is accepted mandatory evidence / required evidence; seed actual evidence rows to match these counts. Issues are administrative demonstration exceptions only.

| Passport | Parent | Component title | Supplier code | Rev | Stage | Coverage | Open issue |
|---|---|---|---|---|---|---|---|
| NG-P001 | M01 | Steam generator assembly (illustrative) | S01 | B | FACTORY_REVIEW | 5/6 | Missing signed inspection index |
| NG-P002 | M01 | Heat transfer equipment support frame | S02 | A | RECEIVED | 6/6 | None |
| NG-P003 | M02 | Auxiliary pump skid | S03 | C | MANUFACTURING | 3/6 | Supplier record revision mismatch |
| NG-P004 | M02 | Service water valve assembly | S03 | A | FACTORY_REVIEW | 4/6 | Certificate review pending |
| NG-P005 | M02 | Ventilation equipment skid | S04 | B | IN_TRANSIT | 6/6 | None |
| NG-P006 | M03 | Electrical distribution cabinet | S05 | B | RECEIVED | 6/6 | None |
| NG-P007 | M03 | Cable support assembly | S02 | A | INSTALLATION_RECORDS | 5/6 | Installation record pending |
| NG-P008 | M03 | Auxiliary power enclosure | S05 | A | FACTORY_REVIEW | 4/6 | Document index incomplete |
| NG-P009 | M04 | Instrument mounting assembly | S06 | A | MANUFACTURING | 2/6 | None |
| NG-P010 | M04 | Monitoring equipment cabinet | S06 | C | RECEIVED | 6/6 | None |
| NG-P011 | M05 | Prefabricated structural frame | S02 | B | HANDOVER_REVIEW | 6/6 | None |
| NG-P012 | M05 | Equipment handling fixture | S07 | A | FACTORY_REVIEW | 5/6 | Reviewer response pending |
| NG-P013 | M02 | Utility pipework support assembly | S03 | A | REGISTERED | 0/6 | None |
| NG-P014 | M03 | Lighting distribution assembly | S05 | A | INSTALLATION_RECORDS | 6/6 | None |
| NG-P015 | M05 | Access platform assembly | S07 | B | HANDOVER_REVIEW | 6/6 | None |

Use full parent codes NG-M01 etc.; generate serials `DEMO-SN-0001` onwards and asset tags `NG-U01-A0001` onwards. Seed fixed dates in 2032 for demonstration; use a configurable demo reference date of 2032-06-15 for overdue charts. Display demo clock clearly.

| Supplier code | Fictional supplier |
|---|---|
| S01 | Northmere Thermal Fabrication |
| S02 | Fenbridge Structural Systems |
| S03 | Alder Quay Mechanical |
| S04 | Greyhaven Air Systems |
| S05 | Meridian Fen Electrical |
| S06 | Eastmere Instrument Services |
| S07 | Wrenford Industrial Handling |

### Evidence template (six mandatory records per component)
E01 approved reference document index; E02 supplier material/component declaration; E03 manufacturing record index; E04 inspection record index; E05 factory review record; E06 handover information index. These are demonstration administrative categories, not a real nuclear inspection plan. Generate synthetic text files visibly marked DEMO, with document IDs `NG-P001-E01-R01` etc., hashes and reviewer decisions. For uncovered requirements alternate missing, submitted and correction requested statuses deterministically; align named issues with relevant requirements. Add one superseded revision to NG-P003 and NG-P010. Seed custody events for in-transit/received assets and sample audit history. Parent modules aggregate children and have no separate mandatory requirements in MVP.

### Detailed example: NG-P001
```json
{
  "passportCode": "NG-P001",
  "projectCode": "NG-SMR-FOAK",
  "parentCode": "NG-M01",
  "assetTag": "NG-U01-A0001",
  "serial": "DEMO-SN-0001",
  "title": "Steam generator assembly (illustrative)",
  "supplierCode": "S01",
  "referenceRevision": "B",
  "lifecycleStage": "FACTORY_REVIEW",
  "demoFlag": true,
  "evidence": [
    {"code":"E01","status":"ACCEPTED","revision":"01"},
    {"code":"E02","status":"ACCEPTED","revision":"01"},
    {"code":"E03","status":"ACCEPTED","revision":"01"},
    {"code":"E04","status":"CORRECTION_REQUESTED","revision":"01"},
    {"code":"E05","status":"ACCEPTED","revision":"01"},
    {"code":"E06","status":"ACCEPTED","revision":"01"}
  ],
  "issue": {"reference":"NG-ISS-001","title":"Missing signed inspection index","status":"OPEN","blocking":true}
}
```
The example is a UI fixture; derive coverage rather than persisting the fraction. For NOAK seed three equivalent component types with fresh IDs and no accepted evidence. Seed lessons: standardise document naming; require supplier revision metadata; verify handover index completeness. Link applicability to NOAK records with pending or verified administrative actions.

## 10. Security, assurance and non-functional requirements
- No OT connection, reactor controls, operational instructions or real sensitive plant data. No automated engineering or safety acceptance.
- Authentication, project-scoped RBAC, least privilege, secure cookies, CSRF protection for mutations, rate limits, parameterised ORM queries, upload validation and safe error messages.
- Production deployment requires threat modelling, independent testing, information classification, backup/restore testing, retention policy, supplier assurance and proportionate software V&V. Consider applicable ONR arrangements, ISO 19443 and IAEA management-system guidance with qualified customer review; no compliance claim.
- Store secrets outside source control; encrypt transport and production storage; redact logs. Use dependency scanning and locked dependencies.
- Aim for p95 list response under 1 second with 10,000 synthetic passports on documented local test hardware; measure rather than claim achievement. Paginate and index queries.
- Accessible keyboard controls, reduced-motion support, loading skeletons, empty/error states, confirmation for consequential actions.

## 11. Codex implementation sequence
1. Scaffold Next.js, dependencies, linting, theme tokens, navigation and README. Verify build.
2. Implement Prisma schema, migration, Docker Compose, deterministic seed and local auth. Test project isolation.
3. Build dashboard, register, detail tabs and hierarchy using database queries, not hardcoded UI counts.
4. Implement evidence uploads, review workflow, issue management, audit and QR labels.
5. Implement custody, handover snapshot/export, supplier workspace and NOAK learning.
6. Add tests, accessibility checks, responsive polish and production limitations documentation.

Suggested commands after implementation: `npm ci`, `docker compose up -d`, `npm run db:migrate`, `npm run db:seed`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`. Define these scripts in package.json. Document demo accounts and local-only credentials in README; refuse demo auth configuration in production.

## 12. Acceptance tests / definition of done
- [ ] Clean checkout starts locally following README without paid services.
- [ ] All 16 FOAK component records and five parent modules render; four NOAK component records are separate.
- [ ] Dashboard shows 16 FOAK component passports, 80/102 accepted evidence records (verify from seed), and correct live counts after mutation.
- [ ] Search and filters work, persist in URL and export respects permissions.
- [ ] Supplier cannot read another supplier's passport or file via direct URL/API.
- [ ] Submitter cannot review own evidence; invalid transitions rejected; superseded evidence preserved.
- [ ] Evidence revision changes recalculate coverage; blocking issues prevent administrative ready-for-review status.
- [ ] QR resolves to correct passport behind authentication.
- [ ] Handover export contains immutable snapshot metadata, hashes and explicit exceptions.
- [ ] NOAK clone creates fresh records with no inherited approvals.
- [ ] Audit events exist for all mutations and cannot be edited through UI/API.
- [ ] Loading, empty, forbidden, conflict and failure states are usable.
- [ ] Tests, lint, typecheck and production build pass; no console errors in core journeys.

## 13. Initial Codex prompt
Read this specification as the source of truth. Inspect the repository before editing; preserve existing work. Implement in the phases above, starting with the local runnable foundation. Use real database-backed functionality, not static mock dashboards. Make small reviewable changes and run relevant checks after each phase. Record deviations and unresolved decisions in README. Use only fictional data and clearly label it. Do not implement plant control or automated safety approval. Where a requirement is ambiguous, choose the simplest reversible implementation and document the assumption. Do not claim completion of untested functionality.

## 14. V2 asset passport experience (normative)
The following V2 requirements supersede conflicting V1 screen, seed, navigation and implementation instructions. Retain all other V1 functionality. Product tagline: Every asset. Every origin. Every event.

Every module, assembly and component has a permanent passport UUID and human-readable code, independent of owner, location or revision. Default `/passports/[id]` is a distinctive passport cover, not a generic edit form. Provide card and table modes in the register. Each card uses the asset's own image, identity, stage and exception summary.

### Cover layout
- Desktop: full-width identity masthead with breadcrumb, passport number in IBM Plex Mono, asset title, project/unit, revision, QR, export and authorised edit actions. Below, a 40/60 image and identity split, then lifecycle strip, evidence summary, recent history and related assets. Mobile stacks in reading order.
- Use the existing midnight/steel/cyan palette, thin technical grid lines, subtle blueprint motif and restrained passport-style typography. No decorative gradients. Status text and icons accompany colour. Provide light print theme.
- Hero image is selected per asset; gallery includes captions, thumbnails and image comparison. Seed unique local SVG illustrations for every asset (generic industrial silhouettes, visibly marked illustrative, not engineering drawings); allow authorised photo upload and hero replacement. Do not scrape or imply authentic vendor imagery. No image means explicit placeholder.
- Identity panel: passport code, asset tag, serial, manufacturer, supplier, asset type, parent, reference revision, recorded manufacture date, current custodian and lifecycle stage. Distinguish unknown, not applicable and not yet recorded.
- Summary metrics: reviewed mandatory evidence / applicable mandatory evidence, recorded lifetime events, open reviews, custody gaps and overdue preservation tasks. Show mandatory blockers separately; no safety score.
- Lifecycle strip: origin, manufacture, inspection, transport, storage, installation, commissioning, operation, retirement. Repeated stages allowed; strip summarises recorded milestones, not a linear authorisation workflow. Click stage to filter history.
- Passport stamps are visual representations of recorded milestones with date, source and reviewer; never simulated regulatory seals. QR resolves to authenticated permanent URL. Export integrity hash is not a signature or safety certification.
- Tabs/routes: overview, technical-data, provenance, manufacturing, quality, transport, storage, environment, timeline, gallery, configuration, maintenance, related-assets, issues, evidence, audit. Deep links and URL filters; hide irrelevant tabs only with explicit template applicability.

### Configurable templates
Provide versioned templates for pressure equipment, mechanical, electrical, structural, instrumentation and module passports. Template fields specify label, data type, unit, required/applicable status, display order, evidence link requirement and sensitivity. Admin can publish new versions; existing passports retain their version until reviewed migration. Technical attributes are recorded declarations, not design calculations. Module summaries aggregate distinct child records without double counting; never inherit acceptance. Support controlled parent/child and equivalent-asset relationships.

## 15. Material provenance and manufacturing evidence
Build a bidirectional genealogy explorer using React Flow (@xyflow/react) with accessible table fallback. Nodes represent source declarations, heat/lot identities, material items, intermediate records and assets; edges represent documented associations, splits, merges or incorporation. Each edge has evidence, source organisation, effective date and review status. Prevent cycles and unauthorised cross-project links; cross-fleet associations require explicit access. Show unknown origins and disputed edges, not inferred continuity. Raw feedstock origin is optional where required by the customer's approved requirements; heat traceability and certificates are distinct from mine-level origin.

### Records and screens
- Source register: producer, declared origin, source reference, date, declaration type and review status.
- Heat/batch register: supplier-scoped identifier, producer, recorded production date, certificate revisions and linked material items. Search by heat or lot and navigate downstream to associated passports.
- Certificate viewer: original immutable file, revision, issuer, date, source reference, hash, supersession and reviewer. Side-by-side structured metadata and document preview.
- Chemistry and mechanical test record forms: configurable property name (e.g. carbon, manganese, tensile property), reported value or text, unit, sample reference, laboratory, test date, certificate page/field reference, extraction method, review status and applicable specification reference. Preserve original reported text and precision. No built-in nuclear material compositions, acceptance thresholds or engineering interpretation. Seed numerical functionality using explicitly unrelated synthetic QA calibration/demo data; vessel records link fictional certificates with values not supplied. Missing values are not zero.
- Manufacturing event register: event category (forging, heat treatment, machining, fabrication, welding, inspection or other), recorded dates, responsible organisation, source record and review status. Capture references to approved process documentation, qualifications and equipment records, not process recipes or parameters.
- Weld/consumable and examination registers: identifiers, linked material lots, qualification references, reports, dates, personnel/equipment references and recorded dispositions. No weld maps, fabrication instructions or automated acceptance.
- Laboratory and calibration register: organisation, sample identity, instrument reference, calibration certificate and validity dates as declared. Flag missing or inconsistent metadata for review only.
- Material impact review: select disputed certificate/heat, traverse documented downstream associations, list potentially affected authorised assets and create review tasks. Do not infer physical defects or fitness for service.
- Optional later AI/OCR adapter: extract draft fields with page citations and confidence; reviewer verifies against original. No external AI service required; no automatic acceptance or overwrite. Treat uploaded text as untrusted data.

## 16. Transport, custody, storage and preservation
Transport history is retrospective evidence management, not live logistics tracking. Use fictional facility codes and coarse historical references; restrict sensitive locations and shipment records by role. No route optimisation, live tracking, real routes or security arrangements.

| Record | Required functionality |
|---|---|
| Shipment | Unique reference, historical dispatch/receipt dates, mode, responsible organisation, authorised origin/destination facility references, linked assets and evidence |
| Shipment item | Asset, dispatch/receipt condition reports, packaging evidence, exceptions and review status |
| Custody transfer | From/to organisations, effective date, recorded date, acknowledgements and evidence; distinguish pending from verified transfer |
| Storage period | Facility reference, entry/exit, custodian, approved requirement reference, condition records; open period duration calculated using demo clock |
| Preservation plan | Versioned approved external requirement references, assigned owner and scheduled tasks; no default technical preservation instructions |
| Preservation task | Due date, completion date, performer, evidence, review status, missed/overdue flag |
| Condition inspection | Observation date, inspector, condition description, photos, evidence and linked issue |
| Environmental reading | Timestamp, device, metric, unit, reported value, source file, review status |
| Environmental exception | Reported deviation, time range, source, linked issue and authorised disposition |
| Handling event | Historical event reference, date, responsible organisation, condition evidence |

Support multiple storage periods and shipments per asset. Validate chronological consistency; permit uncertain dates with explicit precision and review flags. Do not silently close custody gaps or overwrite historical records. Show missing monitoring intervals as gaps, never interpolate them into satisfactory readings. CSV import previews mapping, units, timestamps and duplicate rows; transactionally commit valid reviewed imports with original file hash. Charts show readings and reported exceptions, not hardcoded safety limits. Reminders are administrative in-app notifications; configurable due dates come from approved customer records. Offline capture is a later phase with encrypted local queue, conflict review and no offline approvals.

## 17. Visual lifetime history and photographs
One canonical event projection derived from domain records, with stable event IDs and links to exact source revisions. Four views share the same filters:
1. Chronological vertical timeline with expandable event cards, icons, actual/recorded dates, evidence thumbnails, organisation, review status and exception links.
2. Time-proportional Gantt with overlapping manufacturing, inspection, transport, storage and operational periods; zoom, date range, accessible table fallback and separate planned/actual lanes. Open intervals end at selected as-of date. Unknown dates are not invented.
3. Genealogy timeline with branching source associations and date labels.
4. Historical custody journey as a schematic organisation/facility sequence, not a geographic route map.

Filters: category, date, organisation, verification, exception, planned/actual. Search and export filtered events. Event details link back to the authoritative domain record. Highlight unaccounted custody intervals and missing evidence as review candidates, not definitive findings. Future milestones visually distinct and excluded from actual-event counts.

Gallery: original private image, thumbnail, caption, takenAt (nullable), uploadedAt, photographer/organisation, asset, event, evidence reference, review status, rights and sensitivity. Strip location metadata from display derivatives; preserve authorised original under policy. Use Sharp for thumbnails, authenticated delivery and safe MIME validation. Comparison view selects two images with dates and captions; no automated damage detection. Provide keyboard-accessible gallery and alt text.

Historical time machine: support effective-time and recorded-time distinction. Store immutable revision snapshots for domain records and links, with supersession and tombstone events. As-of query takes effective cutoff and knowledge cutoff; default both to selected date, optionally show later corrections explicitly. Audit log alone is not sufficient. Export snapshots pin exact record and file revisions, template version and generation timestamp. Never rewrite prior exports.

## 18. V2 schema and service contracts
Extend existing Prisma schema; all entities project scoped (or explicitly authorised shared reference), UUID keys, UTC timestamps, createdBy, version and revision history. Use Decimal for reported numeric values, preserve original text. Foreign keys and composite project constraints prevent cross-tenant references. Common evidence links must resolve to immutable file/submission revisions, not mutable latest pointers.

| Entity | Additional essential fields |
|---|---|
| PassportTemplateVersion / TemplateField / AttributeValue | template version, asset type, key, type, unit, applicability, value, source revision |
| MaterialSource / MaterialHeat / MaterialBatch / MaterialItem | source/producer IDs, external reference, declared date, certificate links |
| GenealogyEdge | fromNode, toNode, relation, effectiveAt, evidenceRevisionId, reviewStatus |
| MaterialCertificate / TestRecord / TestResult | issuer, revision, sample, laboratory, test date, property, reported text/value/unit, source page |
| ManufacturingEvent / QualificationReference / ExaminationRecord | asset/material association, category, dates, organisation, source and review |
| WeldRecord / ConsumableBatch / Laboratory / CalibrationRecord | identifiers, external evidence references, applicable dates |
| MaterialImpactReview | initiating record revision, affected association snapshot, owner, status |
| Facility / Shipment / ShipmentItem / CustodyTransfer | historical references, parties, dates, condition and evidence |
| StoragePeriod / PreservationPlan / PreservationTask | asset, facility, dates, plan revision, due/completion, evidence |
| ConditionInspection / HandlingEvent / MonitoringDevice | asset, event date, source, device/calibration reference |
| EnvironmentalReading / EnvironmentalException | storage period, metric, value/unit, timestamp, source, issue |
| AssetPhoto | file revision, thumbnail, caption, event, takenAt, uploadedAt, review |
| LifecycleEvent / LifecycleMilestone | asset, source type/id/revision, category, effective dates, recordedAt, planned flag |
| RecordRevision / PassportSnapshot / ExportManifest | entity, version, effective/recorded timestamps, payload, pinned references, hash |
| MaintenanceRecord / ConfigurationChange | asset, recorded event, approved external reference, evidence, review |

Use typed genealogy node registry or explicit FK join tables; avoid unchecked polymorphic IDs. Transactionally write domain mutation, revision and audit event; derive event projection idempotently with unique source revision key. Index project+asset+effective date, project+heat reference, genealogy endpoints, task due date and reading timestamp. Use recursive SQL with cycle guard and bounded pagination for genealogy. Store large monitoring imports in batches.

Extend service/API routes under `/api/passports/:id/` for timeline, gallery, provenance, shipments, storage, monitoring, snapshots and exports; global `/api/materials`, `/api/materials/:id/impact`, `/api/preservation/tasks`, `/api/templates`. Validate Zod schemas and authorisation on every read/write/export. Use optimistic concurrency (409), idempotency keys for imports, paginated responses and stable error codes. Supplier access restricted to assigned assets and authorised linked evidence; graph traversal must not leak hidden nodes or counts. No public passport endpoints.

## 19. PDF and digital identity exports
Use @react-pdf/renderer server-side (or documented compatible alternative), qrcode and Sharp. Export one-page identity card, multi-page passport, filtered timeline and full LTQR index/manifest. White/navy print design, asset image, permanent ID, revision, issue date, page numbers, demo watermark, evidence status and unresolved exceptions. Include source references and SHA-256 manifest; no fake signatures. PDF and ZIP generation must enforce file-level permissions and pin revisions. QR contains only opaque authenticated URL. Verify exported hash against manifest; hash proves integrity only. Accessible HTML alternative to PDF.

## 20. Expanded fictional North Gare seed (V2)
Retain the original 15 FOAK components, five parent modules and three NOAK comparison components. Add one FOAK pressure vessel passport and one NOAK counterpart; total 16 FOAK components, four NOAK components, five FOAK parent modules. Add fictional supplier S08 Northshore Heavy Engineering. Use demo clock 2032-06-15 UTC throughout; the dates below supersede earlier conversational mockups. No actual Xe-100 engineering data, dimensions, material recipes, manufacturing parameters or facility locations.

| Field | Demo value |
|---|---|
| Passport | NG-RPV-001 |
| Title | Reactor pressure vessel (illustrative identity only) |
| Parent | NG-M01 (administrative demo grouping, not actual design hierarchy) |
| Serial / tag | DEMO-NSH-0041 / NG-U01-A0016 |
| Supplier | S08 |
| Reference revision / passport revision | DEMO-C / 006 |
| Recorded manufacture date | 2031-10-14 |
| Stage | STORAGE |
| Custodian | North Gare Project (fictional) |
| Source / heat / item | NG-SRC-001 / NG-HT-001 / NG-MAT-001 |
| Certificate | NG-CMTR-001 revision 01, fictional placeholder, no engineering values |
| NOAK equivalent | NG-NOAK-RPV-001, fresh serial, REGISTERED, no inherited evidence |

Seed 12 mandatory applicable RPV administrative evidence requirements: source declaration, heat identity, certificate, manufacturing index, inspection index, release record, dispatch condition, receipt condition, custody acknowledgement, preservation plan, preservation review, environmental review. First ten accepted, last two submitted; two open review tasks, one historical closed exception. Baseline original component evidence remains 70/90; combined FOAK 80/102 accepted, 78.4% rounded to one decimal. Parent modules excluded from denominator. NOAK has no accepted evidence. Add distinct hero illustration and at least four fictional gallery images for RPV, each labelled synthetic.

| Effective date | Event | Source reference |
|---|---|---|
| 2031-02-12 | Material origin registered | NG-SRC-001 |
| 2031-03-20 | Certificate received | NG-CMTR-001 |
| 2031-06-16 | Manufacturing index submitted | NG-MFG-001 |
| 2031-09-08 | Inspection index received | NG-INSP-001 |
| 2031-10-14 | Factory release record linked | NG-REL-001 |
| 2031-10-18 | Supplier storage opened | NG-ST-001 |
| 2031-11-18 | Preservation inspection recorded | NG-PI-001 |
| 2031-12-18 | Environmental exception reported | NG-NCR-014 |
| 2031-12-21 | Authorised disposition record linked | NG-NCR-014-R02 |
| 2032-01-12 | Historical shipment/custody transfer recorded | NG-SHP-001 |
| 2032-01-16 | Receipt condition recorded | NG-RCPT-001 |
| 2032-01-17 | Site storage opened | NG-ST-002 |

Supplier storage closes at dispatch; receipt-to-storage interval remains visible as a custody/condition review candidate if unsupported. Use facility codes DEMO-F01 and DEMO-F02 only. Site storage remains open. Add planned installation, commissioning, operation and retirement milestones without invented dates. Seed monitoring series for a generic fictional warehouse demonstration device (not actual vessel exposure): 43,45,44,46,48,52,68,58,47,45,44 percent relative humidity on consecutive dates 2031-12-12 to 22; reported exception linked on 18th, no acceptance threshold. Include one missing reading in a separate synthetic series. Seed overdue and upcoming administrative preservation tasks using demo clock; do not prescribe real intervals. Add one later-recorded correction to demonstrate bitemporal history. Seed distinct images and applicable template fields for all components. Seed synthetic evidence files and calculate hashes at seed time.

## 21. V2 navigation, analytics and implementation order
Sidebar groups: Project (dashboard, modules, passports); Provenance (genealogy, certificates/tests, manufacturing, inspection); Logistics (transport, custody, storage, preservation, monitoring); Assurance (timeline, gallery, evidence/LTQR, issues, handover); Fleet (learning, comparison); Admin (suppliers, templates, users, audit). Use Lucide Fingerprint, BookOpen, GitBranch, FlaskConical, Factory, ScanSearch, Truck, Warehouse, Handshake, Thermometer, History, Images, Archive, Network, Wrench, ShieldCheck. All screens use real persisted records.

Coverage = accepted current applicable mandatory evidence / applicable mandatory evidence; denominator zero displays N/A. Show separate provenance, custody, storage, monitoring and preservation completeness based on configured requirements; unknown applicability is flagged. Never average these into a safety score. Fleet comparison uses equivalent asset links and comparable template versions, reports differences and missing data. Dashboard adds open storage duration, overdue tasks, custody gaps, disputed material associations and review queue; click through to filtered register.

Revised Codex phases (replace section 11 sequence):
1. Foundation: scaffold, theme, database, auth, migrations, seed, test isolation.
2. Flagship passport: register card/table, unique covers, template fields, hero/gallery, QR, hierarchy and dashboard.
3. Evidence and provenance: review workflow, certificates, structured test records, genealogy, impact review and audit.
4. Logistics: shipment, custody, storage, preservation, condition and monitoring import.
5. Timeline: event projection, Gantt, genealogy/custody views, historical snapshots, photo comparison.
6. Exports and fleet: PDF, LTQR manifests, handover, NOAK comparison and learning.
7. Hardening: tests, accessibility, performance, backup/restore demo and documentation. Optional OCR/offline features only after core acceptance; label unimplemented features explicitly.

## 22. V2 acceptance tests (in addition to V1, replacing old seed totals)
- [ ] 16 FOAK component passports, five FOAK parent modules and four separate NOAK component passports; initial FOAK evidence 80/102.
- [ ] Every asset has unique cover, permanent ID, image or explicit placeholder, applicable fields and working navigation; QR resolves behind authentication.
- [ ] Template version changes do not silently alter existing passports; N/A distinct from missing.
- [ ] Genealogy traverses both directions, rejects cycles and prevents unauthorised cross-project disclosure; disputed record creates review candidates only.
- [ ] Certificate revisions and reported values preserve original source and precision; no automatic conformity decisions.
- [ ] Multiple shipments/storage periods, custody acknowledgements, overdue tasks and condition photos persist and appear in timeline; invalid dates rejected or explicitly flagged.
- [ ] Monitoring CSV handles duplicates, missing data, invalid units and source hashes; charts do not interpolate missing readings.
- [ ] RPV timeline shows 12 actual events initially, planned milestones separate; filters, expandable events and Gantt durations derive from records.
- [ ] Historical snapshot before a later correction differs correctly from current view; prior export remains unchanged.
- [ ] Photo comparison, PDF identity card, summary passport and LTQR manifest work with permission checks and revision pins.
- [ ] Supplier cannot access restricted images, genealogy nodes, exports or monitoring via direct URLs; all mutations audited.
- [ ] No actual reactor engineering parameters, live logistics or plant control; all demo records and exports clearly labelled.
- [ ] Clean install, lint, typecheck, unit/e2e tests and build pass; README records test results and limitations.

## 23. Codex handoff
Use this consolidated V2 specification as source of truth. Read the entire file before implementation. Follow section 21 phases and section 22 acceptance tests; V2 supersedes conflicting V1 counts and screens. Start with a runnable local database-backed application and the flagship asset passport. Do not substitute static mockups for working workflows. Commit small changes, run checks and record assumptions after each phase. Use only synthetic records and generic illustrative images. Keep the system administrative, disconnected from plant controls, and never claim nuclear compliance or safety approval. Production deployment requires customer-specific requirements, independent assurance, security review and validation.
