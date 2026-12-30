import React, { useRef } from 'react';
import { FileUp, Lock, Sparkles, Trash2 } from 'lucide-react';
import { SAMPLE_BATCH_TEXT } from '../domain/samples';

interface InputPanelProps {
  value: string;
  onChange: (value: string) => void;
  nonEmptyCount: number;
  isLargeBatch: boolean;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  value,
  onChange,
  nonEmptyCount,
  isLargeBatch,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onChange(content);
    };
    reader.readAsText(file);
    // Reset input so uploading the same file again triggers onChange
    event.target.value = '';
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <label
            htmlFor="cin-input"
            className="text-sm font-semibold text-slate-900 sm:text-base"
          >
            Paste CINs and LLPINs
          </label>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            One identifier per line. Handles mixed case, extra spaces, trailing commas, blanks, and large batches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(SAMPLE_BATCH_TEXT)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-purple-700 active:scale-[0.99] sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load Sample Batch
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,text/plain,text/csv"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:text-sm"
          >
            <FileUp className="h-3.5 w-3.5 text-slate-500" />
            Upload .txt / .csv
          </button>

          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:text-sm"
              aria-label="Clear input"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <textarea
          id="cin-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          placeholder={`L17110MH1973PLC019786\nU72900DL2020PTC365412\nAAA-1234\naab5678`}
          rows={6}
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 font-mono text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-500/10"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-emerald-600" />
          <span>Processed locally in your browser — nothing leaves your device.</span>
        </div>

        <div className="flex items-center gap-3">
          {isLargeBatch && (
            <span className="rounded-full bg-purple-50 px-2 py-0.5 font-medium text-purple-700">
              Large batch mode
            </span>
          )}
          <span className="font-medium tabular-nums text-slate-600">
            {nonEmptyCount.toLocaleString()} {nonEmptyCount === 1 ? 'identifier' : 'identifiers'} detected
          </span>
        </div>
      </div>
    </section>
  );
};
