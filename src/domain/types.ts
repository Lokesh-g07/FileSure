export type EntityKind = 'COMPANY' | 'LLP' | 'UNKNOWN';

export type ListingStatus = 'Listed' | 'Unlisted' | 'N/A';

export type SegmentStatus = 'valid' | 'invalid' | 'warning';

export interface CodeSegment {
  label: string;
  value: string;
  position: string;
  status: SegmentStatus;
  detail: string;
}

export interface ValidationIssue {
  segment: string;
  position?: string;
  code: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface DecodedIdentifier {
  lineNumber: number;
  rawInput: string;
  normalized: string;
  wasNormalized: boolean;
  normalizationNotes: string[];
  isValid: boolean;
  entityType: EntityKind;
  entityLabel: string;
  listingStatus: ListingStatus;
  stateCode: string | null;
  stateName: string | null;
  yearOfIncorporation: number | null;
  companyTypeCode: string | null;
  companyTypeName: string | null;
  nicCode: string | null;
  industrySector: string | null;
  registrationNumber: string | null;
  segments: CodeSegment[];
  issues: ValidationIssue[];
  warnings: ValidationIssue[];
  isDuplicate: boolean;
  firstSeenLine?: number;
}

export interface BatchSummary {
  totalLines: number;
  nonEmptyCount: number;
  validCount: number;
  invalidCount: number;
  companyCount: number;
  llpCount: number;
  duplicateCount: number;
  warningCount: number;
}

export interface BatchParseResult {
  results: DecodedIdentifier[];
  summary: BatchSummary;
}
