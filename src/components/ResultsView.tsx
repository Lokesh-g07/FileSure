import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { DecodedIdentifier } from '../domain/types';
import { SAMPLE_BATCH_TEXT } from '../domain/samples';
import { SegmentAnatomy } from './SegmentAnatomy';

interface ResultsViewProps {
  hasInput: boolean;
  results: DecodedIdentifier[];
  totalBeforeFilter: number;
  onLoadSample: (sample: string) => void;
}

const PAGE_SIZE = 50;

export const ResultsView: React.FC<ResultsViewProps> = ({
  hasInput,
  results,
  totalBeforeFilter,
  onLoadSample,
}) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [page, totalPages]);

  // Empty state — before user pastes anything
  if (!hasInput) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center sm:p-10">
        <div className="mx-auto max-w-xl">
          <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-purple-200 bg-purple-50/70 p-2 font-mono text-xs sm:text-sm">
            {[
              { txt: 'L', hint: 'Listed' },
              { txt: '17110', hint: 'NIC' },
              { txt: 'MH', hint: 'State' },
              { txt: '1973', hint: 'Year' },
              { txt: 'PLC', hint: 'Type' },
              { txt: '019786', hint: 'Reg No' },
            ].map((b) => (
              <span
                key={b.hint}
                className="flex flex-col rounded-md bg-white px-2 py-1 shadow-xs ring-1 ring-purple-200/80"
              >
                <span className="font-semibold text-purple-900">{b.txt}</span>
                <span className="font-sans text-[9px] font-medium text-purple-600">
                  {b.hint}
                </span>
              </span>
            ))}
          </div>

          <h2 className="mt-5 text-base font-semibold text-slate-900 sm:text-lg">
            Paste one or thousands of CINs &amp; LLPINs above
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Get instant format validation, state, listing status, incorporation year, company type, NIC industry sector, and exact segment-level errors.
          </p>

          <button
            type="button"
            onClick={() => onLoadSample(SAMPLE_BATCH_TEXT)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-purple-700"
          >
            <Sparkles className="h-4 w-4" />
            Try Sample Batch (14 rows)
          </button>
        </div>
      </section>
    );
  }

  // Filter returned zero matches
  if (results.length === 0 && totalBeforeFilter > 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-slate-700">
          No identifiers match the active filter or search query.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing the search box or switching back to Total.
        </p>
      </section>
    );
  }

  const startIdx = (page - 1) * PAGE_SIZE;
  const pageItems = results.slice(startIdx, startIdx + PAGE_SIZE);

  const toggleExpand = (key: string) => {
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  const renderInlineBadges = (item: DecodedIdentifier) => (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {item.wasNormalized && (
        <span
          className="inline-flex items-center gap-0.5 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 ring-1 ring-purple-200/80"
          title={item.normalizationNotes.join(' · ')}
        >
          Normalized
        </span>
      )}
      {item.isDuplicate && (
        <span
          className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200/80"
          title={`Duplicate of line ${item.firstSeenLine}`}
        >
          <Copy className="h-2.5 w-2.5" />
          Dup (L{item.firstSeenLine})
        </span>
      )}
      {item.warnings.length > 0 && item.isValid && (
        <span
          className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
          title={item.warnings.map((w) => w.message).join(' | ')}
        >
          <AlertTriangle className="h-2.5 w-2.5 text-amber-500" />
          {item.warnings.length} {item.warnings.length === 1 ? 'note' : 'notes'}
        </span>
      )}
    </div>
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="w-12 px-4 py-3 text-right">#</th>
              <th className="px-4 py-3">Identifier</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Listing</th>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Company Type / Issues</th>
              <th className="w-10 px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageItems.map((item) => {
              const rowKey = `${item.lineNumber}-${item.rawInput}`;
              const isExpanded = expandedKey === rowKey;
              return (
                <React.Fragment key={rowKey}>
                  <tr
                    onClick={() => toggleExpand(rowKey)}
                    className={`cursor-pointer transition-colors ${
                      isExpanded
                        ? 'bg-purple-50/40'
                        : !item.isValid
                        ? 'bg-rose-50/25 hover:bg-rose-50/50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-400">
                      {item.lineNumber}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-mono text-xs font-semibold tracking-wide text-slate-900 lg:text-[13px]">
                        {item.normalized}
                      </div>
                      {renderInlineBadges(item)}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      {item.isValid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200/80">
                          <XCircle className="h-3.5 w-3.5" />
                          Invalid
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs font-medium text-slate-700">
                      {item.entityType === 'LLP' ? (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700 ring-1 ring-indigo-200/70">
                          {item.entityLabel}
                        </span>
                      ) : item.entityType === 'COMPANY' ? (
                        <span>Company</span>
                      ) : (
                        <span className="text-slate-500">{item.entityLabel}</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs">
                      {item.listingStatus === 'Listed' ? (
                        <span className="font-medium text-purple-700">Listed</span>
                      ) : item.listingStatus === 'Unlisted' ? (
                        <span className="text-slate-600">Unlisted</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs text-slate-700">
                      {item.stateName ? (
                        <div>
                          <span className="font-medium">{item.stateName}</span>
                          <span className="ml-1 font-mono text-[11px] text-slate-400">
                            ({item.stateCode})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap font-mono text-xs text-slate-700">
                      {item.yearOfIncorporation ?? (
                        <span className="font-sans text-slate-400">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      {item.isValid ? (
                        <div>
                          <div className="font-medium text-slate-800">
                            {item.companyTypeName}
                          </div>
                          {item.industrySector && (
                            <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                              {item.industrySector}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5 text-rose-700">
                          <div className="font-medium">
                            {item.issues[0]?.message}
                          </div>
                          {item.issues.length > 1 && (
                            <div className="text-[11px] text-rose-600">
                              +{item.issues.length - 1} more{' '}
                              {item.issues.length - 1 === 1 ? 'issue' : 'issues'} (click to inspect)
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3.5 align-top text-slate-400">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-purple-600" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-white">
                      <td colSpan={9} className="px-4 py-3 sm:px-6">
                        <SegmentAnatomy item={item} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="divide-y divide-slate-100 md:hidden">
        {pageItems.map((item) => {
          const rowKey = `${item.lineNumber}-${item.rawInput}`;
          const isExpanded = expandedKey === rowKey;
          return (
            <div
              key={rowKey}
              className={`p-4 ${!item.isValid ? 'bg-rose-50/25' : 'bg-white'}`}
            >
              <button
                type="button"
                onClick={() => toggleExpand(rowKey)}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-slate-400">
                        #{item.lineNumber}
                      </span>
                      <span className="truncate font-mono text-sm font-semibold text-slate-900">
                        {item.normalized}
                      </span>
                    </div>
                    {renderInlineBadges(item)}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.isValid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                        <CheckCircle2 className="h-3 w-3" />
                        Valid
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200/80">
                        <XCircle className="h-3 w-3" />
                        Invalid
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-purple-600" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {item.isValid ? (
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <span className="text-slate-400">Entity</span>
                      <div className="font-medium text-slate-800">{item.entityLabel}</div>
                    </div>
                    <div>
                      <span className="text-slate-400">Listing</span>
                      <div className="font-medium text-slate-800">{item.listingStatus}</div>
                    </div>
                    <div>
                      <span className="text-slate-400">State</span>
                      <div className="font-medium text-slate-800">
                        {item.stateName ?? '—'}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Year</span>
                      <div className="font-mono font-medium text-slate-800">
                        {item.yearOfIncorporation ?? '—'}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400">Type</span>
                      <div className="font-medium text-slate-800">
                        {item.companyTypeName ?? '—'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 rounded-lg bg-rose-50 px-2.5 py-2 text-xs text-rose-800 ring-1 ring-rose-200/60">
                    {item.issues[0]?.message}
                    {item.issues.length > 1 && (
                      <span className="ml-1 font-medium text-rose-700">
                        (+{item.issues.length - 1} more)
                      </span>
                    )}
                  </div>
                )}
              </button>

              {isExpanded && (
                <div className="mt-3">
                  <SegmentAnatomy item={item} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Pagination Footer */}
      {results.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 sm:px-6">
          <div>
            Showing{' '}
            <span className="font-semibold text-slate-900">
              {(startIdx + 1).toLocaleString()}–
              {Math.min(startIdx + PAGE_SIZE, results.length).toLocaleString()}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-900">
              {results.length.toLocaleString()}
            </span>{' '}
            results
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                setExpandedKey(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="tabular-nums font-medium text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                setExpandedKey(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
