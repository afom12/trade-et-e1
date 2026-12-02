# Payment Gateway Platform Roadmap

## Document status

- **Purpose:** implementation plan and safety contract for evolving TradeEthiopia's payment integrations into a provider-neutral platform.
- **Current phase:** architecture approval; no implementation or traffic migration has started.
- **First future provider:** Arifpay, after the shared foundation and existing-provider compatibility work are complete.
- **Primary rule:** preserve the effective Chapa behavior throughout the work.

## 1. Main achievement

Build a clean, provider-neutral payment platform where TradeEthiopia business
workflows request and fulfill payments without depending directly on Chapa,
Stripe, Arifpay, or a particular bank.

When the platform is complete:

- A new provider is added primarily through one isolated adapter, configuration,
  webhook normalization, provider tests, and documentation.
- Provider-specific payloads, credentials, statuses, and errors do not spread
  into package, onboarding, order, subscription, or admin workflows.
- Failure, timeout, maintenance, or misconfiguration of one provider does not
  prevent eligible customers from using another healthy provider.
- All providers use consistent internal payment records, state transitions,
  idempotency, reconciliation, audit history, fulfillment, and reporting.
- Operators can independently enable, disable, prioritize, inspect, reconcile,
  and place each provider in maintenance mode.
- No provider can cause duplicate fulfillment, silently change a quoted amount,
  or downgrade a settled payment.

```text
Packages / onboarding / orders / subscriptions
                       |
              Payment Orchestrator
                       |
        Gateway Registry and Routing Policy
             /          |          \
        Chapa         Stripe       Arifpay
                                      |
                              future bank adapters
```

## 2. Success measurements

The architecture is successful when all of the following are true:

1. Core business workflows do not import a provider client directly.
2. Adding a conforming provider does not require rewriting fulfillment,
   subscription activation, payment reporting, or duplicate-payment protection.
3. Chapa retains its current observable behavior and passes all existing Chapa
   regression tests before and after migration.
4. Stripe and Chapa both operate through the same public orchestration contract,
   proving that the design is not tailored to one provider.
5. Disabling or failing one provider leaves other eligible providers usable.
6. Webhook redelivery, concurrent verification, and reconciliation cannot cause
   duplicate fulfillment.
7. Every paid-but-unfulfilled payment is visible for retry or operator review.
8. Provider secrets and raw sensitive payloads are never exposed to clients or
   written to normal application logs.
9. A new provider has a documented integration checklist and shared contract
   test suite.
10. Arifpay can be introduced without changing established Chapa behavior.

## 3. Design principles

### 3.1 Stable core, replaceable adapters

The orchestrator owns TradeEthiopia policy. An adapter owns communication with
one external provider. Provider code must not decide package eligibility,
subscription terms, entitlements, or user authorization.

### 3.2 Server-authoritative payment data

Amounts, currency, purpose, customer ownership, and commercial snapshots are
calculated and persisted on the server before redirecting to a provider. Client
payloads and webhook payloads cannot override them.

### 3.3 Verify before fulfillment

A browser return URL is never proof of payment. Fulfillment requires a trusted
webhook or server-to-server verification, followed by reference, amount,
currency, mode, and ownership checks as applicable.

### 3.4 Idempotency at every boundary

Initialization, event ingestion, verification, reconciliation, fulfillment,
cancellation, and refunds must be safe to repeat.

### 3.5 Failure isolation

Each provider has independent configuration, timeouts, health, webhook parsing,
retry handling, logs, and maintenance controls. Provider errors are normalized
before reaching business workflows.

### 3.6 Additive, reversible rollout

Database work is additive and data-preserving. Existing Chapa structures stay
available until parity, data verification, rollback readiness, and an explicit
deprecation decision are complete.

### 3.7 Explicit capability differences

Providers do not all support the same features. The platform records capabilities
such as currencies, countries, payment methods, amount limits, cancellation,
partial refunds, webhook support, and payment purposes. Unsupported operations
must fail clearly rather than be simulated.

## 4. Target responsibility boundaries

### Business workflow

Examples: package purchase, seller onboarding, order checkout, subscription
renewal.

Responsibilities:

- authenticate and authorize the actor;
- calculate or request an authoritative commercial quote;
- request a payment for a supported purpose;
- fulfill the business purchase after the payment core confirms settlement.

It must not interpret provider responses or store provider-specific state.

### Payment orchestrator

Responsibilities:

