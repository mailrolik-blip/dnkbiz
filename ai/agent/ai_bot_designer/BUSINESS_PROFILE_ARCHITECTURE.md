# DNK Business Profile Architecture

## Scope

DNK MVP 1.53 adds the foundation for Business OS personalization. It does not generate AI recommendations and does not build the Improvement Map yet.

## Domain Models

`BusinessProfile` is the user's primary MVP company/process profile. It is unique by `userId` and stores stable keys such as `industryKey`, `businessModelKey`, `employeeRangeKey`, and `customerTypeKey`.

`BusinessDiagnostic` is a versioned diagnostic snapshot/session. It stores:

- `answers`: normalized user answers from diagnostic schema v1;
- `signals`: server-derived deterministic machine signals;
- `schemaVersion`: currently `1`;
- `status`: `IN_PROGRESS` or `COMPLETED`;
- `completionPercent`, `startedAt`, `completedAt`.

There is one active in-progress diagnostic per profile in the MVP flow, but the model intentionally allows future repeated diagnostics for comparison over time.

## Answers vs Signals

Answers are what the user selected or typed. Signals are normalized facts for future rule engines. The client can submit answers only. Signals are always calculated server-side by `deriveBusinessSignals()`.

## Diagnostic Schema

Diagnostic v1 is defined as data in `lib/business-diagnostic/schema.ts`. Supported MVP question types:

- `single_select`
- `multi_select`
- `short_text`
- `optional_url`

`DIAGNOSTIC_SCHEMA_VERSION = 1` is stored on every `BusinessDiagnostic`.

## Signal Derivation

`mapDiagnosticAnswersToBusinessProfile()` updates core profile fields from answers.

`deriveBusinessSignals()` calculates deterministic signals:

- system presence: CRM, ERP, 1C, task manager, cloud storage, corporate email, Telegram bot, CMS, online payments, analytics, knowledge base;
- lead channel count and multiple-channel flag;
- lead tracking maturity;
- customer management maturity;
- automation maturity;
- management reporting maturity;
- AI maturity;
- business size;
- priority keys.

No AI/provider calls are used in MVP 1.53.

## Improvement Map 1.54

DNK MVP 1.54 should consume `BusinessSignals` directly. Rules should not parse Russian labels or raw UI copy. Use stable signal keys and profile keys.

