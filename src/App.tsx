import { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { SummaryBar, type FilterKey } from './components/SummaryBar';
import { ResultsView } from './components/ResultsView';
import { parseBatch } from './domain/parser';

export function App() {
  const [rawInput, setRawInput] = useState('');
  const [debouncedInput, setDebouncedInput] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showReference, setShowReference] = useState(false);

  const lineCountEstimate = useMemo(
    () => (rawInput ? rawInput.split('\n').length : 0),
    [rawInput],
  );
  const isLargeBatch = lineCountEstimate > 500;

  // Instant feedback for normal inputs; light debounce only for very large pastes
  useEffect(() => {
    if (!isLargeBatch) {
      setDebouncedInput(rawInput);
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedInput(rawInput);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [rawInput, isLargeBatch]);

  const { results, summary } = useMemo(
    () => parseBatch(debouncedInput),
    [debouncedInput],
  );

  const filteredResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return results.filter((item) => {
      if (activeFilter === 'VALID' && !item.isValid) return false;
      if (activeFilter === 'INVALID' && item.isValid) return false;
      if (activeFilter === 'COMPANY' && item.entityType !== 'COMPANY') return false;
      if (activeFilter === 'LLP' && item.entityType !== 'LLP') return false;

      if (!query) return true;

      const haystack = [
        item.normalized,
        item.rawInput,
        item.entityLabel,
        item.listingStatus,
        item.stateCode ?? '',
        item.stateName ?? '',
        item.yearOfIncorporation ? String(item.yearOfIncorporation) : '',
        item.companyTypeCode ?? '',
        item.companyTypeName ?? '',
        item.industrySector ?? '',
        ...item.issues.map((i) => i.message),
        ...item.warnings.map((w) => w.message),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [results, activeFilter, searchQuery]);

  const handleLoadSample = (sample: string) => {
    setRawInput(sample);
    setActiveFilter('ALL');
    setSearchQuery('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        showReference={showReference}
        onToggleReference={() => setShowReference((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Decode Indian CINs &amp; LLPINs in seconds
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
            Paste one or many MCA identifiers to verify structure, pinpoint exact errors, and extract entity type, listing status, state, incorporation year, and industry sector.
          </p>
        </div>

        <InputPanel
          value={rawInput}
          onChange={setRawInput}
          nonEmptyCount={summary.nonEmptyCount}
          isLargeBatch={isLargeBatch}
        />

        {summary.nonEmptyCount > 0 && (
          <SummaryBar
            summary={summary}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filteredResults={filteredResults}
          />
        )}

        <ResultsView
          hasInput={summary.nonEmptyCount > 0}
          results={filteredResults}
          totalBeforeFilter={summary.nonEmptyCount}
          onLoadSample={handleLoadSample}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>
            Validates MCA 21-character CIN and LLPIN formats locally using official state, ownership, and NIC-2004 division tables.
          </p>
          <p className="text-slate-400">
            Format validation only — does not verify live MCA filing status.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
