# FileSure — CIN & LLPIN Checker

A production-ready bulk validator and decoder for Indian **Corporate Identity Numbers (CIN)** and **LLP Identification Numbers (LLPIN)**, designed for CAs, lawyers, and business owners.

## What It Does

Paste any number of CINs or LLPINs (one per line), or upload a `.txt` / `.csv` file, to get instant local validation and decoding:

- **Valid or Invalid** — with **segment-level diagnostics** reporting *every* invalid part of a CIN or LLPIN simultaneously (not just the first error)
- **Entity Type** — Company, LLP, or Foreign Entity (`FCRN`/`FLLPIN` detection)
- **Listing Status** — Listed (`L`), Unlisted (`U`), or `N/A` for LLPs
- **State / UT (RoC)** — All Indian states & UTs including alternate/legacy MCA codes (`TG`/`TS`, `OR`/`OD`, `UR`/`UK`/`UA`, `CT`/`CG`, `LA`)
- **Year of Incorporation** — Validated against `1850–current year`
- **Company Type** — `PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `FTC`, `NPL`, `GAP`, `GAT`, `ULL`, `ULT`, `FLC`
- **NIC-2004 Industry Division** — Decodes the 5-digit industry code's 2-digit division
- **Normalization Transparency** — Trims whitespace/zero-width chars, strips wrapping CSV quotes/commas, uppercases, and normalizes missing-hyphen LLPINs (`AAA1234 → AAA-1234`) while clearly disclosing every change
- **Domain Cross-Checks** — Non-fatal warnings for pre-2013 `OPC`, listed `OPC`, listed `PTC`, and pre-2014 `TG`/`TS`
- **Batch Resilience** — Skips blank lines (preserving line numbers), detects duplicates after normalization, paginates cleanly for large lists (1,000+ rows), and exports filtered **CSV** or **JSON**

## Architecture

```
src/
├── domain/
│   ├── types.ts                  # Core types (DecodedIdentifier, BatchSummary, etc.)
│   ├── metadataService.ts        # EntityMetadataProvider seam for future live MCA API lookup
│   ├── parser.ts                 # Pure TypeScript CIN/LLPIN parser & batch processor
│   ├── parser.test.ts            # Vitest unit tests (including 2,000-line perf test)
│   ├── samples.ts                # Curated sample batch for 1-click testing
│   └── reference/
│       ├── states.ts             # Official MCA state/UT RoC codes + legacy alternates
│       ├── companyTypes.ts       # Official MCA 3-letter ownership/type codes
│       └── nicDivisions.ts       # NIC-2004 2-digit industry division labels
├── components/
│   ├── Header.tsx                # Brand bar + Format Guide modal
│   ├── InputPanel.tsx            # Textarea, sample loader, .txt/.csv upload
│   ├── SummaryBar.tsx            # Filter pills, search, CSV/JSON export
│   ├── SegmentAnatomy.tsx        # Visual character-by-character breakdown
│   └── ResultsView.tsx           # Responsive desktop table, mobile cards, pagination
├── utils/
│   └── export.ts                 # RFC 4180 CSV and JSON exporters
├── App.tsx                       # App state & deferred large-batch parsing
└── main.tsx
```

### Key Design Decisions
1. **No backend required**: All parsing runs locally in the browser (zero latency, complete privacy, zero failure points on free static hosting).
2. **Metadata provider seam**: `EntityMetadataProvider` in `src/domain/metadataService.ts` decouples the parser from lookup tables so live FileSure / MCA Master Data API enrichment can be plugged in cleanly later.
3. **LLPIN without hyphen (`AAA1234`)**: Normalized to `AAA-1234`, marked Valid, and explicitly disclosed with a `Normalized` badge and note.
4. **No single-error short-circuit**: A 21-char CIN is inspected across all 6 segments simultaneously so users fix every issue in one pass.

## Tech Stack
- **React 19** + **TypeScript** (strict mode)
- **Vite 6**
- **Tailwind CSS v4**
- **Vitest** (unit tests)
- **Vercel** (`vercel.json` included)

## Local Development

```bash
npm install
npm run dev      # Start dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check & build for production
```

## Notes
- This tool performs **structural format validation** only. It does not query live MCA master data to confirm whether a syntactically valid CIN/LLPIN is actively registered or struck off.