- validate payment requests;
- persist immutable amount, currency, customer, purpose, and purchase snapshot;
- enforce idempotency and one-open-payment rules;
- select an eligible gateway or validate a customer-selected gateway;
- call the registered adapter;
- normalize provider results and errors;
- coordinate verification, settlement, refund, and reconciliation;
- dispatch idempotent fulfillment;
- move exceptional cases to operator review.

### Gateway registry and routing

Responsibilities:

- register adapters by stable provider code;
- expose provider capabilities;
- enforce enabled, disabled, and maintenance states;
- filter by purpose, country, currency, amount, and payment method;
- apply configured priority without silently changing a user's chosen method;
- exclude unhealthy providers from new checkouts while permitting verification
  and reconciliation of existing payments.

### Provider adapter

Responsibilities:

- create provider requests and authenticate them;
- initialize hosted or direct payment sessions;
- retrieve and verify transactions;
- cancel when supported;
- initiate and inspect refunds when supported;
- validate and normalize provider webhook events;
- translate provider failures into stable internal error categories;
- declare capabilities and configuration requirements.

### Fulfillment handler

Responsibilities:

- apply the paid commercial snapshot exactly once;
- activate the correct package, subscription, order, or onboarding claim;
- run critical changes in a database transaction;
- return retryable failures separately from business conflicts;
- preserve paid-but-unfulfilled cases for review.

## 5. Planned internal contract

Exact TypeScript names may be refined during implementation, but the contract
must cover these operations:

```ts
interface PaymentGatewayAdapter {
  readonly code: string;
  readonly capabilities: GatewayCapabilities;

  validateConfiguration(): GatewayConfigurationResult;
  initialize(input: GatewayInitializeInput): Promise<GatewayInitializeResult>;
  verify(input: GatewayVerifyInput): Promise<NormalizedPaymentResult>;
  cancel?(input: GatewayCancelInput): Promise<NormalizedCancelResult>;
  refund?(input: GatewayRefundInput): Promise<NormalizedRefundResult>;
  parseWebhook(input: GatewayWebhookInput): Promise<NormalizedGatewayEvent>;
}
```

The contract must not require a provider to claim unsupported capabilities.
Timeout and retry policy belong to the adapter/platform boundary, while
fulfillment policy remains in the payment core.

### Normalized states

The final state machine will be confirmed during Phase 1. It must distinguish at
least:

- `CREATED`: internal payment reserved but provider checkout not yet available;
- `PENDING`: provider checkout exists or payment is processing;
- `SUCCEEDED`: payment verified and fulfillment completed;
- `FAILED`: provider confirmed failure or initialization became unusable;
- `CANCELLED`: safely cancelled before settlement;
- `EXPIRED`: no settled outcome within the provider/platform deadline;
- `NEEDS_REVIEW`: money may be received but automated fulfillment cannot finish;
- `REFUNDED`: confirmed full refund or reversal;
- `PARTIALLY_REFUNDED`: only if the common model and provider support it safely.

Provider-specific states are retained in metadata/audit records but may not leak
into business status decisions.

## 6. Planned additive data model

The detailed schema requires a separate reviewed design before migration. The
planned concepts are:

### `PaymentIntent`

One server-authoritative commercial obligation:

- internal reference and idempotency key;
- purpose and business-owner reference;
- user/company ownership;
- amount and currency;
- immutable commercial snapshot;
- normalized status;
- selected provider and payment method;
- paid, expired, cancelled, refunded, and review timestamps;
- fulfillment state and failure summary;
- created/updated timestamps.

### `PaymentAttempt`

One attempt through one provider. This permits a failed provider attempt to be
followed by another provider without rewriting the commercial intent:

- payment intent ID;
- provider code and mode;
- internal and provider references;
- checkout URL and provider session ID;
- attempt status, failure category, and safe failure message;
- expected and provider-confirmed amount/currency;
- provider fee where available;
- reconciliation timestamps;
- provider creation/update timestamps where available.

### `PaymentEvent`

Append-only normalized audit and webhook record:

- payment/attempt relationship;
- provider event ID where available;
- deterministic fallback event key;
- normalized and provider event types;
- signature/trust result;
- sanitized payload or payload reference;
- processing outcome, attempts, and timestamps;
- error category safe for operations.

### `PaymentRefund`

Refund lifecycle independent of the original payment:

- attempt and intent relationship;
- amount, currency, reason, and operator/system actor;
- internal and provider refund references;
- requested, pending, succeeded, failed, or review status;
- timestamps and sanitized failure details.

