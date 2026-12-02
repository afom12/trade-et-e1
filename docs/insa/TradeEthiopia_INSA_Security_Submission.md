# INFORMATION NETWORK SECURITY ADMINISTRATION (INSA)

## Cyber Security Audit Division

# WEB APPLICATION SECURITY TESTING — SUBMISSION DOCUMENT

Prepared in accordance with INSA Form OF/AEAD/001, Issue No. 1

**Classification: CONFIDENTIAL**

| Item | Details |
|---|---|
| Organization Name | **CLIENT ACTION REQUIRED — insert registered legal organization name** |
| Department | Information Technology / Product Engineering (confirm) |
| System Name | TradeEthiopia Ecommerce Platform |
| System URL | `https://tradethiopia.com` and `https://www.tradethiopia.com` (confirm production scope) |
| Audit Type | Web Application Security Testing and API Security Audit |
| Submitted By | **CLIENT ACTION REQUIRED — authorized organization name and officer** |
| Submitted To | Information Network Security Administration (INSA), Cyber Security Audit Division, Wollo Sefer, Addis Ababa, Ethiopia |
| INSA Contact | Tilahun Ejigu (Ph.D.), Division Head; tilahune@insa.gov.et; +251 937 456 374 |
| Submission Date | 30 September 2026 (update on actual submission) |
| Document Version | 1.0 — Draft for client validation |
| Classification | CONFIDENTIAL |

## Document Control

| Version | Date | Author | Summary of Changes |
|---|---|---|---|
| 1.0 | 30 September 2026 | TradeEthiopia technical team / Codex-assisted draft | Initial evidence-based submission prepared from repository revision |

## Approval

| Role | Name | Title | Signature | Date |
|---|---|---|---|---|
| Prepared by | CLIENT ACTION REQUIRED | Technical Lead |  |  |
| Reviewed by | CLIENT ACTION REQUIRED | Information Security Officer |  |  |
| Approved by | CLIENT ACTION REQUIRED | Authorized Officer |  |  |

## Abbreviations

| Term | Meaning |
|---|---|
| API | Application Programming Interface |
| DFD | Data Flow Diagram |
| ERD | Entity Relationship Diagram |
| IDOR | Insecure Direct Object Reference |
| ORM | Object-Relational Mapper |
| PII | Personally Identifiable Information |
| RBAC / ABAC | Role-Based / Attribute-Based Access Control |
| STRIDE | Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege |
| TLS | Transport Layer Security |
| WAF | Web Application Firewall |
| RPO / RTO | Recovery Point Objective / Recovery Time Objective |

## Table of Contents

1. Executive Summary
2. Legal and Administrative Documents
3. System Overview
4. Business Architecture and Design
5. Features of the Web Application
6. Define Specific Testing Scope
7. Security Functionality Document
8. Secure Coding Standard Documentation
9. Functional Requirements
10. Non-Functional Requirements
11. Threat Modeling
12. Previous Security Testing Reports
13. API Security Audit Requirements
14. Contact Information and Communication
15. Submission Instructions, Declaration and Conclusion
16. Annexes and Compliance Checklist

## Submission Note

This draft is prepared for submission through the INSA Cyber Audit Request Portal (`https://cyberaudit.insa.gov.et/sign-up`). Before submission, the organization must confirm that OF/AEAD/001 Issue No. 1 remains current, complete every item marked **CLIENT ACTION REQUIRED**, attach the legal documents and test credentials through the approved secure channel, and arrange separate CD/DVD delivery of source code if INSA requires it. The expected INSA acknowledgement period stated in the supplied template is five working days. Credentials and secrets must never be inserted into this document.

# 1. Executive Summary

TradeEthiopia is a multi-market ecommerce and business enablement platform supporting public product discovery, authenticated buyers and sellers, company onboarding and verification, local and international marketplace listings, buyer demands, supplier leads and conversations, subscriptions, card payments, external order placement, administrative review, promotions, notifications, and analytics. The solution uses Next.js App Router and TypeScript for browser and server functionality, Prisma ORM with PostgreSQL for persisted data, Better Auth for identity and sessions, Stripe for card checkout and signed payment callbacks, Appwrite for uploaded media/documents, SMTP for transactional email, Google OAuth when configured, and an AliExpress integration for selected international catalogue and order functions.

Security controls evidenced in the repository include server-side session checks, separate administrative authorization guards, company membership and ownership checks, Zod validation at external boundaries, parameterized Prisma database operations, signed Stripe webhook verification, payment-state validation, database transactions for multi-record payment/order changes, upload authentication and MIME/size allowlists, same-origin redirect validation, hashed rate-limit identifiers, constrained trusted authentication origins, password-reset session revocation, and unit/Playwright security-flow tests. The application should be assessed against OWASP Top 10, OWASP API Security Top 10, applicable NIST guidance, ISO/IEC 27001 control objectives, Ethiopian cybersecurity requirements, and INSA test methodology.

This submission distinguishes verified application controls from deployment or governance claims that cannot be proven from source. WAF, IDS/IPS, infrastructure firewall, load balancing, production TLS/HSTS configuration, backup schedules, recovery objectives, uptime commitments, data-retention rules, privacy-law applicability, and named accountable personnel require confirmation by the hosting and operations owners before this document is signed.

# 2. Legal and Administrative Documents (Mandatory)

| Document | Requirement | Reference No. / Validity | Annex A Ref. |
|---|---|---|---|
| Updated Trade License | Mandatory | CLIENT ACTION REQUIRED — license number, issue date, expiry date | A1 |
| TIN Number or National ID | Mandatory | CLIENT ACTION REQUIRED — TIN/ID number | A2 |
| System / Product Patent Certificate | If available | CLIENT ACTION REQUIRED — certificate number or “Not applicable” | A3 |

Scanned copies must be legible, current, consistent with the submitting legal entity, and attached only through the approved INSA channel.

# 3. System Overview

The platform is a modular web monolith: React user interfaces and Next.js server-rendered pages call Next.js Route Handler APIs in the same deployment. Server code applies authentication, authorization, validation, business rules, and Prisma data access. PostgreSQL is the system of record. External HTTPS services provide payment, object storage, email, OAuth, and marketplace functionality.

| Layer | Technology / Provider | Version / Evidence |
|---|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/Radix UI | Next.js 16.1.6; React 19.2.3; TypeScript 5.x |
| Backend | Next.js Route Handlers and Server Components on Node.js | Next.js 16.1.6; Node runtime; exact production Node version to confirm |
| Database | Neon-compatible PostgreSQL through Prisma and `pg` adapter | Prisma Client 6.19.2; pg 8.19.0; database engine version to confirm |
| Authentication | Better Auth, Prisma adapter, email/password, optional Google OAuth, admin plugin | better-auth 1.4.20 |
| Payment Integration | Stripe Checkout, Payment Intents, signed webhooks | stripe 14.4.0; PCI scope confirmation required |
| File Storage | Appwrite Storage over HTTPS; limited local fallback exists for admin promotion upload | Provider configuration and bucket permissions to confirm |
| Hosting / Cloud | Application host not provable from repository; public domain is configured | CLIENT ACTION REQUIRED — provider, region, account owner, network diagram |

Production and staging must use separate databases, secrets, storage buckets, payment modes, OAuth credentials, and audit accounts. `DATABASE_URL` is intended for pooled runtime access and `DIRECT_URL` for Prisma CLI/migrations.

# 4. Business Architecture and Design (Mandatory)

## 4.1 Data Flow Diagrams (DFD)

### 4.1.1 Context-Level DFD (Level 0)

```text
[Guest/Buyer/Seller/Admin]
          | HTTPS pages, JSON, files, session cookies
          v
   +-----------------------+
   | P0 TradeEthiopia      |
   | Web Application/API   |
   +-----------------------+
     |      |      |      |       |
     v      v      v      v       v
 [PostgreSQL] [Stripe] [Appwrite] [SMTP/Google] [AliExpress]
     data       payment   files     identity/mail catalogue/orders
```

