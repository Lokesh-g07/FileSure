import React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  Search,
  XCircle,
} from 'lucide-react';
import type { BatchSummary, DecodedIdentifier } from '../domain/types';
import { exportResultsAsCsv, exportResultsAsJson } from '../utils/export';

export type FilterKey = 'ALL' | 'VALID' | 'INVALID' | 'COMPANY' | 'LLP';

interface SummaryBarProps {
  summary: BatchSummary;
  activeFilter: FilterKey;
  onFilterChange: (filter: FilterKey) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filteredResults: DecodedIdentifier[];
}

export const SummaryBar: React.FC<SummaryBarProps> = ({
  summary,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  filteredResults,
}) => {
  const pills: Array<{
    key: FilterKey;
    label: string;
    count: number;
    icon?: React.ReactNode;
    activeClass: string;
    countClass: string;
  }> = [
    {
      key: 'ALL',
      label: 'Total',
      count: summary.nonEmptyCount,
      activeClass: 'border-purple-600 bg-purple-600 text-white shadow-xs',
      countClass: 'bg-white/20 text-white',
    },
    {
      key: 'VALID',
      label: 'Valid',
      count: summary.validCount,
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      activeClass: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
      countClass: 'bg-white/20 text-white',
    },
    {
      key: 'INVALID',
      label: 'Invalid',
      count: summary.invalidCount,
      icon: <XCircle className="h-3.5 w-3.5" />,
      activeClass: 'border-rose-600 bg-rose-600 text-white shadow-xs',
      countClass: 'bg-white/20 text-white',
    },
    {
      key: 'COMPANY',
      label: 'Companies',
      count: summary.companyCount,
      icon: <Building2 className="h-3.5 w-3.5" />,
      activeClass: 'border-slate-900 bg-slate-900 text-white shadow-xs',
      countClass: 'bg-white/20 text-white',
    },
    {
      key: 'LLP',
      label: 'LLPs',
      count: summary.llpCount,
      activeClass: 'border-indigo-600 bg-indigo-600 text-white shadow-xs',
      countClass: 'bg-white/20 text-white',
    },
  ];

  return (
    <div className="space-y-3">
      {/* KPI Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {pills.map((pill) => {
            const isActive = activeFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onFilterChange(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                  isActive
                    ? pill.activeClass
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {pill.icon}
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    isActive
                      ? pill.countClass
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {pill.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {summary.duplicateCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800 ring-1 ring-amber-200/80">
              <Copy className="h-3 w-3" />
              {summary.duplicateCount} {summary.duplicateCount === 1 ? 'duplicate' : 'duplicates'}
            </span>
          )}
          {summary.warningCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
              <AlertTriangle className="h-3 w-3 text-amber-500" />
              {summary.warningCount} with notes
            </span>
          )}
        </div>
      </div>

      {/* Search + Export Controls */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search identifier, state, year, error..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/15"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filteredResults.length === 0}
            onClick={() => exportResultsAsCsv(filteredResults)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={filteredResults.length === 0}
            onClick={() => exportResultsAsJson(filteredResults)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </button>
        </div>
      </div>
    </div>
  );
};