### `PaymentProviderConfiguration`

Non-secret operational configuration only:

- provider code;
- enabled and maintenance state;
- priority;
- allowed purposes/countries/currencies/payment methods;
- optional safe limits and operator note;
- change audit fields.

Secrets remain in the deployment secret store/environment, never in this table.

## 7. Full step-by-step work plan

Each phase is a reviewable vertical slice. No phase is complete only because
code exists; its acceptance gates must pass.

### Phase 0 — Baseline and scope lock

1. Inventory every payment entry point, webhook, ledger, fulfillment path,
   reconciliation job, admin action, and customer UI.
2. Classify flows: Package Manager, legacy service packages, seller onboarding,
   bank transfer, AliExpress/order payments, and test-only checkout.
3. Record current Chapa and Stripe behavior as compatibility requirements.
4. Decide which flows enter the first migration. Recommended first scope:
   Package Manager and seller onboarding; legacy/order flows stay unchanged until
   explicitly scheduled.
5. Capture automated results and a controlled Chapa sandbox checklist.

**Deliverables:** flow inventory, scope decision, compatibility matrix, baseline
test report.

**Gate:** owners approve scope and agree which flows remain untouched.

### Phase 1 — Architecture and state-machine specification

1. Finalize normalized intent, attempt, event, refund, and fulfillment states.
2. Define permitted transitions and terminal states.
3. Define idempotency keys for initialization, webhook ingestion, fulfillment,
   cancellation, and refunds.
4. Define retryable, permanent, configuration, validation, mismatch, and review
   error categories.
5. Define gateway capabilities and configuration validation.
6. Define routing behavior. Never automatically retry another provider after
   payment may have been submitted without first proving the first attempt unpaid.
7. Define audit, payload retention, redaction, and observability rules.

**Deliverables:** architecture decision, transition table, adapter contract,
security rules.

**Gate:** architecture, product, finance/operations, and security review.

### Phase 2 — Additive schema and migration

1. Add generic payment tables and enums without removing or renaming existing
   Chapa, Stripe, subscription, or order fields.
2. Add restrictive foreign keys and indexes for reconciliation, open payments,
   provider references, and reporting.
3. Add uniqueness constraints supporting idempotency without preventing a new
   provider attempt on the same intent.
4. Author migration SQL and inspect it for destructive operations.
5. Write data-impact and rollback notes.
6. Generate Prisma client and verify against a dedicated test database.

**Gate:** SQL review confirms no destructive operation and expected impact is
documented before application.

### Phase 3 — Payment core and registry

1. Implement provider registry and adapter lookup.
2. Implement capability filtering and configuration validation.
3. Implement intent creation with authoritative commercial snapshots.
4. Implement attempt creation, provider initialization, and normalized errors.
5. Implement verification and reference/amount/currency matching.
6. Implement transaction-safe, idempotent fulfillment dispatch.
7. Implement cancellation and refund orchestration with capability checks.
8. Implement reconciliation and review-state handling.
9. Add structured, redacted provider logging and correlation IDs.

**Deliverables:** provider-neutral server modules and unit tests. No production
traffic uses them yet.

**Gate:** concurrency, idempotency, mismatch, timeout, and failure-isolation
tests pass.

### Phase 4 — Shared provider contract tests

Create a reusable test suite that every adapter must satisfy where capabilities
apply:

1. configuration validation;
2. successful and failed initialization;
3. request timeout and network failure;
4. verification success, pending, failure, cancellation, and expiry;
5. amount, currency, reference, and environment mismatch rejection;
6. valid and invalid webhook signatures;
7. duplicate and out-of-order events;
8. cancellation and late-payment behavior;
9. refunds where supported;
10. provider unavailability without impact to other adapters;
11. secret and payload redaction.

**Gate:** a fake adapter passes and deliberately broken adapters fail expected
assertions.

### Phase 5 — Chapa adapter compatibility migration

1. Wrap the existing Chapa client, schemas, signature verification, status
   interpretation, cancellation, refund, and reconciliation behind the adapter.
2. Keep the current Chapa ledger and routes operational during transition.
3. Add compatibility linkage only if the reviewed design requires it; never
   create two independent fulfillment authorities.
4. Route one explicitly selected, low-risk Chapa flow through the orchestrator.
5. Compare old and new outcomes in tests and controlled sandbox use.
6. Expand traffic only after parity is demonstrated.
7. Preserve a feature-flag rollback to the known-good path during stabilization.

