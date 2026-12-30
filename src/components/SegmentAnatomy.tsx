import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import type { CodeSegment, DecodedIdentifier } from '../domain/types';

interface SegmentAnatomyProps {
  item: DecodedIdentifier;
}

function segmentToneClasses(status: CodeSegment['status']): {
  box: string;
  value: string;
  label: string;
} {
  if (status === 'invalid') {
    return {
      box: 'border-rose-300 bg-rose-50/90',
      value: 'text-rose-800',
      label: 'text-rose-700',
    };
  }
  if (status === 'warning') {
    return {
      box: 'border-amber-300 bg-amber-50/80',
      value: 'text-amber-900',
      label: 'text-amber-700',
    };
  }
  return {
    box: 'border-emerald-200 bg-emerald-50/60',
    value: 'text-slate-900',
    label: 'text-emerald-700',
  };
}

export const SegmentAnatomy: React.FC<SegmentAnatomyProps> = ({ item }) => {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      {item.segments.length > 0 && (
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Character-by-Character Anatomy
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {item.segments.map((seg) => {
              const tone = segmentToneClasses(seg.status);
              return (
                <div
                  key={`${seg.label}-${seg.position}`}
                  className={`rounded-lg border p-2.5 ${tone.box}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[10px] font-semibold uppercase tracking-wide ${tone.label}`}>
                      {seg.label}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {seg.position}
                    </span>
                  </div>
                  <div className={`mt-1 font-mono text-sm font-semibold tracking-wider ${tone.value}`}>
                    {seg.value}
                  </div>
                  <div className="mt-1 text-[11px] leading-snug text-slate-600">
                    {seg.detail}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {item.industrySector && item.nicCode && (
        <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
          <div>
            <span className="font-medium text-slate-900">
              NIC Division {item.nicCode.slice(0, 2)} ({item.nicCode}):
            </span>{' '}
            {item.industrySector}
          </div>
        </div>
      )}

      {item.normalizationNotes.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs text-purple-900">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-600" />
          <div>
            <span className="font-semibold">Input normalized:</span>{' '}
            {item.normalizationNotes.join(' · ')}
            {item.rawInput !== item.normalized && (
              <span className="ml-1 font-mono text-[11px] text-purple-700">
                (raw: “{item.rawInput.trim() || item.rawInput}”)
              </span>
            )}
          </div>
        </div>
      )}

      {item.issues.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            Validation Issues ({item.issues.length})
          </div>
          <ul className="space-y-1.5">
            {item.issues.map((issue, idx) => (
              <li
                key={`${issue.code}-${idx}`}
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>
                  <span className="font-semibold">
                    {issue.segment}
                    {issue.position ? ` (pos ${issue.position})` : ''}:
                  </span>{' '}
                  {issue.message}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.warnings.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
            Notes &amp; Cross-Checks ({item.warnings.length})
          </div>
          <ul className="space-y-1.5">
            {item.warnings.map((warning, idx) => (
              <li
                key={`${warning.code}-${idx}`}
                className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>{warning.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.isValid && item.issues.length === 0 && item.warnings.length === 0 && (
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          All MCA structural segments passed format validation.
        </div>
      )}
    </div>
  );
};