External entities are guests, registered users, buyer users, seller/company members, administrators, Stripe, Appwrite, SMTP provider, Google OAuth, AliExpress, and scheduled-job caller. The system boundary contains the Next.js application and its server-side modules. Every external-service or browser connection crosses a trust boundary.

### 4.1.2 Level 1 DFD

| Process No. | Process Name | Description | Data Stores Used |
|---|---|---|---|
| P1 | Identity and session management | Registration, login, OAuth, password reset, session retrieval/revocation | User, Session, Account, Verification, Role, UserRole |
| P2 | Company onboarding and verification | Company profiles, memberships, documents, checks and decisions | Company, CompanyMember, CompanyDocument, CompanyVerification, VerificationCheck, VerificationDecision |
| P3 | Catalogue and marketplace | B2B/local/Africa products, transfers, promotions, saved products | B2bProduct, LocalProduct, AfricaProduct, ProductMarketplaceTransfer, PromotionalShowcase, SavedProduct |
| P4 | Leads, demands and messaging | Buyer demands, supplier leads, conversations, replies, revisions and notifications | Lead, LeadReply, ConversationParticipantState, ConversationAuditEvent, MessageRevision, BuyerDemand, DemandContactRequest, Notification |
| P5 | Packages and entitlements | Plans, subscriptions, access grants, reminders and audit events | ServicePackage, UserSubscription, NewPkgPlan, NewPkgSubscription, NewPkgEvent, SupplierAccessGrant |
| P6 | Payment and fulfilment | Stripe checkout, signed callback, subscription activation, AliExpress order placement | AeCheckoutSession, AePayment, AeOrder, UserSubscription |
| P7 | Administration and analytics | User/role management, moderation, verification, promotions and reporting | All governed domain stores |
| P8 | File and email services | Validated upload to Appwrite and transactional mail | CompanyDocument plus external storage/mail |

### 4.1.3 Level 2 DFD — Authentication

```text
Browser -> Better Auth route -> validate origin/input -> User/Account lookup
        -> credential/OAuth verification -> Session creation -> secure cookie response
Password reset -> expiring token (1 hour) -> new credential -> revoke existing sessions
Protected request -> session lookup -> route/page guard -> role/company policy -> operation
```

### 4.1.4 Level 2 DFD — Payment and Fulfilment

```text
Authenticated user -> POST checkout -> Zod validation -> entitlement/company-manager check
 -> server price/package lookup -> Stripe Checkout
Stripe -> POST /api/webhook + signature -> verify event and payment status
 -> transaction/idempotency checks -> activate subscription OR record payment/order
 -> AliExpress fulfilment where applicable -> persist final state
```

### 4.1.5 DFD Risk Analysis

| Risk | Description | Mitigation / Required Action |
|---|---|---|
| Data leakage | PII, company documents, messages, payment references or tokens exposed | Server-side access checks, response minimization, secret environment variables, storage access review; CLIENT ACTION: validate bucket privacy and retention |
| Insecure transmission | Interception between browser, application and providers | HTTPS provider endpoints are used; CLIENT ACTION: prove TLS 1.2+ enforcement, HSTS and certificate lifecycle at production edge |
| Unauthorized access / IDOR | User changes identifiers or accesses another company/conversation | Auth/admin guards, company membership policies, lead/demand access helpers, server-side ownership filters, negative authorization tests |
| Token misuse | Session, OAuth or provider token theft/replay | Better Auth sessions, trusted origins, password-reset revocation, server-only provider secrets; CLIENT ACTION: confirm cookie flags and session lifetime in deployed configuration |
| Payment fraud | Forged callbacks, amount manipulation, replay | Stripe signature verification, server-side catalogue price, payment status retrieval, metadata checks, idempotency lookup, transactional writes |

## 4.2 System Architecture Diagram

### 4.2.1 Deployment Architecture

```text
Internet Users
     |
 [DNS / TLS Edge]  <-- hosting owner must confirm WAF, DDoS, HSTS, firewall
     |
 [Next.js Application: UI + Route APIs + Server Logic]
     | pooled TLS DB connection         | HTTPS integrations
 [PostgreSQL / Neon]          [Stripe | Appwrite | Google | SMTP | AliExpress]
```

The exact cloud provider, region, tenancy, WAF, firewall, load balancer, monitoring, backups, and failover design are not present in the repository and must be attached as an operations-owned architecture before submission.

### 4.2.2 Component Architecture

The browser renders public, authentication, dashboard and administration pages. Route Handlers under `app/api` form the HTTP boundary. Shared server modules under `lib` implement auth guards, company access, entitlements, validation, rate limiting, provider clients, notifications, audit logic, and Prisma access. The Prisma schema defines the persisted domain. Scheduled subscription-reminder processing is protected by a configured cron secret and must be invoked by the approved scheduler only.

### 4.2.3 Security Layers

| Control | Present | Implementation Details |
|---|---|---|
| DMZ / VPN | Not evidenced | CLIENT ACTION REQUIRED — provide network topology or compensating cloud isolation |
| SSL/TLS | Partially evidenced | HTTPS origins/providers in code; edge policy and TLS scan required |
| WAF | Not evidenced | CLIENT ACTION REQUIRED — enable/document managed rules or record compensating controls |
| IDS / IPS | Not evidenced | CLIENT ACTION REQUIRED — document provider detection/response controls |
| Firewall | Not evidenced | CLIENT ACTION REQUIRED — document ingress/egress and database network restrictions |
| Load Balancer | Not evidenced | CLIENT ACTION REQUIRED — document hosting edge/load distribution |
| Rate Limiting | Application control present on selected sensitive APIs | PostgreSQL-backed fixed-window buckets, SHA-256 identity keys; coverage must be extended/verified for all abuse-sensitive endpoints |

## 4.3 Entity Relationship Diagram (ERD)

High-level relationship groups are shown below; the complete model field inventory is in Annex B and must be rendered into a high-resolution ERD before portal submission.

```text
User 1--N Session/Account/UserRole/CompanyMember/Lead/Notification
Role 1--N UserRole N--1 User
Company 1--N CompanyMember/CompanyDocument/Verification/Product/Subscription
Lead 1--N LeadReply/ParticipantState/AuditEvent; LeadReply 1--N MessageRevision
ServicePackage 1--N UserSubscription; NewPkgPlan 1--N NewPkgSubscription/Event
User 1--N AeCheckoutSession/AePayment/AeOrder
BuyerDemand 1--N DemandContactRequest
```

### 4.3.1 Relationship Summary

| Entity A | Relationship | Entity B |
|---|---|---|
| User | 1:N | Session, Account, UserRole, CompanyMember, SavedProduct, Notification |
| Role | 1:N through UserRole | User |
| Company | 1:N | CompanyMember, CompanyDocument, CompanyVerification, products, subscriptions |
| Lead | 1:N | LeadReply, ConversationParticipantState, ConversationAuditEvent |
| LeadReply | 1:N | MessageRevision |
| ServicePackage | 1:N | UserSubscription |
| BuyerDemand | 1:N | DemandContactRequest |
| NewPkgPlan | 1:N | NewPkgSubscription and NewPkgEvent |

### 4.3.2 Sensitive Fields Requiring Encryption and Access Control

| Category | Representative Fields | Protection Applied / Required |
|---|---|---|
| Authentication data | session token, account access/refresh tokens, reset verifications, credential hashes | Better Auth persistence and server-only access; TLS required; database encryption-at-rest and key management to be confirmed |
| PII | name, email, phone, address, company documents, message content | Auth/ownership checks, selective responses; retention, field encryption and storage permissions to be confirmed |
| Financial data | Stripe IDs, prices, currency, checkout/order status | Stripe-hosted card capture; signed webhook; server-side state; no raw card data should enter TradeEthiopia |
| Access-control data | role, user-role links, membership roles/status, supplier grants | Server-side authorization; admin and company-manager guards; audit events for sensitive workflows |
| Provider secrets | DB URLs, auth secret, OAuth secret, Stripe/Appwrite/AliExpress/SMTP secrets | Environment variables only; excluded from source control; rotate and store in managed secret vault |