**Gate:** no regression in checkout, webhook, return, verify, reconciliation,
refund, duplicate prevention, onboarding claim, expiry, or admin review behavior.

### Phase 6 — Stripe adapter compatibility migration

1. Separate Stripe event verification from flow-specific fulfillment dispatch.
2. Implement initialization, verification, cancellation/expiry, webhook
   normalization, and approved refund behavior.
3. Link Stripe checkout/payment identifiers to generic attempts.
4. Route the selected Package Manager/onboarding flow through the orchestrator.
5. Preserve unrelated AliExpress/order behavior until its own migration phase.
6. Add reconciliation and paid-but-unfulfilled visibility.

**Gate:** Chapa and Stripe pass the same contract and fault-isolation tests,
proving the abstraction supports materially different providers.

### Phase 7 — Operational controls and administration

1. Add authorized controls for enable, disable, maintenance, and priority.
2. Disabling blocks only new attempts; verification, webhooks, refunds, and
   reconciliation of existing attempts continue safely.
3. Display provider health, failure rate, pending/review counts, and last
   successful verification without exposing secrets.
4. Add intent/attempt/event/refund search and audit history.
5. Add alerts for configuration failures, webhook rejection spikes,
   reconciliation backlog, paid-but-unfulfilled cases, and provider outages.
6. Schedule provider reconciliation independently.

**Gate:** authorization, audit, maintenance-mode, and failure-isolation tests
pass; operations approves the runbooks.

### Phase 8 — Arifpay discovery and mapping

Only now begin detailed Arifpay design:

1. Use current official Arifpay documentation and sandbox credentials.
2. Map authentication, environments, checkout, webhooks, verification,
   cancellation, refund, settlement, fees, limits, currencies, event IDs,
   retries, and rate limits to platform capabilities.
3. Document unsupported capabilities and ambiguous behavior.
4. Decide supported purposes, countries, currencies, and methods for release.
5. Produce an Arifpay threat model and operational checklist.

**Gate:** documentation mapping and provider behavior are approved before code.

### Phase 9 — Arifpay adapter implementation

1. Implement an isolated Arifpay provider module without importing it directly
   from business workflows.
2. Add environment validation and test/live separation.
3. Add an isolated webhook route delegating to the common event processor.
4. Implement strict provider schemas and safe response parsing.
5. Pass shared adapter and Arifpay edge-case tests.
6. Test sandbox checkout, callback, webhook, verification, retry, cancellation,
   and supported refund behavior.
7. Add API, architecture, testing, and runbook documentation.

**Gate:** no Chapa/Stripe regression and all Arifpay sandbox cases pass.

### Phase 10 — Controlled rollout

1. Deploy schema/core changes with all new provider traffic disabled.
2. Validate production configuration and monitoring without creating attempts.
3. Enable Arifpay for internal users or a narrowly defined cohort.
4. Monitor initialization, verification, webhook delay, mismatch, review,
   refund, and fulfillment metrics.
5. Increase availability in controlled stages.
6. Roll back by disabling only Arifpay if thresholds are exceeded; Chapa and
   Stripe continue operating.
7. Complete a post-rollout review before broad availability.

**Gate:** agreed stability period and operations sign-off.

### Phase 11 — Optional later migrations

Handle only through separately approved work:

- legacy service-package payments;
- AliExpress/order Stripe payments;
- bank transfer as a formal offline adapter;
- additional banks and mobile-money providers;
- intelligent routing or automated failover;
- old provider-table backfill and eventual deprecation.

No old table or column is removed without a separate, explicit, data-preserving
deprecation plan.

## 8. What we must not touch or mess up

These are hard safety boundaries for every implementation task.

### Existing Chapa behavior

Do not regress or bypass:

- working hosted checkout initialization;
- test/live key safeguards;
- webhook HMAC validation and server-side verification;
- reference, amount, currency, and mode matching;
- company locks and duplicate-payment prevention;
- the single settlement path and transaction-safe activation;
- late-payment reconciliation and expiry handling;
- `NEEDS_REVIEW` handling for paid-but-unfulfilled payments;
- refund/reversal processing and entitlement revocation;
- onboarding payment claiming;
- Chapa admin investigation and reconciliation capabilities;
- current customer return paths and useful error messages.

### Existing Stripe and unrelated commerce behavior

- Do not change AliExpress/order fulfillment while migrating package payments.
- Do not merge provider secrets or webhook signing secrets.
- Do not treat a checkout return page as payment confirmation.
- Do not let a failure in one provider block healthy providers.

