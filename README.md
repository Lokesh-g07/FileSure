# FileSure — CIN & LLPIN Checker

> FileSure Take-Home Project | Bulk MCA Corporate Identifier Validator & Decoder

A client-side, zero-latency web application that validates, normalizes, and decodes Indian **Corporate Identity Numbers (CIN)** and **LLP Identification Numbers (LLPIN)** in bulk—built for CAs, lawyers, and business owners.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Solution Overview](#solution-overview)
3. [Functional Capabilities](#functional-capabilities)
4. [System Architecture](#system-architecture)
5. [MCA Identifier Specification](#mca-identifier-specification)
6. [Technical Stack](#technical-stack)
7. [Quick Start](#quick-start)
8. [CLI Commands Reference](#cli-commands-reference)
9. [Validation, Normalization & Edge-Case Handling](#validation-normalization--edge-case-handling)
10. [Architectural Decisions & Extensibility](#architectural-decisions--extensibility)
11. [Decoded Output Schema Examples](#decoded-output-schema-examples)
12. [Test Suite](#test-suite)
13. [Project Structure](#project-structure)

---

## Problem Statement

Professionals conducting due diligence, compliance reviews, or entity onboarding routinely paste lists of Indian **CINs** (21-character corporate identifiers) and **LLPINs** (8-character LLP identifiers) copied from spreadsheets, emails, and PDFs. Manual verification is slow and error-prone due to:

- **Mixed identifier formats:** Company CINs (`L17110MH1973PLC019786`), hyphenated LLPINs (`AAA-1234`), hyphenless LLPINs (`AAA1234`), and foreign entity registrations (`F01234`).
- **Dirty real-world inputs:** Leading/trailing whitespace, invisible zero-width characters, lowercase text, wrapping CSV quotes, trailing commas, blank lines, and duplicate rows.
- **Historical & legacy MCA codes:** Alternate state/RoC codes (`TS`/`TG`, `OD`/`OR`, `UK`/`UA`/`UR`, `CG`/`CT`) that naive validators falsely reject.
- **Silent single-error truncation:** Most checkers abort on the first invalid segment instead of surfacing every broken field in a single pass.
- **Privacy & scale:** Legal and CA teams prefer not sending client identifier lists to unnecessary backend servers, while still needing smooth performance across thousands of lines.

---

## Solution Overview

We engineered a **pure TypeScript, browser-local validation and decoding engine** decoupled from a responsive React 19 interface:

- **Non-short-circuiting validation:** Every 21-character CIN is parsed across all six structural segments simultaneously so every error is reported together.
- **Transparent normalization:** Whitespace, zero-width characters, trailing CSV delimiters, wrapping quotes, lowercase text, and missing LLPIN hyphens (`AAA1234 → AAA-1234`) are normalized deterministically and **explicitly disclosed** on every affected row.
- **Static reference seam:** Lookup tables for MCA States/UTs, Company Types, and NIC-2004 Industry Divisions sit behind an `EntityMetadataProvider` interface (`src/domain/metadataService.ts`), isolating reference data from parsing logic and UI components.
- **Production-ready UX:** Instant live feedback for normal inputs, 180 ms debouncing for batches over 500 lines, 50-row pagination for large lists, expandable character-by-character anatomy views, stacked mobile cards, and RFC 4180 CSV / JSON exports.

---

## Functional Capabilities

| Capability | Implementation / Behaviour |
| :--- | :--- |
| **Bulk paste & file upload** | Accepts multi-line paste in a monospace textarea or direct `.txt` / `.csv` upload processed locally via `FileReader`. |
| **Simultaneous 6-segment CIN validation** | Validates Listing Status, 5-digit NIC Industry Code, State/RoC Code, Incorporation Year, 3-letter Company Type, and 6-digit Reg. No. in one pass without short-circuiting. |
| **LLPIN validation & hyphen normalization** | Validates `AAA-1234` (rejecting all-zero `0000`). Normalizes hyphenless `AAA1234` to `AAA-1234`, marks valid, and explicitly discloses the formatting change. |
| **Foreign entity detection** | Recognizes `F` + 5-digit Foreign Company / Foreign LLP Registration Numbers (`FCRN` / `FLLPIN`, e.g., `F01234`) with a clear diagnostic explanation. |
| **Legacy & alternate state codes** | Accepts current and alternate/legacy MCA RoC codes (`OD`/`OR`, `TS`/`TG`, `UK`/`UA`/`UR`, `CG`/`CT`, `LA`) and emits an informational note pointing to the canonical code. |
| **NIC-2004 industry division decoding** | Maps the first two digits of the 5-digit NIC code (divisions `01`–`99`) to a human-readable industry sector description. |
| **Domain cross-check warnings** | Flags non-fatal compliance anomalies: pre-2013 `OPC`, equity-listed `OPC`, listed `PTC` (typically debt-listed under SEBI LODR), and pre-2014 `TG`/`TS` registrations. |
| **Deduplication & line preservation** | Skips blank lines while retaining original 1-based line numbers; detects duplicates *after* normalization (e.g., `aab5678` vs `AAB-5678`) and links back to `firstSeenLine`. |
| **Large-batch resilience** | Applies a 180 ms debounce when input exceeds 500 lines and paginates output at 50 rows per page. Verified at 2,000 rows in **~6 ms** in unit tests. |
| **Interactive segment anatomy** | Clicking any row expands color-coded character blocks showing position indices, segment values, pass/fail/warning states, NIC sector, normalization notes, and full diagnostics. |
| **Responsive desktop & mobile layout** | Full structured table on `md+` screens; clean zero-overflow stacked cards on mobile viewports. |
| **Filtered CSV & JSON export** | Exports the currently filtered result set with RFC 4180 CSV escaping or structured JSON directly from the browser. |

---

## System Architecture

```mermaid
flowchart TD
    A["User Input (Paste / .txt / .csv)"] --> B["App State (180 ms debounce if > 500 lines)"]
    B --> C["parseBatch() Orchestrator (src/domain/parser.ts)"]
    C --> D["Skip Blank Lines & Preserve 1-Based Line Numbers"]
    D --> E["normalizeRawInput() (Zero-Width, Trim, CSV Delim, Quotes, Upper)"]
    E --> F{"Identifier Classifier"}

    F -->|"AAA-1234 or AAA1234"| G["LLPIN Validator & Hyphen Normalizer"]
    F -->|"F + 5 digits"| H["FCRN / FLLPIN Detector"]
    F -->|"Length == 21"| I["6-Segment CIN Engine (Non-Short-Circuiting)"]
    F -->|"Near-miss / Other"| J["Near-Miss LLPIN & Length/Char Diagnostics"]

    I --> K["EntityMetadataProvider (src/domain/metadataService.ts)"]
    K --> L["Static MCA Reference Tables (States, Company Types, NIC-2004)"]
    I --> M["Domain Cross-Check Warnings (OPC, Listed PTC, Pre-2014 TG/TS)"]

    G --> N["Deduplication Map (Normalized Key → firstSeenLine)"]
    H --> N
    M --> N
    J --> N

    N --> O["BatchParseResult (results[] + BatchSummary)"]
    O --> P["SummaryBar (KPI Filter Pills + Live Search + CSV/JSON Export)"]
    O --> Q["ResultsView (Desktop Table / Mobile Cards + 50-Row Pagination)"]
    Q --> R["SegmentAnatomy Inspector (Expandable Character Breakdown)"]
```

---

## MCA Identifier Specification

### 1. Corporate Identity Number (CIN) — 21 Characters

Example: `L17110MH1973PLC019786`

| Position | Length | Segment | Validation Rules | Example |
| :---: | :---: | :--- | :--- | :--- |
| `1` | 1 | **Listing Status** | Must be `L` (Listed) or `U` (Unlisted) | `L` → Listed |
| `2–6` | 5 | **Industry Code (NIC)** | Exactly 5 digits, non-zero (`!= 00000`); first 2 digits mapped to NIC-2004 division | `17110` → Textiles |
| `7–8` | 2 | **State / UT (RoC)** | Valid 2-letter MCA state/UT code (includes legacy alternates) | `MH` → Maharashtra |
| `9–12` | 4 | **Incorporation Year** | Exactly 4 digits in range `1850`–current year | `1973` → 1973 |
| `13–15` | 3 | **Company Type** | Valid 3-letter MCA code (`PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `FTC`, `NPL`, `GAP`, `GAT`, `ULL`, `ULT`, `FLC`) | `PLC` → Public Limited |
| `16–21` | 6 | **Registration Number** | Exactly 6 digits, non-zero (`!= 000000`) | `019786` → Sequential RoC No. |

### 2. LLP Identification Number (LLPIN) — 8 Characters

Example: `AAA-1234`

| Position | Length | Segment | Validation Rules | Example |
| :---: | :---: | :--- | :--- | :--- |
| `1–3` | 3 | **Alpha Series** | Exactly 3 uppercase letters (`A–Z`) | `AAA` |
| `4` | 1 | **Separator** | Standard hyphen (`-`); missing hyphen is normalized & disclosed | `-` |
| `5–8` | 4 | **Sequence Number** | Exactly 4 digits, non-zero (`0001–9999`) | `1234` |

> **Note:** Unlike CINs, MCA LLPINs do **not** encode listing status, state, incorporation year, or industry sector. These fields are intentionally shown as `N/A` / `—` for LLPs with an explanatory note.

---

## Technical Stack

| Technology | Purpose |
| :--- | :--- |
| **React 19** | Component-driven UI architecture with memoized batch computation. |
| **TypeScript (strict mode)** | End-to-end type safety across domain models, reference maps, and UI props (`strict`, `noUnusedLocals`, `noUnusedParameters`). |
| **Vite 6** | Fast local development server and optimized production bundling. |
| **Tailwind CSS v4** | Utility-first styling (`@tailwindcss/vite`) with responsive breakpoints and consistent design tokens. |
| **Lucide React** | Lightweight, crisp iconography for statuses, actions, and diagnostics. |
| **Vitest** | Automated unit and performance testing inside a Node environment. |
| **Vercel** | Zero-config static SPA deployment configured via `vercel.json`. |

---

## Quick Start

### 1. Clone and enter the repository

```bash
git clone https://github.com/Lokesh-g07/FileSure.git
cd FileSure
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the local development server

```bash
npm run dev
```

Open the printed localhost URL (typically `http://localhost:5173`). Click **Load Sample Batch** to immediately inspect 14 curated valid, normalized, duplicate, foreign, and multi-error entries.

### 4. Run the test suite

```bash
npm test
```

### 5. Build for production

```bash
npm run build
```

Type-checks with `tsc -b` and outputs optimized static assets to `dist/`.

### 6. Deploy to Vercel

Import `Lokesh-g07/FileSure` at [vercel.com/new](https://vercel.com/new) and click **Deploy**. `vercel.json` is pre-configured for Vite builds and SPA rewrites.

---

## CLI Commands Reference

| Command | Purpose |
| :--- | :--- |
| `npm install` | Install all runtime and development dependencies. |
| `npm run dev` | Start the Vite development server with hot module replacement. |
| `npm test` | Execute the 41-test Vitest suite (`vitest run`). |
| `npx vitest run --reporter=verbose` | Run all tests with per-case output and timing. |
| `npm run build` | Run strict TypeScript project build (`tsc -b`) followed by `vite build`. |
| `npm run preview` | Serve the production `dist/` bundle locally to verify deployment output. |

---

## Validation, Normalization & Edge-Case Handling

| Scenario | Actual System Behaviour |
| :--- | :--- |
| **Lowercase, spaces, zero-width chars** | Strips invisible Unicode chars (`\u200B–\u200D`, `\uFEFF`), trims whitespace, uppercases, marks `wasNormalized: true`, and lists every change in `normalizationNotes`. |
| **Quoted CSV cell + trailing comma** (e.g., `"u72900mh2022ptc123456",`) | Strips trailing `,`/`;` delimiters **before** unwrapping matching quotes, then uppercases and validates cleanly. |
| **Hyphenless LLPIN** (`aab5678`) | Normalizes to `AAB-5678`, validates sequence (`!= 0000`), marks **Valid**, displays a `Normalized` badge, and discloses `"Added standard hyphen (AAB5678 → AAB-5678)"`. |
| **Legacy / alternate state codes** (`OD`, `TS`, `UK`, `UA`, `CG`) | Validates as **Valid** with full state name and attaches an informational warning noting the canonical MCA code (`OR`, `TG`, `UR`, `CT`). |
| **Multi-error corrupted CIN** (`X00000ZZ2099XYZ000000`) | Reports **all 6 segment errors simultaneously** (listing, zero NIC, unknown state, future year, unknown company type, zero reg. no.). |
| **Near-miss LLPIN** (`AA-123`, `AAA-0000`, `AAA-12345`, `123-4567`, `AA-BB-12`) | Detects hyphenated LLPIN intent and pinpoints exact prefix, suffix, hyphen-count, or all-zero sequence errors. |
| **Foreign entity ID** (`F01234`) | Classifies as `Foreign Entity (FCRN / FLLPIN)` and explains clearly why it is neither an Indian 21-char CIN nor an LLPIN. |
| **Wrong-length CIN** (20 or 22 chars) | Reports exact length mismatch (`1 character too short / too long for a 21-char CIN`). |
| **Internal spaces or illegal symbols** | Flags internal whitespace or exact unexpected symbols (`@`, `#`, etc.) rather than returning a generic failure. |
| **Domain cross-check warnings** | Non-fatal insights for pre-2013 `OPC`, equity-listed `OPC`, listed `PTC`, and pre-2014 `TG`/`TS` companies. |
| **Blank lines & duplicate entries** | Ignores blank lines while keeping accurate 1-based original line numbers; flags duplicates on normalized identity (so `aab5678` matches `AAB-5678`). |
| **Very long pastes (2,000+ lines)** | Applies 180 ms input debounce above 500 lines and paginates results at 50 rows per page; 2,000 lines parse in ~6 ms. |

---

## Architectural Decisions & Extensibility

1. **Zero-backend client-side execution:** Eliminates server cold starts, hosting costs, and data-exposure concerns for sensitive CA/legal identifier lists.
2. **Metadata provider seam (`EntityMetadataProvider`):** `src/domain/metadataService.ts` decouples validation from lookup sources. A live async FileSure / MCA Master Data API adapter can be introduced later without modifying the parser contract or UI layout.
3. **Disclosed normalization over silent mutation:** Every automatic cleanup (case, whitespace, CSV punctuation, missing LLPIN hyphen) is recorded in `normalizationNotes` and surfaced visually so auditors always know what the user pasted versus what was validated.
4. **Non-short-circuiting diagnostics:** Checking all six CIN segments independently avoids forcing users to fix one typo, re-submit, and discover the next typo.
5. **Format validation scope boundary:** This application verifies **structural MCA format compliance** only. It intentionally does not claim to confirm live MCA incorporation status, strike-off status, or director/filing master data.

---

## Decoded Output Schema Examples

### Valid Listed CIN (`L17110MH1973PLC019786`)

```json
{
  "lineNumber": 1,
  "rawInput": "L17110MH1973PLC019786",
  "normalized": "L17110MH1973PLC019786",
  "wasNormalized": false,
  "normalizationNotes": [],
  "isValid": true,
  "entityType": "COMPANY",
  "entityLabel": "Company",
  "listingStatus": "Listed",
  "stateCode": "MH",
  "stateName": "Maharashtra",
  "yearOfIncorporation": 1973,
  "companyTypeCode": "PLC",
  "companyTypeName": "Public Limited Company",
  "nicCode": "17110",
  "industrySector": "Manufacture of textiles",
  "registrationNumber": "019786",
  "isDuplicate": false,
  "firstSeenLine": null,
  "issues": [],
  "warnings": []
}
```

### Normalized Hyphenless LLPIN (`aab5678`)

```json
{
  "lineNumber": 9,
  "rawInput": "aab5678",
  "normalized": "AAB-5678",
  "wasNormalized": true,
  "normalizationNotes": [
    "Converted to uppercase",
    "Added standard hyphen (AAB5678 → AAB-5678)"
  ],
  "isValid": true,
  "entityType": "LLP",
  "entityLabel": "LLP",
  "listingStatus": "N/A",
  "stateCode": null,
  "stateName": null,
  "yearOfIncorporation": null,
  "companyTypeCode": "LLP",
  "companyTypeName": "Limited Liability Partnership (LLP)",
  "nicCode": null,
  "industrySector": null,
  "registrationNumber": "AAB-5678",
  "isDuplicate": false,
  "firstSeenLine": null,
  "issues": [],
  "warnings": [
    {
      "segment": "Metadata",
      "code": "LLPIN_NO_ENCODED_META",
      "message": "MCA LLPINs do not encode state, listing status, or incorporation year.",
      "severity": "warning"
    }
  ]
}
```

### Multi-Error Invalid CIN (`X00000ZZ2099XYZ000000`)

```json
{
  "lineNumber": 12,
  "rawInput": "X00000ZZ2099XYZ000000",
  "normalized": "X00000ZZ2099XYZ000000",
  "wasNormalized": false,
  "isValid": false,
  "entityType": "COMPANY",
  "entityLabel": "Company",
  "listingStatus": "N/A",
  "issues": [
    { "segment": "Listing Status", "position": "1", "code": "CIN_INVALID_LISTING", "message": "Character 1 must be \"L\" (Listed) or \"U\" (Unlisted), found \"X\".", "severity": "error" },
    { "segment": "Industry (NIC)", "position": "2–6", "code": "CIN_ZERO_NIC", "message": "Positions 2–6 (NIC industry code) cannot be 00000.", "severity": "error" },
    { "segment": "State Code", "position": "7–8", "code": "CIN_UNKNOWN_STATE", "message": "Unknown MCA state/UT code \"ZZ\" at positions 7–8.", "severity": "error" },
    { "segment": "Year", "position": "9–12", "code": "CIN_YEAR_FUTURE", "message": "Incorporation year 2099 is in the future (current year: 2026).", "severity": "error" },
    { "segment": "Company Type", "position": "13–15", "code": "CIN_UNKNOWN_TYPE", "message": "Unknown MCA company type code \"XYZ\" at positions 13–15 (expected PTC, PLC, OPC, GOI, SGC, FTC, NPL, etc.).", "severity": "error" },
    { "segment": "Reg. Number", "position": "16–21", "code": "CIN_ZERO_REG", "message": "Positions 16–21 (registration number) cannot be 000000.", "severity": "error" }
  ],
  "warnings": []
}
```

---

## Test Suite

The domain engine is backed by **41 automated Vitest tests** (`src/domain/parser.test.ts`), passing in ~32 ms:

| Test Group | Coverage |
| :--- | :--- |
| **Valid CINs & company types** | Listed `PLC`, unlisted `PTC`, plus `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, and `FLC`. |
| **Legacy & alternate state codes** | Verifies canonical vs alternate warning behavior for `OR`/`OD`, `TG`/`TS`, `UR`/`UK`/`UA`, `CT`/`CG`, and `LA`. |
| **Normalization & cross-checks** | Trimming, lowercase, wrapping CSV quotes + trailing commas (caught & fixed ordering bug), pre-2013 `OPC`, listed `OPC`, listed `PTC`, and pre-2014 `TG`/`TS`. |
| **LLPIN validation & edge cases** | Standard `AAA-1234`, hyphenless `aab5678` normalization & disclosure, all-zero rejection, and malformed inputs (`AA-1234`, `AAA-123`, `AAA-12345`, `123-4567`, `AAA-12A4`, `AA-BB-12`). |
| **Multi-error CINs & special formats** | All 6 simultaneous errors on a corrupted CIN, non-numeric NIC/reg. no., pre-1850 year, 20-char & 22-char length diffs, `FCRN` (`F01234`), internal whitespace, and illegal symbols. |
| **Batch processing & performance** | Empty input handling, blank-line skipping with preserved line numbers, post-normalization duplicate detection, and a 2,000-line benchmark asserting `< 200 ms` (actual: **~6 ms**). |

---

## Project Structure

```text
FileSure/
├── README.md                           # Project documentation & architecture
├── index.html                          # Entry HTML with Inter & JetBrains Mono fonts
├── package.json                        # Dependencies & scripts
├── tsconfig.json                       # TypeScript project references
├── tsconfig.app.json                   # Strict app compiler config
├── tsconfig.node.json                  # Vite config compiler settings
├── vite.config.ts                      # Vite + Tailwind v4 + Vitest config
├── vercel.json                         # Vercel SPA deployment configuration
├── .gitignore                          # Excludes node_modules, dist, .vercel, .env*
└── src/
    ├── main.tsx                        # React 19 entry point
    ├── index.css                       # Tailwind v4 import, font utilities & scrollbars
    ├── vite-env.d.ts                   # Vite client type declarations
    ├── App.tsx                         # Root state, debounce & filtering orchestration
    ├── domain/
    │   ├── types.ts                    # Core TypeScript domain models
    │   ├── metadataService.ts          # EntityMetadataProvider seam (local implementation)
    │   ├── parser.ts                   # Pure CIN/LLPIN normalizer, validator & batch engine
    │   ├── parser.test.ts              # 41 automated Vitest unit & performance tests
    │   ├── samples.ts                  # Curated 14-row sample batch
    │   └── reference/
    │       ├── states.ts               # Official MCA state/UT RoC codes + alternates
    │       ├── companyTypes.ts         # Official MCA 3-letter ownership/type codes
    │       └── nicDivisions.ts         # NIC-2004 2-digit industry division labels
    ├── components/
    │   ├── Header.tsx                  # Brand header & interactive Format Guide modal
    │   ├── InputPanel.tsx              # Textarea, sample loader & .txt/.csv upload
    │   ├── SummaryBar.tsx              # KPI filter pills, live search & export controls
    │   ├── ResultsView.tsx             # Desktop table, mobile cards & 50-row pagination
    │   └── SegmentAnatomy.tsx          # Expandable character-by-character anatomy card
    └── utils/
        └── export.ts                   # RFC 4180 CSV and JSON Blob exporters
```