# 5. Features of the Web Application (Mandatory)

| INSA Item | Description |
|---|---|
| Development frameworks | Next.js App Router/React/TypeScript; Prisma ORM/PostgreSQL; Tailwind/shadcn UI |
| Libraries / plugins | Versions are locked in `package-lock.json`; primary versions listed in Section 3 and Annex G |
| Custom modules / APIs | Identity, company onboarding/verification, role administration, catalogue, marketplace transfers, demands, leads/conversations, packages/entitlements, checkout/webhook, storage, notifications, consultancy/newsletter, analytics |
| Third-party integrations | Stripe, Appwrite, Google OAuth, SMTP email, AliExpress, Neon-compatible PostgreSQL |
| Actor / user types | Guest; authenticated buyer/user; seller/company member; company manager/owner; administrator; external provider callback; scheduler |
| Dependencies / hosting requirements | Supported Node.js release compatible with Next.js 16; PostgreSQL; outbound HTTPS/SMTP; protected environment variables; persistent production logs |
| Security standards / policies | Code controls align in part with OWASP Top 10/API Top 10 and least privilege; formal ISO/NIST certification is not claimed |
| Existing security infrastructure | Application guards, validation, signed callbacks, transactional updates and selected rate limiting; infrastructure controls require confirmation |

# 6. Define Specific Testing Scope (Mandatory)

## 6.1 Scope Objective

Assess the public web application and first-party APIs for authentication, authorization/IDOR, session handling, injection, XSS, CSRF/origin controls, business-logic abuse, file upload, payment integrity, webhook replay, rate-limit bypass, data exposure, error leakage, administrative privilege escalation, company-tenant isolation, dependency risk, and configuration weakness.

## 6.2 Structured Scope Table

| Asset Name | URL / IP Address | Test Account Credentials |
|---|---|---|
| Public Web Portal | `https://tradethiopia.com` | None for guest coverage; confirm URL |
| Admin / Internal Portal | `https://tradethiopia.com/admin` and `/dashboard` | Secure portal delivery; CLIENT ACTION REQUIRED |
| Backend REST API | `https://tradethiopia.com/api/*` | Role-specific audit accounts |
| Authentication API | `https://tradethiopia.com/api/auth/*` | Buyer, seller and admin accounts |
| Payment Initiation API | `/api/packages/stripe`, `/api/ae/stripe` | Stripe test mode only |
| Payment Callback Endpoint | `/api/webhook` | Stripe-signed test events; never share signing secret |
| File Upload | `/api/upload` | Authenticated audit user |

## 6.3 Role-Based Test Accounts

| Role | Username | Intended Test Coverage |
|---|---|---|
| Buyer / User | CLIENT ACTION REQUIRED | Login, profile, demands, supplier discovery, saved items, negative seller/admin tests |
| Seller / Company Member | CLIENT ACTION REQUIRED | Company isolation, listings, leads, documents, subscriptions |
| Company Manager / Owner | CLIENT ACTION REQUIRED | Membership-restricted and purchase workflows |
| Administrator | CLIENT ACTION REQUIRED | Admin RBAC, moderation, verification, impersonation/session controls |

Accounts must be synthetic, isolated, uniquely passworded, free of real user data, active for the audit period, and transmitted only through the INSA portal.

## 6.4 Third-Party Integrations and Trust Boundaries

Stripe must be tested in sandbox/test mode; Appwrite with a dedicated test bucket or test files; email to controlled addresses; Google OAuth with approved redirect origins; and AliExpress with a non-production/sandbox capability where available. Trust boundaries are browser→application, application→database, application→each external provider, provider→webhook, and scheduler→cron endpoint.

## 6.5 Exclusions

Hosting-provider infrastructure exploitation, database-provider exploitation, volumetric DDoS/stress testing, social engineering, phishing, physical security, destructive deletion, real-card transactions, and attacks against third-party systems are excluded unless separately authorized in writing.

## 6.6 Environment and Safety Controls

| Item | Confirmation |
|---|---|
| Testing environment | CLIENT ACTION REQUIRED — staging preferred; production only under approved window |
| Operations team notified | CLIENT ACTION REQUIRED |
| Payment sandbox enabled | Mandatory; CLIENT ACTION REQUIRED |
| Audit logs retained | CLIENT ACTION REQUIRED — confirm destination and retention |
| Safe-testing rules | No destructive deletes, mass mail, fulfilment, uncontrolled uploads or load tests |

Security testing shall not commence until this scope is reviewed and formally approved by INSA and the organization.

# 7. Security Functionality Document (Mandatory)

## 7.1 Roles and Access Control

| Role | Permitted Endpoint Groups | Restrictions |
|---|---|---|
| Guest | Public catalogues, promotions, supplier discovery, registration/login, consultancy/newsletter where exposed | No private company, message, demand, purchase or admin data |
| Authenticated user/buyer | Own profile, demands, conversations, saved products, buyer access and approved purchase flows | Ownership/participant filters; no admin access |
| Seller/company member | Company data and listings governed by active membership and track/entitlements | Must not cross company boundary; manager-only changes restricted |
| Company manager/owner | Company management and eligible package purchases | Server resolves membership; client-supplied company ID is not authority |
| Administrator | `/api/admin/*`, moderation, verification, role/user/package management | Better Auth admin role/configured admin ID and server-side admin guard |

## 7.2 Input Validation and Sanitization

Zod schemas validate many external JSON/query/form boundaries. Prisma prevents raw string concatenation for ordinary queries. Upload accepts authenticated requests only, 1 byte–10 MB files, and explicit JPEG/PNG/WebP or PDF MIME types by purpose. Output rendering relies on React escaping. Validation coverage is route-specific and must be verified during audit; MIME declarations alone do not prove file content, so magic-byte/malware scanning is a recommended hardening action.

## 7.3 Session Management

Better Auth manages sessions and cookies through `/api/auth/[...all]`. Trusted origins include local development and the two production domain variants. Password reset tokens expire after one hour and a successful reset revokes existing sessions. Exact production cookie `Secure`, `HttpOnly`, `SameSite`, idle/absolute expiry, session renewal, and server-side revocation settings must be captured from the deployed response/configuration before submission.

## 7.4 Error Handling and Logging

Routes return JSON or plain responses with appropriate 400/401/403/404/409/410/429/500/502 statuses. Provider failures and security-relevant failures are logged server-side; selected conversation/package workflows have persisted audit events. Production logs must redact secrets, tokens, webhook bodies, credentials and unnecessary PII. Central aggregation, alerting, retention, clock synchronization, access, and incident escalation require operational confirmation.

## 7.5 Secure Communications

Configured production origins and providers use HTTPS. The application should enforce TLS 1.2 or later, HSTS, secure cookies, correct proxy forwarding, certificate auto-renewal and restrictive CORS/origin handling at the production edge. These controls require an external TLS/header test because the edge configuration is not in this repository.

## 7.6 Control Descriptions

| Control | Purpose | Implementation | Location in Code |
|---|---|---|---|
| Authentication guard | Reject anonymous access | Session lookup and 401/redirect | `lib/require-auth.ts` |
| Admin authorization | Prevent privilege escalation | Role/admin-ID check and 403 | `lib/require-admin.ts` |
| Company authorization | Enforce tenant membership/manager rights | Server-side membership policies | `lib/company-membership.ts`, `lib/company-access.ts` |
| Input validation | Reject malformed/unexpected input | Zod schemas and `safeParse` | `lib/validation/*`, route handlers |
| Rate limiting | Reduce automated abuse | Hashed identity, DB fixed-window bucket | `lib/api-rate-limit.ts` |
| Payment integrity | Prevent forged or tampered payment state | Server price lookup, signed webhook, status retrieval, transactions | `app/api/packages/stripe/route.ts`, `app/api/webhook/route.ts` |
| Upload control | Restrict size/type and require user | Auth, purpose/MIME allowlist, 10 MB maximum | `app/api/upload/route.ts` |
| Redirect control | Prevent open redirect | Relative-path allowlist | `app/api/packages/stripe/route.ts` |