### Data and database safety

- No `DROP`, `TRUNCATE`, destructive `DELETE`, forced reset, removed column, or
  destructive migration.
- Do not rewrite historical amounts, currencies, references, timestamps, or
  audit events.
- Do not remove Chapa tables or subscription payment fields during migration.
- Do not use the pooled runtime URL for Prisma migration commands.
- Inspect migration SQL and document expected data impact first.
- Preserve transaction boundaries around payment and fulfillment.

### Security and compliance

- No provider secret, webhook secret, raw authorization header, card data, or
  sensitive payload in source control, client responses, or logs.
- No client-authoritative price, currency, company, purpose, or success state.
- No webhook fulfillment without trust validation and required verification.
- No protected payment/admin action without authentication and authorization.
- No unbounded provider request; use explicit timeouts.
- Do not automatically fall back after a customer may have submitted payment
  unless the earlier attempt is conclusively unpaid or safely cancelled.

### Scope and rollout

- Do not rewrite all payment flows at once.
- Do not combine architecture migration and Arifpay launch in one release.
- Do not route production traffic through incomplete adapters.
- Do not remove rollback flags during stabilization.
- Do not silently enable a provider for every country, currency, or purpose.
- Do not add a dependency without explicit approval.

## 9. Failure-isolation requirements

1. Each adapter catches and normalizes its provider errors.
2. Each outbound request has a provider-specific timeout.
3. One provider's bad configuration marks only that provider unavailable.
4. New checkouts exclude disabled, maintenance, misconfigured, or unhealthy
   providers.
5. Existing payments remain verifiable and refundable when new checkout creation
   is disabled.
6. Reconciliation operates per provider with independent error handling.
7. Webhook routes are isolated and use provider-specific signature rules.
8. Fulfillment is provider-neutral and idempotent.
9. Automatic routing never risks a double charge.
10. Operator controls and health changes are audited.

## 10. Definition of done for every provider

A provider is not complete until it has:

- a registered adapter with declared capabilities;
- strict request and response schemas;
- secret/configuration validation and environment separation;
- bounded requests and normalized errors;
- initialization and server-side verification;
- secure webhook validation and normalized events;
- idempotent event ingestion and fulfillment;
- reconciliation for missed/delayed webhooks;
- accurate cancellation, expiry, and refund behavior;
- amount/currency/reference matching;
- contract tests and provider-specific tests;
- customer-facing eligibility and error behavior;
- admin/operations visibility;
- API, architecture, testing, and runbook documentation;
- controlled sandbox evidence;
- production enable/disable and rollback procedure;
- passing typecheck, lint, unit, and affected critical E2E gates.

## 11. Quality gates by implementation slice

Every slice reports:

1. files changed;
2. behavior and reason;
3. migration/data impact, if any;
4. verification commands and results;
5. remaining risks and rollback procedure.

Minimum automated gates:

```text
npx tsc --noEmit
npm run lint
npm run test:unit
npx playwright test <affected payment specs> --project=chromium --workers=1
```

Payment/schema slices also require migration inspection and tests against the
dedicated test database. Provider launch requires controlled sandbox testing;
mocked tests alone do not prove that a provider settles money correctly.

## 12. Initial backlog in execution order

1. Approve this roadmap and initial migration scope.
2. Produce the complete payment-flow inventory and compatibility matrix.
3. Approve normalized states and transition rules.
4. Approve the adapter and capability contract.
5. Design the additive Prisma schema and ERD/data-impact notes.
6. Implement generic ledger, registry, and orchestrator behind disabled flags.
7. Build shared contract and failure-isolation tests.
8. Wrap and validate Chapa without changing observable behavior.
9. Wrap and validate the selected Stripe package flow.
10. Add independent provider operations and admin controls.
11. Review current official Arifpay documentation and produce its mapping.
12. Implement and sandbox-test the Arifpay adapter.
13. Roll out Arifpay gradually while Chapa and Stripe remain independently
    controllable.

## 13. Decision required before implementation

The team must explicitly approve the first migration boundary. The recommended
boundary is:

- **In first scope:** Package Manager purchases and seller-onboarding payments.
- **Preserved unchanged initially:** legacy service-package Stripe/Chapa paths,
  AliExpress/order payments, and bank-transfer workflow.
- **Next provider:** Arifpay only after Chapa and Stripe demonstrate the shared
  contract for the selected scope.

This boundary gives the architecture a meaningful proof while limiting risk to
working payment and commerce flows.
