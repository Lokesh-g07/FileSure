import type { DecodedIdentifier } from '../domain/types';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportResultsAsCsv(
  results: DecodedIdentifier[],
  filename = 'filesure-cin-results.csv',
): void {
  const headers = [
    'Line',
    'Raw Input',
    'Normalized',
    'Status',
    'Entity Type',
    'Listing Status',
    'State Code',
    'State Name',
    'Year of Incorporation',
    'Company Type Code',
    'Company Type',
    'NIC Code',
    'Industry Sector',
    'Duplicate',
    'Normalization Notes',
    'Errors',
    'Warnings',
  ];

  const rows = results.map((r) => [
    r.lineNumber,
    r.rawInput,
    r.normalized,
    r.isValid ? 'Valid' : 'Invalid',
    r.entityLabel,
    r.listingStatus,
    r.stateCode ?? '',
    r.stateName ?? '',
    r.yearOfIncorporation ?? '',
    r.companyTypeCode ?? '',
    r.companyTypeName ?? '',
    r.nicCode ?? '',
    r.industrySector ?? '',
    r.isDuplicate ? `Yes (same as line ${r.firstSeenLine})` : 'No',
    r.normalizationNotes.join('; '),
    r.issues.map((i) => `${i.segment}: ${i.message}`).join(' | '),
    r.warnings.map((w) => w.message).join(' | '),
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportResultsAsJson(
  results: DecodedIdentifier[],
  filename = 'filesure-cin-results.json',
): void {
  const payload = results.map((r) => ({
    lineNumber: r.lineNumber,
    rawInput: r.rawInput,
    normalized: r.normalized,
    wasNormalized: r.wasNormalized,
    normalizationNotes: r.normalizationNotes,
    isValid: r.isValid,
    entityType: r.entityType,
    entityLabel: r.entityLabel,
    listingStatus: r.listingStatus,
    stateCode: r.stateCode,
    stateName: r.stateName,
    yearOfIncorporation: r.yearOfIncorporation,
    companyTypeCode: r.companyTypeCode,
    companyTypeName: r.companyTypeName,
    nicCode: r.nicCode,
    industrySector: r.industrySector,
    registrationNumber: r.registrationNumber,
    isDuplicate: r.isDuplicate,
    firstSeenLine: r.firstSeenLine ?? null,
    issues: r.issues,
    warnings: r.warnings,
  }));

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerDownload(blob, filename);
}