# 8. Secure Coding Standard Documentation

| Topic | Practice Implemented |
|---|---|
| Guidelines adopted | Least privilege, defense in depth, server-authoritative access and OWASP-aligned controls; formal policy approval required |
| Authentication controls | Better Auth; password reset expiry; session revocation; optional Google OAuth; trusted origins |
| Authorization controls | Server-side auth/admin/company/participant/entitlement guards and negative tests |
| Injection prevention | Prisma parameterized ORM and Zod input validation; raw-query review remains required |
| XSS prevention | React escaping by default; audit any HTML injection/third-party content; add/verify CSP |
| CSRF prevention | Better Auth trusted origins and SameSite-cookie behavior; verify all state-changing custom routes and deployed cookies |
| Input handling | Schemas, length/type/enumeration checks, server-side domain rules |
| File controls | Authentication, 10 MB bound, MIME allowlist; add magic-byte validation, malware scan, safe download headers |
| Session management | Server session retrieval; reset revocation; deployed expiry/cookie evidence required |
| Patching | Lockfile committed; run dependency audit and scheduled updates before submission |
| Secrets | Environment variables and sample key names only; use managed vault and rotation process |
| Logging | Server error/security events and domain audits; central monitoring/retention to confirm |
| Code review | Pull-request and branch-protection evidence to attach; not provable from working tree |
| Secure deployment | Typecheck/lint/unit/E2E gates; separate environments and secret sets required |

# 9. Functional Requirements

| Item | Description |
|---|---|
| Core workflows | Registration/login/reset/OAuth; role selection; company onboarding/verification; product/listing management; supplier discovery; demands/leads/conversations; packages/subscriptions; Stripe payment; AliExpress order; administration |
| Input/output rules | Zod and server-side business validation; responses exclude provider secrets and raw credential material; object ownership filters are mandatory |
| API endpoints | Complete route inventory in Section 13.4.4; detailed feature contracts under `docs/api` |
| RBAC | Guest/user/buyer/seller/company-manager/admin plus record ownership and subscription entitlements |
| Logging/auditing | Server logs for failures; package and conversation audit events; webhook/payment states persisted |
| Error handling | Client-safe 4xx/5xx responses; generic provider/internal errors; production stack traces must remain suppressed |

# 10. Non-Functional Requirements

| Attribute | Current Requirement / Evidence |
|---|---|
| Performance | Image optimization/caching and marketplace performance tests exist. CLIENT ACTION: approve p95 response and concurrency targets based on capacity test |
| Availability | CLIENT ACTION: state uptime SLO, health monitoring, failover and maintenance policy; do not claim an unevidenced percentage |
| Scalability | Stateless application pattern and pooled PostgreSQL support horizontal application scaling; validate external provider quotas and DB pool limits |
| Reliability | Transactions protect critical multi-write payment/order operations. CLIENT ACTION: define backup frequency, restore testing, RPO and RTO |
| Maintainability | TypeScript modules, Prisma schema/migrations, feature/API/architecture docs, unit and Playwright suites |
| Security | Authentication, layered authorization, validation, signed webhook, upload constraints and selected rate limiting; infrastructure/monitoring evidence pending |

# 11. Threat Modeling

## 11.1 Methodology

STRIDE is applied per trust boundary. Risk is rated qualitatively from impact and likelihood: Critical (systemic compromise/financial or sensitive-data loss), High, Medium, or Low. INSA should validate ratings through testing.

## 11.2 Attack Surface and Risk Assessment

| Threat | STRIDE | Impact | Likelihood | Risk | Control / Priority |
|---|---|---|---|---|---|
| Credential stuffing/session theft | Spoofing | High | Medium | High | Rate-limit auth, secure cookies, monitoring, optional MFA; high priority |
| IDOR across users/companies/conversations | Elevation/Disclosure | High | Medium | High | Ownership/membership filters and negative tests; high priority |
| Forged/replayed payment callback | Spoofing/Tampering | Critical | Low–Medium | High | Stripe signature, status verification, idempotency and transactions |
| SQL injection | Tampering/Disclosure | Critical | Low | Medium | Prisma parameterization, validation, raw-query review |
| Stored/reflected XSS | Tampering/Elevation | High | Medium | High | React escaping, sanitization review, CSP; audit rich/user content |
| CSRF on custom state changes | Tampering | High | Medium | High | Origin/SameSite verification and CSRF testing |
| Malicious file upload | Tampering/DoS | High | Medium | High | Auth/size/MIME controls; add signature scan and malware scanning |
| API abuse/resource exhaustion | DoS | Medium–High | Medium | High | Expand rate limits, quotas, pagination, WAF/provider controls |
| Secret/token leakage in logs | Disclosure | High | Medium | High | Redaction, restricted logs, scanning and rotation |
| Admin privilege escalation | Elevation | Critical | Low–Medium | High | Central admin guard, role change audit, least privilege, MFA recommended |
| Third-party outage/compromise | All | High | Medium | High | Timeouts, failure handling, vendor review, key rotation, incident plan |
| Inaccurate verification/supplier fraud | Spoofing/Repudiation | High | Medium | High | Verification workflow, evidence, reviewer authorization and audit history |

## 11.3 Threat Model Diagram

```text
[Untrusted Browser] --TLS/cookie/input--> [Next.js Trust Zone]
  Spoofing, XSS, CSRF, IDOR, DoS              | authz/validation/logging
                                              v
                                     [PostgreSQL Data Zone]
                                              |
                  signed/credentialed HTTPS trust boundaries
                    /          |          |          +
               [Stripe]   [Appwrite]  [Google/SMTP] [AliExpress]
```

## 11.4 Security Assumptions and Dependencies

The hosting edge enforces HTTPS; environment secrets are not exposed to clients; provider accounts use least privilege; database and storage encryption at rest are enabled; production and test resources are separated; server clocks are synchronized; operators protect deployment access; dependencies are patched; and audit logs are available. Each assumption must be evidenced or converted into a remediation item.

# 12. Previous Security Testing Reports

No previous independent security audit report was found in the repository. CLIENT ACTION REQUIRED: confirm whether any first-phase audit, penetration test, dependency scan, vulnerability report, remediation commit, or retest evidence exists and attach it. Automated unit and Playwright tests are functional/security-control evidence but are not a substitute for an independent security audit.

# 13. API Security Audit Requirements (Mandatory)

## 13.1 Purpose and Scope

The audit covers public, authenticated, company-scoped, provider callback, scheduler and administrator Route Handler APIs. Testing should align with OWASP API Security Top 10 and include object/function authorization, authentication, property-level authorization, resource consumption, business-flow abuse, SSRF, misconfiguration, inventory management and unsafe third-party API consumption.

## 13.2 Responsibilities

| Party | Responsibility |
|---|---|
| Requesting organization | Provide accurate documents, approved scope, synthetic accounts, architecture/hosting evidence and incident contact |
| INSA audit team | Test only the approved assets and rules of engagement; protect confidential data and report findings securely |
| Third-party providers | Operate their services; testing their infrastructure requires separate written authorization |

## 13.3 API Types and Authentication

| Item | Details |
|---|---|
| API type | REST-style Next.js Route Handlers plus Better Auth catch-all handler |
| Protocol / format | HTTPS; primarily JSON; multipart/form-data for uploads; text/raw body for Stripe webhook |
| Authentication | Better Auth session cookie for users/admins; Stripe signature for webhook; configured secret for cron; OAuth/provider credentials server-to-server |
| Token contents/lifetime | Better Auth-managed; deployed evidence required. Password reset token lifetime is one hour |
| Renewal/revocation | Better Auth-managed; password reset revokes sessions; admin/session revocation tests required |
| Not implemented/verified | Application-issued JWT/mTLS not evidenced; MFA and API keys for public clients not evidenced |

## 13.4 Request/Response Test Matrix

