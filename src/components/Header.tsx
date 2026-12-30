import React from 'react';
import { BookOpen, ExternalLink, X } from 'lucide-react';
import { MCA_COMPANY_TYPES } from '../domain/reference/companyTypes';

interface HeaderProps {
  showReference: boolean;
  onToggleReference: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  showReference,
  onToggleReference,
}) => {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 text-white shadow-sm shadow-purple-200">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="5" height="5" rx="1" />
                <rect x="10" y="3" width="5" height="5" rx="1" opacity="0.7" />
                <rect x="3" y="10" width="5" height="5" rx="1" opacity="0.7" />
                <rect x="10" y="10" width="11" height="4" rx="1" />
                <rect x="3" y="17" width="18" height="4" rx="1" opacity="0.85" />
              </svg>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  FILESURE
                </span>
                <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
                <span className="text-sm font-medium text-slate-700 sm:text-base">
                  CIN &amp; LLPIN Checker
                </span>
              </div>
              <span className="hidden text-xs text-slate-500 sm:block">
                Bulk MCA format validator &amp; decoder for CAs, lawyers, and founders
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleReference}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 sm:text-sm"
            >
              <BookOpen className="h-4 w-4 text-purple-600" />
              <span className="hidden sm:inline">Format Guide</span>
              <span className="sm:hidden">Guide</span>
            </button>
            <a
              href="https://filesure.in"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-purple-700 md:inline-flex"
            >
              filesure.in
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {showReference && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={onToggleReference}
          role="dialog"
          aria-modal="true"
          aria-labelledby="format-guide-title"
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2
                  id="format-guide-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  MCA CIN &amp; LLPIN Format Guide
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Reference structure used by this decoder to validate every character segment.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleReference}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close format guide"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                  Company Identification Number (CIN) — 21 Characters
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-sm">
                  {[
                    { code: 'L', pos: '1', label: 'Listed / Unlisted' },
                    { code: '17110', pos: '2–6', label: 'NIC Industry' },
                    { code: 'MH', pos: '7–8', label: 'State / RoC' },
                    { code: '1973', pos: '9–12', label: 'Year' },
                    { code: 'PLC', pos: '13–15', label: 'Type' },
                    { code: '019786', pos: '16–21', label: 'Reg. No.' },
                  ].map((part) => (
                    <div
                      key={part.label}
                      className="rounded-lg border border-purple-200 bg-purple-50/70 px-2.5 py-2 text-center"
                    >
                      <div className="font-semibold text-purple-900">{part.code}</div>
                      <div className="mt-0.5 font-sans text-[10px] font-medium text-purple-700">
                        {part.label}
                      </div>
                      <div className="font-sans text-[10px] text-slate-500">
                        pos {part.pos}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  LLP Identification Number (LLPIN) — 8 Characters
                </h3>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-sm">
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-center">
                    <div className="font-semibold text-indigo-900">AAA</div>
                    <div className="font-sans text-[10px] font-medium text-indigo-700">
                      3-letter series
                    </div>
                  </div>
                  <span className="font-bold text-slate-400">-</span>
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-center">
                    <div className="font-semibold text-indigo-900">1234</div>
                    <div className="font-sans text-[10px] font-medium text-indigo-700">
                      4-digit sequence
                    </div>
                  </div>
                  <p className="ml-1 flex-1 font-sans text-xs text-slate-600">
                    LLPINs do not encode state, listing status, or incorporation year. Inputs without a hyphen (e.g.{' '}
                    <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-800">
                      AAA1234
                    </code>
                    ) are normalized to standard format and clearly flagged.
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Supported MCA Company Type Codes (Positions 13–15)
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(MCA_COMPANY_TYPES).map(([code, info]) => (
                    <div
                      key={code}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50 p-2.5"
                    >
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-900 ring-1 ring-slate-200">
                        {code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800">
                          {info.name}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