| Operation | Success | Authentication Failure | Unauthorized | Invalid Input |
|---|---|---|---|---|
| Register/login | Valid 2xx/session | Invalid credentials 4xx | N/A | malformed email/password 4xx |
| Company/listing create | Authorized 2xx/201 | 401 | wrong company/role 403/404 | Zod 400 |
| Demand/lead/reply | Owner/participant success | 401 | non-participant 403/404 | invalid state/body 400/409 |
| Package checkout | Stripe URL | 401 | non-manager 403 | bad package/return path 400/404 |
| Webhook | Signed event 200 | bad/missing signature 400 | N/A | missing metadata/state 400 |
| File upload | accepted type ≤10 MB | 401 | role rules as applicable | disallowed/oversize 400 |
| Admin operation | admin success | 401 | user 403 | invalid schema 400 |

Actual sanitized request/response captures must be produced from the approved staging system and attached as Annex C; do not fabricate them from source.

## 13.5 Third-Party Integrations

| Service | Purpose | Data Exchange | Principal Risk | Mitigation / Evidence Needed |
|---|---|---|---|---|
| Stripe | Hosted card checkout/payment confirmation | email, amount, currency, metadata, payment IDs | forged callback, replay, PCI scope | signed webhook, status check, idempotency; confirm test mode and PCI responsibility |
| Appwrite | File/media storage | file content, project/bucket identifiers | public leakage, malicious content | server key, allowlists; confirm bucket ACL, scanning, retention |
| Google | OAuth identity | OAuth authorization data/profile | redirect/account takeover | configured client secret and trusted origins; verify exact redirects |
| SMTP provider | Transactional mail | recipient and message | credential leak, mail abuse | server-only secrets, TLS, quotas and SPF/DKIM/DMARC confirmation |
| AliExpress | Catalogue/order integration | product/order/shipping/token data | token leakage, unsafe upstream data | server-side token handling, validation, timeouts; provider scope confirmation |
| PostgreSQL/Neon | System of record | application data | compromise/unavailability | TLS, least privilege, pooled/direct separation; backups/network controls to confirm |

## 13.6 Compliance and Regulatory Requirements

| Requirement | Applicability | How Met / Action Required |
|---|---|---|
| PCI DSS | Applicable to integration scope; exact SAQ scope to confirm | Stripe-hosted checkout avoids raw card handling; complete PCI responsibility/scoping exercise |
| Data protection/privacy | Applicable to PII processing | Access controls and privacy UI exist; approve lawful basis, retention, data-subject and breach procedures |
| Ethiopian cybersecurity/INSA | Applicable | This submission, approved scope, legal attachments, audit and remediation cooperation |
| Industry obligations | CLIENT ACTION REQUIRED | Legal owner must identify ecommerce, consumer, tax, records and cross-border obligations |

## 13.7 Complete Endpoint Inventory

Category is conservative and must be confirmed per method during testing. “Mixed” means a route contains public and protected behaviors or requires code-level method review.

| Endpoint | Methods | Category |
|---|---|---|
| `/api/admin/africa-products` | GET, POST, PATCH, DELETE | Internal (admin-only) |
| `/api/admin/companies/[companyId]/owner` | POST | Internal (admin-only) |
| `/api/admin/companies/[companyId]` | PUT, DELETE (refused: companies are locked, not deleted) | Internal (admin-only) |
| `/api/admin/companies/bulk` | POST | Internal (admin-only) |
| `/api/admin/companies/[companyId]/verification-status` | PATCH | Internal (admin-only) |
| `/api/admin/companies` | GET, POST | Internal (admin-only) |
| `/api/admin/company-documents/[documentId]/verification-check` | POST | Internal (admin-only) |
| `/api/admin/conversations/[leadId]/history` | POST | Internal (admin-only) |
| `/api/admin/dashboard-stats` | GET | Internal (admin-only) |
| `/api/admin/demands` | GET, PATCH, POST, DELETE | Internal (admin-only) |
| `/api/admin/exchange-rate` | GET, POST | Internal (admin-only) |
| `/api/admin/leads` | GET, PATCH, DELETE, POST | Internal (admin-only) |
| `/api/admin/local-products` | GET, POST, PATCH, DELETE | Internal (admin-only) |
| `/api/admin/new-pkgcontroller/analytics` | Delegated handler | Internal (admin-only) |
| `/api/admin/new-pkgcontroller/events` | Delegated handler | Internal (admin-only) |
| `/api/admin/new-pkgcontroller/marketplaces` | Delegated handler | Internal (admin-only) |
| `/api/admin/new-pkgcontroller/packages` | Delegated handler | Internal (admin-only) |
| `/api/admin/new-pkgcontroller/seed` | Delegated handler | Internal (admin-only) |
| `/api/admin/new-pkgcontroller/subscriptions` | Delegated handler | Internal (admin-only) |
| `/api/admin/pending-counts` | GET | Internal (admin-only) |
| `/api/admin/product-transfers` | GET, POST | Internal (admin-only) |
| `/api/admin/products` | GET, POST, PATCH, DELETE | Internal (admin-only) |
| `/api/admin/promotions/[id]` | PATCH, DELETE | Internal (admin-only) |
| `/api/admin/promotions` | GET, POST | Internal (admin-only) |
| `/api/admin/promotions/upload` | POST | Internal (admin-only) |
| `/api/admin/roles/[roleId]/users/[userId]` | DELETE | Internal (admin-only) |
| `/api/admin/roles` | POST | Internal (admin-only) |
| `/api/admin/search` | GET | Internal (admin-only) |
| `/api/admin/service-packages` | GET, POST, PATCH, DELETE | Internal (admin-only) |
| `/api/admin/session` | GET | Internal (admin-only) |
| `/api/admin/subscriptions` | GET, PATCH | Internal (admin-only) |
| `/api/admin/supplier-grants` | GET, POST, DELETE | Internal (admin-only) |
| `/api/admin/users/[userId]/assign-role` | POST | Internal (admin-only) |
| `/api/admin/users/[userId]/reset-password` | POST | Internal (admin-only) |
| `/api/admin/users/[userId]` | PATCH, DELETE | Internal (admin-only) |
| `/api/admin/users/[userId]/send-email` | POST | Internal (admin-only) |
| `/api/admin/users/bulk-action` | POST | Internal (admin-only) |
| `/api/admin/users` | POST | Internal (admin-only) |
| `/api/ae/authorize` | Delegated handler | Private (authenticated) |
| `/api/ae/callback` | Delegated handler | Private (authenticated) |
| `/api/ae/categories` | GET | Mixed; method-level authorization |
| `/api/ae/get-access-token` | Delegated handler | Private (authenticated) |
| `/api/ae/get-freight-info` | Delegated handler | Private (authenticated) |
| `/api/ae/order-detail` | Delegated handler | Private (authenticated) |
| `/api/ae/place-order` | Delegated handler | Private (authenticated) |
| `/api/ae/product/[id]` | Delegated handler | Private (authenticated) |
| `/api/ae/products` | Delegated handler | Mixed; method-level authorization |
| `/api/ae/refresh-access-token` | Delegated handler | Private (authenticated) |
| `/api/ae/search` | Delegated handler | Mixed; method-level authorization |
| `/api/ae/stripe` | POST | Private (authenticated) |
| `/api/ae/token-status` | Delegated handler | Private (authenticated) |
| `/api/auth/[...all]` | Delegated handler | Private (authenticated) |
| `/api/buyer/access` | GET | Private (authenticated) |
| `/api/buyer/packages/request` | POST | Mixed; method-level authorization |
| `/api/buyer/suppliers` | GET | Mixed; method-level authorization |
| `/api/buyer/suppliers/unlock` | POST | Mixed; method-level authorization |
| `/api/company/[id]/reviews` | GET, POST | Private (authenticated) |
| `/api/company/[id]` | GET | Private (authenticated) |
| `/api/company/b2b-products` | GET, POST, PATCH, DELETE | Private (authenticated) |
| `/api/company/documents` | GET, POST, PATCH, DELETE | Private (authenticated) |
| `/api/company/leads` | GET, PATCH, DELETE | Private (authenticated) |
| `/api/company/local-products` | GET, POST, PATCH, DELETE | Private (authenticated) |
| `/api/company/packages/request` | POST | Mixed; method-level authorization |
| `/api/company/packages` | GET | Mixed; method-level authorization |
| `/api/company/profile` | GET, PATCH | Private (authenticated) |
| `/api/consultancy` | POST | Public / signed callback |
| `/api/cron/subscription-reminders` | GET | Private (authenticated) |
| `/api/demands/[id]/contact-requests` | POST, PATCH | Private (authenticated) |
| `/api/demands/[id]` | GET, PATCH | Private (authenticated) |
| `/api/demands/mine` | GET | Private (authenticated) |
| `/api/demands/responses` | GET | Private (authenticated) |
| `/api/demands` | GET, POST | Private (authenticated) |
| `/api/leads/[leadId]/replies/[replyId]` | PATCH | Private (authenticated) |
| `/api/leads/[leadId]/replies` | GET, POST | Private (authenticated) |
| `/api/leads/mine` | GET | Private (authenticated) |
| `/api/leads` | POST | Private (authenticated) |
| `/api/marketplace/africa/sync` | GET | Private (authenticated) |
| `/api/marketplace/local/[id]/view` | POST | Private (authenticated) |
| `/api/marketplace/local/my-ads` | GET, PATCH, DELETE | Private (authenticated) |
| `/api/marketplace/local/post` | POST | Private (authenticated) |
| `/api/marketplace/local/sync` | GET | Private (authenticated) |
| `/api/new-pkgcontroller/access` | Delegated handler | Private (authenticated) |
| `/api/new-pkgcontroller/marketplaces` | Delegated handler | Private (authenticated) |
| `/api/new-pkgcontroller/requests` | Delegated handler | Private (authenticated) |
| `/api/new-pkgcontroller` | Delegated handler | Private (authenticated) |
| `/api/new-pkgcontroller/subscriptions` | Delegated handler | Private (authenticated) |
| `/api/newsletter/subscribe` | POST | Public / signed callback |
| `/api/notifications/[id]/read` | PATCH | Private (authenticated) |
| `/api/notifications/read-all` | PATCH | Private (authenticated) |
| `/api/notifications` | GET | Private (authenticated) |
| `/api/onboarding/company` | POST | Private (authenticated) |
| `/api/packages/checkout-context` | GET | Mixed; method-level authorization |
| `/api/packages/me` | GET | Mixed; method-level authorization |
| `/api/packages` | GET, POST | Mixed; method-level authorization |
| `/api/packages/stripe` | POST | Mixed; method-level authorization |
| `/api/promotions` | GET | Mixed; method-level authorization |
| `/api/saved-products` | GET, POST, DELETE | Private (authenticated) |
| `/api/suppliers/featured` | GET | Mixed; method-level authorization |
| `/api/suppliers` | GET | Mixed; method-level authorization |
| `/api/upload` | POST | Private (authenticated) |
| `/api/user/conversations/[leadId]` | PATCH | Private (authenticated) |
| `/api/user/conversations` | GET | Private (authenticated) |
| `/api/user/select-role` | POST | Private (authenticated) |
| `/api/user/seller-status` | GET | Private (authenticated) |
| `/api/webhook` | POST | Public / signed callback |

# 14. Contact Information and Communication

| Name | Role | Email Address | Phone Number |
|---|---|---|---|
| CLIENT ACTION REQUIRED | IT Security Officer / Technical Lead | CLIENT ACTION REQUIRED | CLIENT ACTION REQUIRED |
| CLIENT ACTION REQUIRED | Developer Lead | CLIENT ACTION REQUIRED | CLIENT ACTION REQUIRED |
| CLIENT ACTION REQUIRED | Authorized Officer / Operations Manager | CLIENT ACTION REQUIRED | CLIENT ACTION REQUIRED |

These contacts are authorized for technical clarification, audit coordination, vulnerability response and additional-document submission. A confidential vulnerability notification and escalation channel must be agreed before testing.

# 15. Submission Instructions, Declaration and Conclusion

Submit approved materials through the INSA Cyber Audit Request Portal. Deliver source code or other sensitive files separately by the method required by INSA. Do not email credentials, database exports, private keys or production secrets. Address: Information Network Security Administration, Cyber Security Audit Division, Wollo Sefer, Addis Ababa, Ethiopia. Template contact: Tilahun Ejigu (Ph.D.), `tilahune@insa.gov.et`, +251 937 456 374.

## 15.1 Declaration

We declare that, after completion of all client-action fields and formal review, the information in this submission is accurate and complete to the best of our knowledge, and the supplied audit accounts contain no real user data.

| Authorized Signatory | Details |
|---|---|
| Name | CLIENT ACTION REQUIRED |
| Title | CLIENT ACTION REQUIRED |
| Signature |  |
| Date |  |
| Company stamp |  |

## 15.2 Conclusion

TradeEthiopia is prepared to cooperate with INSA within an approved, non-destructive testing scope. The organization commits to clarify architecture and operational evidence, protect audit information, triage findings by risk, remediate confirmed vulnerabilities, and provide retest evidence.

# Annex A — Legal Documents

Attach A1 trade license, A2 TIN/National ID, and A3 patent certificate or written “Not applicable.” No legal document was available in the repository.

# Annex B — Prisma Entity and Field Inventory

This inventory is generated from `prisma/schema.prisma`. Types ending in `?` are optional and `[]` are relations/collections. The signed submission should include a rendered ERD with keys and cardinalities.

| Entity | Fields and Prisma Types |
|---|---|
| User | `newPkgSubscriptions:NewPkgSubscription[], id:String, name:String, email:String, emailVerified:Boolean, role:String, banned:Boolean, banReason:String?, banExpires:DateTime?, image:String?, createdAt:DateTime, updatedAt:DateTime, sessions:Session[], accounts:Account[], roles:UserRole[], companyMemberships:CompanyMember[], companyInvitationsSent:CompanyMember[], documentsUploaded:CompanyDocument[], verificationsReviewed:CompanyVerification[], verificationDecisions:VerificationDecision[], aePayments:AePayment[], aeTokens:AeAccessToken[], aeOrders:AeOrder[], aeCheckoutSessions:AeCheckoutSession[], leads:Lead[], leadReplies:LeadReply[], conversationStates:ConversationParticipantState[], conversationAuditEvents:ConversationAuditEvent[], messageRevisions:MessageRevision[], subscriptions:UserSubscription[], b2bProducts:B2bProduct[], localProducts:LocalProduct[], savedProducts:SavedProduct[], supplierGrantsReceived:SupplierAccessGrant[], supplierGrantsIssued:SupplierAccessGrant[], companyReviews:CompanyReview[], buyerDemands:BuyerDemand[], buyerDemandsReviewed:BuyerDemand[], demandContactRequests:DemandContactRequest[], notifications:Notification[]` |
| Session | `id:String, expiresAt:DateTime, token:String, createdAt:DateTime, updatedAt:DateTime, ipAddress:String?, userAgent:String?, impersonatedBy:String?, userId:String, user:User` |
| Account | `id:String, accountId:String, providerId:String, userId:String, accessToken:String?, refreshToken:String?, idToken:String?, accessTokenExpiresAt:DateTime?, refreshTokenExpiresAt:DateTime?, scope:String?, password:String?, createdAt:DateTime, updatedAt:DateTime, user:User` |
| Verification | `id:String, identifier:String, value:String, expiresAt:DateTime, createdAt:DateTime, updatedAt:DateTime` |
| Role | `id:String, code:String, name:String, users:UserRole[]` |
| UserRole | `userId:String, roleId:String, user:User, role:Role` |
| Company | `newPkgSubscriptions:NewPkgSubscription[], id:String, businessTrack:BusinessTrack, legalName:String, displayName:String, registrationNo:String?, tinNumber:String?, countryCode:String, region:String?, city:String?, addressLine1:String?, addressLine2:String?, phone:String?, email:String?, website:String?, tagline:String?, description:String?, logoUrl:String?, bannerUrl:String?, aboutImageUrl:String?, yearEstablished:Int?, employeeCount:String?, facilitiesCount:Int?, exportMarkets:String?, exportCapabilities:String?, companyUpdates:String?, certifications:String?, shippingTerms:String?, packagingDetails:String?, oemCapability:String?, paymentTerms:String?, whyBuyReasons:String?, operatingHours:String?, onTimeDeliveryRate:Int?, status:CompanyStatus, isTrustBadge:Boolean, trustBadgeLevel:String?, createdAt:DateTime, updatedAt:DateTime, members:CompanyMember[], documents:CompanyDocument[], verification:CompanyVerification?, b2bProducts:B2bProduct[], localProducts:LocalProduct[], subscriptions:UserSubscription[], requestedLeads:Lead[], targetedLeads:Lead[], leadReplies:LeadReply[], supplierAccessGrants:SupplierAccessGrant[], reviews:CompanyReview[], buyerDemands:BuyerDemand[], demandContactRequests:DemandContactRequest[]` |
| CompanyMember | `companyId:String, userId:String, role:CompanyMemberRole, status:MembershipStatus, invitedByUserId:String?, invitedAt:DateTime, joinedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime, company:Company, user:User, invitedBy:User?` |
| CompanyDocument | `id:String, companyId:String, type:DocumentType, fileUrl:String, fileHash:String, originalFileName:String?, mimeType:String?, extractedData:Json?, rawOcrText:String?, aiConfidence:Decimal?, isExpired:Boolean?, issueDate:DateTime?, expiryDate:DateTime?, status:VerificationStatus, uploadedByUserId:String?, createdAt:DateTime, updatedAt:DateTime, company:Company, uploadedBy:User?, checks:VerificationCheck[]` |
| CompanyVerification | `id:String, companyId:String, status:VerificationStatus, overallConfidence:Decimal?, riskScore:Decimal?, submittedAt:DateTime?, reviewedAt:DateTime?, reviewedByUserId:String?, rejectionReason:String?, createdAt:DateTime, updatedAt:DateTime, company:Company, reviewedBy:User?, decisions:VerificationDecision[]` |
| VerificationCheck | `id:String, companyDocumentId:String, checkName:String, result:CheckResult, score:Decimal?, details:String?, createdAt:DateTime, document:CompanyDocument` |
| VerificationDecision | `id:String, companyVerificationId:String, decisionType:DecisionType, reason:String?, decidedByUserId:String?, decidedAt:DateTime, verification:CompanyVerification, decidedBy:User?` |
| AePayment | `id:Int, userId:String?, productId:String, skuAttr:String, productCount:Int, stripePaymentId:String, stripePaymentCurrency:String?, stripePrice:Decimal, createdAt:DateTime, user:User?` |
| AeCheckoutSession | `id:String, userId:String?, stripeSessionId:String?, stripePaymentIntentId:String?, amount:Decimal, currency:String, cart:Json, status:String, error:String?, createdAt:DateTime, updatedAt:DateTime, user:User?` |
| AeAccessToken | `id:Int, userId:String, refreshTokenValidTime:String, accessToken:String, refreshToken:String, havanaId:String, refreshExpiresIn:String, expiresIn:String, expireTime:String, code:String, user:User` |
| AeOrder | `id:Int, userId:String?, orderId:String, user:User?` |
| Lead | `id:String, name:String, phone:String, email:String?, itemRequested:String, requestedAmount:String, budget:String?, track:BusinessTrack, status:LeadStatus, source:LeadSource, notes:String?, pinned:Boolean, userId:String?, requesterCompanyId:String?, targetCompanyId:String?, b2bProductId:String?, localProductId:String?, createdAt:DateTime, updatedAt:DateTime, user:User?, requesterCompany:Company?, targetCompany:Company?, b2bProduct:B2bProduct?, localProduct:LocalProduct?, replies:LeadReply[], participantStates:ConversationParticipantState[], auditEvents:ConversationAuditEvent[]` |
| ConversationParticipantState | `id:String, leadId:String, userId:String, hiddenAt:DateTime?, archivedAt:DateTime?, lastReadAt:DateTime?, createdAt:DateTime, updatedAt:DateTime, lead:Lead, user:User` |
| ConversationAuditEvent | `id:String, leadId:String, adminUserId:String?, action:ConversationAuditAction, reason:String?, metadata:Json?, createdAt:DateTime, lead:Lead, adminUser:User?` |
| LeadReply | `id:String, leadId:String, authorType:LeadReplyAuthor, authorUserId:String?, authorCompanyId:String?, body:String, readAt:DateTime?, editedAt:DateTime?, createdAt:DateTime, lead:Lead, authorUser:User?, authorCompany:Company?, revisions:MessageRevision[]` |
| MessageRevision | `id:String, leadReplyId:String, editorUserId:String, body:String, createdAt:DateTime, leadReply:LeadReply, editorUser:User` |
| SavedProduct | `id:String, userId:String, b2bProductId:String?, localProductId:String?, africaProductId:String?, createdAt:DateTime, user:User, b2bProduct:B2bProduct?, localProduct:LocalProduct?, africaProduct:AfricaProduct?` |
| NewPkgMarketplace | `id:String, name:String, slug:String, description:String, createdAt:DateTime, plans:NewPkgPlan[]` |
| NewPkgPlan | `id:String, slug:String, name:String, description:String, marketplaces:String[], price:Decimal, currency:String, termMonths:Int, maxListings:Int, services:String[], isActive:Boolean, createdAt:DateTime, updatedAt:DateTime, subscriptions:NewPkgSubscription[], catalogMarketplaceId:String?, catalogMarketplace:NewPkgMarketplace?` |
| NewPkgSubscription | `id:String, userId:String, companyId:String, planId:String, requestKey:String, selectedMarketplaces:String[], status:String, planName:String, marketplaces:String[], price:Decimal, currency:String, termMonths:Int, maxListings:Int, services:String[], startDate:DateTime?, endDate:DateTime?, approvedAt:DateTime?, reviewedBy:String?, reviewNote:String?, paymentReference:String?, paidAmount:Decimal?, paidAt:DateTime?, createdAt:DateTime, updatedAt:DateTime, user:User, company:Company, plan:NewPkgPlan, events:NewPkgEvent[]` |
| NewPkgEvent | `id:String, subscriptionId:String, actorId:String, action:String, eventType:String?, previousStatus:String?, newStatus:String?, previousSubscriptionId:String?, replacementSubscriptionId:String?, metadata:Json?, note:String?, createdAt:DateTime, subscription:NewPkgSubscription` |
| ServicePackage | `id:String, slug:String, name:String, description:String, price:Decimal, currency:String, durationDays:Int, maxRequests:Int, maxListings:Int, featuredListings:Boolean, verifiedBadgeEligible:Boolean, leadAccess:Boolean, marketplaceVisibility:Boolean, sellerCanPostProducts:Boolean, sellerCanMessage:Boolean, sellerCanViewProfiles:Boolean, sellerCanAccessSupplierContacts:Boolean, sellerCanReceiveInquiries:Boolean, sellerCanRespondDemands:Boolean, companyProfileVisibility:Boolean, maxTeamMembers:Int, buyerMaxRfqs:Int, buyerMaxSavedProducts:Int, buyerCanPostRequests:Boolean, buyerCanSaveProducts:Boolean, buyerCanViewSupplierProfiles:Boolean, buyerCanUnlockSupplierContacts:Boolean, buyerSelfServeUnlock:Boolean, buyerCanMessageSuppliers:Boolean, analyticsAccess:Boolean, prioritySupport:Boolean, features:Json, track:PackageTrack, audience:PackageAudience, isPopular:Boolean, isActive:Boolean, createdAt:DateTime, updatedAt:DateTime, subscriptions:UserSubscription[]` |
| UserSubscription | `id:String, userId:String, companyId:String?, packageId:String, status:SubscriptionStatus, startDate:DateTime, endDate:DateTime, requestsRemaining:Int, paymentReference:String?, createdAt:DateTime, updatedAt:DateTime, user:User, company:Company?, package:ServicePackage, reminderDeliveries:SubscriptionReminderDelivery[]` |
| SubscriptionReminderDelivery | `id:String, subscriptionId:String, milestoneDays:Int, sentAt:DateTime, subscription:UserSubscription` |
| ApiRateLimitBucket | `id:String, keyHash:String, windowStart:DateTime, count:Int, expiresAt:DateTime` |
| SupplierAccessGrant | `id:String, userId:String, companyId:String, grantedByUserId:String?, createdAt:DateTime, user:User, company:Company, grantedByUser:User?` |
| PlatformCommercialPolicy | `id:String, buyerMonetizationEnabled:Boolean, updatedAt:DateTime` |
| B2bProduct | `id:String, legacyId:BigInt?, slug:String?, productName:String, description:String?, quality:String?, transaction:B2bTransactionType, categoryId:Int?, price:String?, priceAmount:Decimal?, currency:String, quantity:String?, destination:String?, location:String?, images:Json, image:String?, paymentTerm:String?, contact:String, email:String?, isVerified:Boolean, isFeatured:Boolean, isLatest:Boolean, packageTier:String, status:B2bProductStatus, userId:String?, companyId:String?, user:User?, company:Company?, leads:Lead[], savedBy:SavedProduct[], createdAt:DateTime, updatedAt:DateTime` |
| LocalProduct | `id:String, legacyId:BigInt?, slug:String?, track:LocalMarketTrack, title:String, subtitle:String?, description:String?, brand:String?, category:String, subcategory:String?, district:String?, city:String, region:String?, condition:String?, price:String, priceAmount:Decimal?, currency:String, moq:String?, unit:String?, image:String, images:Json, contact:String, email:String?, sellerCompany:String?, sellerName:String?, sellerPhone:String?, viewCount:Int, expiresAt:DateTime?, isVerified:Boolean, isLatest:Boolean, status:LocalProductStatus, userId:String?, companyId:String?, user:User?, company:Company?, leads:Lead[], savedBy:SavedProduct[], createdAt:DateTime, updatedAt:DateTime` |
| AfricaProduct | `id:String, legacyId:String?, title:String, price:String, priceAmount:Decimal?, category:String, country:String, countryCode:String, flag:String?, image:String, seller:String, productUrl:String?, moq:String?, description:String?, isLatest:Boolean, status:LocalProductStatus, createdAt:DateTime, updatedAt:DateTime, savedBy:SavedProduct[]` |
| ProductMarketplaceTransfer | `id:String, mode:MarketplaceTransferMode, sourceMarketplace:MarketplaceProductType, sourceProductId:String, destinationMarketplace:MarketplaceProductType, destinationProductId:String, status:MarketplaceTransferStatus, createdByUserId:String, mappingSnapshot:Json, createdAt:DateTime, completedAt:DateTime?` |
| CompanyReview | `id:String, companyId:String, authorId:String?, reviewerName:String, reviewerCountry:String, rating:Int, comment:String, isVerifiedBuyer:Boolean, createdAt:DateTime, company:Company, author:User?` |
| BuyerDemand | `id:String, userId:String, companyId:String?, title:String, description:String, category:String?, quantity:String, budget:String?, destination:String?, track:BusinessTrack, contactName:String, contactPhone:String, contactEmail:String?, status:DemandStatus, moderationNote:String?, reviewedById:String?, reviewedAt:DateTime?, expiresAt:DateTime, maxResponders:Int, createdAt:DateTime, updatedAt:DateTime, user:User, company:Company?, reviewedBy:User?, contactRequests:DemandContactRequest[]` |
| DemandContactRequest | `id:String, demandId:String, companyId:String, userId:String, message:String?, status:DemandContactRequestStatus, respondedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime, demand:BuyerDemand, company:Company, user:User` |
| Notification | `id:String, userId:String, type:NotificationType, title:String, body:String?, link:String?, readAt:DateTime?, createdAt:DateTime, user:User` |
| PromotionalShowcase | `id:String, badge:String, badgeBg:String, title:String, highlightText:String, subtitle:String, image:String, videoUrl:String, shortNavTitle:String, priceTag:String?, priceSub:String?, ctaText:String, ctaHref:String, featuresJson:Json, specsJson:Json, isFeatured:Boolean, displayOrder:Int, createdAt:DateTime, updatedAt:DateTime` |
| ConsultancyLead | `id:String, fullName:String, companyOrg:String?, phone:String, email:String, countryCity:String, applicantType:String, sector:String?, serviceInterested:String, needDescription:String, businessDetails:String, investmentSize:String?, timeline:String?, documentUrl:String?, preferredMode:String?, disclaimerAccepted:Boolean, status:ConsultancyLeadStatus, adminNotes:String?, adminEmailSentAt:DateTime?, confirmationEmailSentAt:DateTime?, emailDeliveryError:String?, createdAt:DateTime, updatedAt:DateTime` |
| NewsletterSubscriber | `id:String, email:String, status:NewsletterSubscriberStatus, createdAt:DateTime, updatedAt:DateTime` |

# Annex C — API Samples and OpenAPI/Postman Artifact

CLIENT ACTION REQUIRED: export sanitized successful and negative staging captures and, if available, an OpenAPI or Postman collection. The repository contains feature API documentation under `docs/api`, but no single generated OpenAPI contract was found.

# Annex D — Endpoint Inventory

The complete discovered Route Handler inventory is Section 13.7. Confirm deployed routes and remove any development-only endpoint before submission.

# Annex E — Risk and Control Mapping

Section 11 provides the STRIDE risk register and mapped controls. Add finding owner, target date and residual risk after INSA testing.

# Annex F — Previous Audit Evidence

CLIENT ACTION REQUIRED: attach prior reports/remediation evidence, or sign the statement that no previous independent audit was conducted.

# Annex G — Dependency Evidence

Primary locked dependencies include Next.js 16.1.6, React 19.2.3, Better Auth 1.4.20, Prisma 6.19.2, PostgreSQL adapter 7.4.2, pg 8.19.0, Stripe 14.4.0, Zod 4.3.6, Playwright 1.58.2 and Vitest resolved through the test runner. Attach `package.json`, `package-lock.json`, a clean dependency-audit report, SBOM if available, and remediation records for unresolved vulnerabilities.

# INSA Compliance Checklist

| Requirement | Status |
|---|---|
| Legal documents | Pending client attachments |
| DFD, architecture, ERD | Logical diagrams included; high-resolution/rendered and hosting detail pending |
| Features | Complete from repository evidence |
| Testing scope | Draft complete; approval/accounts/window pending |
| Security functionality | Complete with deployment evidence gaps identified |
| Secure coding standard | Complete as implemented; formal policy approval pending |
| Functional/non-functional requirements | Complete; measurable operations targets pending |
| Threat model/risk/control mapping | Complete draft |
| Previous test reports | Client confirmation pending |
| API requirements/inventory | Repository inventory complete; sanitized captures/OpenAPI pending |
| Contacts/declaration | Pending names, signatures and stamp |
| Current INSA form issue | Must be reconfirmed on submission date |

# Final Pre-Submission Actions

1. Replace every **CLIENT ACTION REQUIRED** entry and have technical, security, legal and executive owners review it.
2. Confirm production/staging URLs, hosting provider/region, TLS/HSTS/WAF/firewall/IDS/load-balancer controls, backup/restore evidence, monitoring, log retention, RPO/RTO and uptime target.
3. Supply high-resolution DFD, deployment/component architecture, full ERD and threat-model graphics matching this text.
4. Create synthetic audit accounts with unique passwords and transmit credentials only through the approved secure channel.
5. Enable Stripe test mode and safe provider resources; agree a non-destructive test window and emergency stop contact.
6. Run dependency/security scans and externally verify headers, cookies, TLS, CORS, storage permissions and exposed routes.
7. Attach legal records, sanitized API samples, dependency evidence and any previous audit/remediation reports.
8. Confirm the current INSA form/version and contact details, then sign, date and stamp the declaration.
