import {
  defaultMetadataProvider,
  type EntityMetadataProvider,
} from './metadataService';
import type {
  BatchParseResult,
  BatchSummary,
  CodeSegment,
  DecodedIdentifier,
  ListingStatus,
  ValidationIssue,
} from './types';

const MIN_INCORPORATION_YEAR = 1850;

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;
const LLPIN_STRICT_RE = /^([A-Z]{3})-(\d{4})$/;
const LLPIN_NO_HYPHEN_RE = /^([A-Z]{3})(\d{4})$/;
const FCRN_RE = /^F\d{5}$/;

function normalizeRawInput(rawLine: string): {
  normalized: string;
  wasNormalized: boolean;
  notes: string[];
} {
  const notes: string[] = [];
  let value = rawLine;

  if (ZERO_WIDTH_RE.test(value)) {
    value = value.replace(ZERO_WIDTH_RE, '');
    notes.push('Removed invisible zero-width characters');
  }

  const trimmed = value.trim();
  if (trimmed !== value) {
    notes.push('Trimmed leading/trailing whitespace');
    value = trimmed;
  }

  // Strip trailing CSV delimiters first so quoted CSV cells like "CIN", unwrap cleanly
  const strippedPunctuation = value.replace(/[,;]+$/, '');
  if (strippedPunctuation !== value) {
    value = strippedPunctuation.trim();
    notes.push('Removed trailing comma/semicolon delimiter');
  }

  // Strip accidental wrapping quotes
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    value = value.slice(1, -1).trim();
    notes.push('Removed wrapping quotes');
  }

  const upper = value.toUpperCase();
  if (upper !== value) {
    value = upper;
    notes.push('Converted to uppercase');
  }

  return {
    normalized: value,
    wasNormalized: value !== rawLine,
    notes,
  };
}

function buildLlpinResult(
  rawLine: string,
  lineNumber: number,
  normalized: string,
  normalizationNotes: string[],
  wasNormalized: boolean,
  prefix: string,
  sequence: string,
): DecodedIdentifier {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const isZeroSequence = sequence === '0000';
  if (isZeroSequence) {
    issues.push({
      segment: 'Sequence',
      position: '5–8',
      code: 'LLPIN_ZERO_SEQUENCE',
      message: 'LLPIN numeric sequence cannot be 0000.',
      severity: 'error',
    });
  }

  const segments: CodeSegment[] = [
    {
      label: 'Alpha Series',
      value: prefix,
      position: '1–3',
      status: 'valid',
      detail: '3-letter MCA allotment series',
    },
    {
      label: 'Sequence No.',
      value: sequence,
      position: '5–8',
      status: isZeroSequence ? 'invalid' : 'valid',
      detail: isZeroSequence
        ? 'Invalid all-zero sequence (0000)'
        : '4-digit unique LLP sequence number',
    },
  ];

  if (!isZeroSequence) {
    warnings.push({
      segment: 'Metadata',
      code: 'LLPIN_NO_ENCODED_META',
      message:
        'MCA LLPINs do not encode state, listing status, or incorporation year.',
      severity: 'warning',
    });
  }

  return {
    lineNumber,
    rawInput: rawLine,
    normalized,
    wasNormalized,
    normalizationNotes,
    isValid: issues.length === 0,
    entityType: 'LLP',
    entityLabel: 'LLP',
    listingStatus: 'N/A',
    stateCode: null,
    stateName: null,
    yearOfIncorporation: null,
    companyTypeCode: 'LLP',
    companyTypeName: 'Limited Liability Partnership (LLP)',
    nicCode: null,
    industrySector: null,
    registrationNumber: `${prefix}-${sequence}`,
    segments,
    issues,
    warnings,
    isDuplicate: false,
  };
}

function parseNearMissLlpin(
  rawLine: string,
  lineNumber: number,
  normalized: string,
  normalizationNotes: string[],
  wasNormalized: boolean,
): DecodedIdentifier | null {
  if (!normalized.includes('-') || normalized.length > 12) return null;

  const parts = normalized.split('-');
  const issues: ValidationIssue[] = [];
  const segments: CodeSegment[] = [];

  if (parts.length !== 2) {
    issues.push({
      segment: 'Format',
      code: 'LLPIN_EXTRA_HYPHENS',
      message: `Expected a single hyphen in LLPIN format AAA-1234, found ${parts.length - 1} hyphens.`,
      severity: 'error',
    });
  } else {
    const [prefix, suffix] = parts;
    const prefixValid = /^[A-Z]{3}$/.test(prefix);
    const suffixFormatValid = /^\d{4}$/.test(suffix);
    const suffixNonZero = suffix !== '0000';

    if (!prefixValid) {
      issues.push({
        segment: 'Alpha Series',
        position: 'before hyphen',
        code: 'LLPIN_INVALID_PREFIX',
        message: `Expected 3 letters before the hyphen (e.g., AAA), got "${prefix || '(empty)'}".`,
        severity: 'error',
      });
    }

    if (!suffixFormatValid) {
      issues.push({
        segment: 'Sequence No.',
        position: 'after hyphen',
        code: 'LLPIN_INVALID_SUFFIX',
        message: `Expected 4 digits after the hyphen (e.g., 1234), got "${suffix || '(empty)'}".`,
        severity: 'error',
      });
    } else if (!suffixNonZero) {
      issues.push({
        segment: 'Sequence No.',
        position: 'after hyphen',
        code: 'LLPIN_ZERO_SEQUENCE',
        message: 'LLPIN numeric sequence cannot be 0000.',
        severity: 'error',
      });
    }

    segments.push(
      {
        label: 'Alpha Series',
        value: prefix || '—',
        position: '1–3',
        status: prefixValid ? 'valid' : 'invalid',
        detail: prefixValid
          ? 'Valid 3-letter series'
          : 'Must be exactly 3 letters (A–Z)',
      },
      {
        label: 'Sequence No.',
        value: suffix || '—',
        position: '5–8',
        status: suffixFormatValid && suffixNonZero ? 'valid' : 'invalid',
        detail:
          suffixFormatValid && suffixNonZero
            ? 'Valid 4-digit sequence'
            : 'Must be 4 digits (0001–9999)',
      },
    );
  }

  return {
    lineNumber,
    rawInput: rawLine,
    normalized,
    wasNormalized,
    normalizationNotes,
    isValid: false,
    entityType: 'LLP',
    entityLabel: 'LLP (Invalid)',
    listingStatus: 'N/A',
    stateCode: null,
    stateName: null,
    yearOfIncorporation: null,
    companyTypeCode: null,
    companyTypeName: null,
    nicCode: null,
    industrySector: null,
    registrationNumber: null,
    segments,
    issues,
    warnings: [],
    isDuplicate: false,
  };
}

function parseCin(
  rawLine: string,
  lineNumber: number,
  normalized: string,
  normalizationNotes: string[],
  wasNormalized: boolean,
  currentYear: number,
  provider: EntityMetadataProvider,
): DecodedIdentifier {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const segments: CodeSegment[] = [];

  const listingChar = normalized.slice(0, 1);
  const nicCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const yearStr = normalized.slice(8, 12);
  const companyTypeCode = normalized.slice(12, 15);
  const regNo = normalized.slice(15, 21);

  // 1. Listing Status (Position 1)
  let listingStatus: ListingStatus = 'N/A';
  let listingValid = false;
  if (listingChar === 'L') {
    listingStatus = 'Listed';
    listingValid = true;
  } else if (listingChar === 'U') {
    listingStatus = 'Unlisted';
    listingValid = true;
  } else {
    issues.push({
      segment: 'Listing Status',
      position: '1',
      code: 'CIN_INVALID_LISTING',
      message: `Character 1 must be "L" (Listed) or "U" (Unlisted), found "${listingChar}".`,
      severity: 'error',
    });
  }
  segments.push({
    label: 'Listing',
    value: listingChar,
    position: '1',
    status: listingValid ? 'valid' : 'invalid',
    detail: listingValid
      ? `${listingStatus} company`
      : 'Must be "L" (Listed) or "U" (Unlisted)',
  });

  // 2. NIC Industry Code (Positions 2–6)
  const isNicDigits = /^\d{5}$/.test(nicCode);
  const isNicZero = nicCode === '00000';
  const nicValid = isNicDigits && !isNicZero;
  const industrySector = nicValid ? provider.getNicDivision(nicCode) : null;

  if (!isNicDigits) {
    issues.push({
      segment: 'Industry (NIC)',
      position: '2–6',
      code: 'CIN_INVALID_NIC_FORMAT',
      message: `Positions 2–6 must be 5 digits (NIC industry code), found "${nicCode}".`,
      severity: 'error',
    });
  } else if (isNicZero) {
    issues.push({
      segment: 'Industry (NIC)',
      position: '2–6',
      code: 'CIN_ZERO_NIC',
      message: 'Positions 2–6 (NIC industry code) cannot be 00000.',
      severity: 'error',
    });
  } else if (!industrySector) {
    warnings.push({
      segment: 'Industry (NIC)',
      position: '2–6',
      code: 'CIN_UNKNOWN_NIC_DIVISION',
      message: `NIC division "${nicCode.slice(0, 2)}" is not in the standard NIC-2004 division list.`,
      severity: 'warning',
    });
  }

  segments.push({
    label: 'Industry (NIC)',
    value: nicCode,
    position: '2–6',
    status: !nicValid ? 'invalid' : industrySector ? 'valid' : 'warning',
    detail: !nicValid
      ? 'Must be a 5-digit non-zero NIC code'
      : industrySector ?? `Unrecognized NIC-2004 division (${nicCode.slice(0, 2)})`,
  });

  // 3. State / UT Code (Positions 7–8)
  const stateInfo = /^[A-Z]{2}$/.test(stateCode)
    ? provider.getState(stateCode)
    : undefined;
  let stateValid = false;
  let stateStatus: CodeSegment['status'] = 'invalid';

  if (!/^[A-Z]{2}$/.test(stateCode)) {
    issues.push({
      segment: 'State Code',
      position: '7–8',
      code: 'CIN_INVALID_STATE_FORMAT',
      message: `Positions 7–8 must be a 2-letter Indian state/UT code, found "${stateCode}".`,
      severity: 'error',
    });
  } else if (!stateInfo) {
    issues.push({
      segment: 'State Code',
      position: '7–8',
      code: 'CIN_UNKNOWN_STATE',
      message: `Unknown MCA state/UT code "${stateCode}" at positions 7–8.`,
      severity: 'error',
    });
  } else {
    stateValid = true;
    if (stateInfo.alternateOf) {
      stateStatus = 'warning';
      warnings.push({
        segment: 'State Code',
        position: '7–8',
        code: 'CIN_ALTERNATE_STATE_CODE',
        message: `"${stateCode}" is an alternate/legacy MCA code for ${stateInfo.name} (canonical: "${stateInfo.alternateOf}").`,
        severity: 'warning',
      });
    } else {
      stateStatus = 'valid';
    }
  }

  segments.push({
    label: 'State / RoC',
    value: stateCode,
    position: '7–8',
    status: stateStatus,
    detail: stateInfo
      ? stateInfo.alternateOf
        ? `${stateInfo.name} (alternate of ${stateInfo.alternateOf})`
        : stateInfo.name
      : 'Unrecognized MCA state/UT code',
  });

  // 4. Incorporation Year (Positions 9–12)
  const isYearDigits = /^\d{4}$/.test(yearStr);
  let yearOfIncorporation: number | null = null;
  let yearValid = false;

  if (!isYearDigits) {
    issues.push({
      segment: 'Year',
      position: '9–12',
      code: 'CIN_INVALID_YEAR_FORMAT',
      message: `Positions 9–12 must be a 4-digit year, found "${yearStr}".`,
      severity: 'error',
    });
  } else {
    const parsedYear = Number(yearStr);
    yearOfIncorporation = parsedYear;
    if (parsedYear < MIN_INCORPORATION_YEAR) {
      issues.push({
        segment: 'Year',
        position: '9–12',
        code: 'CIN_YEAR_TOO_EARLY',
        message: `Incorporation year ${parsedYear} is earlier than ${MIN_INCORPORATION_YEAR}.`,
        severity: 'error',
      });
    } else if (parsedYear > currentYear) {
      issues.push({
        segment: 'Year',
        position: '9–12',
        code: 'CIN_YEAR_FUTURE',
        message: `Incorporation year ${parsedYear} is in the future (current year: ${currentYear}).`,
        severity: 'error',
      });
    } else {
      yearValid = true;
    }
  }

  segments.push({
    label: 'Year',
    value: yearStr,
    position: '9–12',
    status: yearValid ? 'valid' : 'invalid',
    detail: yearValid
      ? `Incorporated in ${yearStr}`
      : `Must be a valid year (${MIN_INCORPORATION_YEAR}–${currentYear})`,
  });

  // 5. Company Type / Ownership Code (Positions 13–15)
  const companyTypeInfo = /^[A-Z]{3}$/.test(companyTypeCode)
    ? provider.getCompanyType(companyTypeCode)
    : undefined;
  let typeValid = false;

  if (!/^[A-Z]{3}$/.test(companyTypeCode)) {
    issues.push({
      segment: 'Company Type',
      position: '13–15',
      code: 'CIN_INVALID_TYPE_FORMAT',
      message: `Positions 13–15 must be a 3-letter company type code, found "${companyTypeCode}".`,
      severity: 'error',
    });
  } else if (!companyTypeInfo) {
    issues.push({
      segment: 'Company Type',
      position: '13–15',
      code: 'CIN_UNKNOWN_TYPE',
      message: `Unknown MCA company type code "${companyTypeCode}" at positions 13–15 (expected PTC, PLC, OPC, GOI, SGC, FTC, NPL, etc.).`,
      severity: 'error',
    });
  } else {
    typeValid = true;
  }

  segments.push({
    label: 'Company Type',
    value: companyTypeCode,
    position: '13–15',
    status: typeValid ? 'valid' : 'invalid',
    detail: companyTypeInfo ? companyTypeInfo.name : 'Unknown MCA ownership code',
  });

  // 6. Registration Number (Positions 16–21)
  const isRegDigits = /^\d{6}$/.test(regNo);
  const isRegZero = regNo === '000000';
  const regValid = isRegDigits && !isRegZero;

  if (!isRegDigits) {
    issues.push({
      segment: 'Reg. Number',
      position: '16–21',
      code: 'CIN_INVALID_REG_FORMAT',
      message: `Positions 16–21 must be a 6-digit registration number, found "${regNo}".`,
      severity: 'error',
    });
  } else if (isRegZero) {
    issues.push({
      segment: 'Reg. Number',
      position: '16–21',
      code: 'CIN_ZERO_REG',
      message: 'Positions 16–21 (registration number) cannot be 000000.',
      severity: 'error',
    });
  }

  segments.push({
    label: 'Reg. No.',
    value: regNo,
    position: '16–21',
    status: regValid ? 'valid' : 'invalid',
    detail: regValid
      ? '6-digit RoC sequential registration number'
      : 'Must be 6 digits and non-zero',
  });

  // Domain cross-check warnings (non-fatal insights for CAs & lawyers)
  if (typeValid && yearValid && yearOfIncorporation !== null) {
    if (companyTypeCode === 'OPC' && yearOfIncorporation < 2013) {
      warnings.push({
        segment: 'Cross-Check',
        code: 'CIN_OPC_PRE_2013',
        message:
          'One Person Companies (OPC) were introduced under the Companies Act, 2013; verify incorporation year.',
        severity: 'warning',
      });
    }
    if (listingChar === 'L' && companyTypeCode === 'OPC') {
      warnings.push({
        segment: 'Cross-Check',
        code: 'CIN_LISTED_OPC',
        message: 'One Person Companies (OPC) cannot be equity-listed on stock exchanges.',
        severity: 'warning',
      });
    }
    if (listingChar === 'L' && companyTypeCode === 'PTC') {
      warnings.push({
        segment: 'Cross-Check',
        code: 'CIN_LISTED_PRIVATE',
        message:
          'Listed Private Company (PTC) — typically indicates debt securities listed under SEBI LODR.',
        severity: 'warning',
      });
    }
  }

  if (
    stateValid &&
    yearValid &&
    yearOfIncorporation !== null &&
    (stateCode === 'TG' || stateCode === 'TS') &&
    yearOfIncorporation < 2014
  ) {
    warnings.push({
      segment: 'Cross-Check',
      code: 'CIN_TELANGANA_PRE_2014',
      message:
        'Telangana was formed in 2014; earlier companies carry migrated RoC codes from Andhra Pradesh.',
      severity: 'warning',
    });
  }

  return {
    lineNumber,
    rawInput: rawLine,
    normalized,
    wasNormalized,
    normalizationNotes,
    isValid: issues.length === 0,
    entityType: 'COMPANY',
    entityLabel: 'Company',
    listingStatus,
    stateCode: /^[A-Z]{2}$/.test(stateCode) ? stateCode : null,
    stateName: stateInfo?.name ?? null,
    yearOfIncorporation,
    companyTypeCode: /^[A-Z]{3}$/.test(companyTypeCode) ? companyTypeCode : null,
    companyTypeName: companyTypeInfo?.name ?? null,
    nicCode: isNicDigits ? nicCode : null,
    industrySector,
    registrationNumber: isRegDigits ? regNo : null,
    segments,
    issues,
    warnings,
    isDuplicate: false,
  };
}

export function parseIdentifier(
  rawLine: string,
  lineNumber = 1,
  currentYear = new Date().getFullYear(),
  provider: EntityMetadataProvider = defaultMetadataProvider,
): DecodedIdentifier {
  const { normalized, wasNormalized, notes } = normalizeRawInput(rawLine);

  if (!normalized) {
    return {
      lineNumber,
      rawInput: rawLine,
      normalized: '',
      wasNormalized,
      normalizationNotes: notes,
      isValid: false,
      entityType: 'UNKNOWN',
      entityLabel: 'Empty',
      listingStatus: 'N/A',
      stateCode: null,
      stateName: null,
      yearOfIncorporation: null,
      companyTypeCode: null,
      companyTypeName: null,
      nicCode: null,
      industrySector: null,
      registrationNumber: null,
      segments: [],
      issues: [
        {
          segment: 'Input',
          code: 'EMPTY_INPUT',
          message: 'Input is empty.',
          severity: 'error',
        },
      ],
      warnings: [],
      isDuplicate: false,
    };
  }

  // 1. Standard hyphenated LLPIN: AAA-1234
  const llpinStrictMatch = LLPIN_STRICT_RE.exec(normalized);
  if (llpinStrictMatch) {
    return buildLlpinResult(
      rawLine,
      lineNumber,
      normalized,
      notes,
      wasNormalized,
      llpinStrictMatch[1],
      llpinStrictMatch[2],
    );
  }

  // 2. LLPIN without hyphen: AAA1234 -> normalize & disclose
  const llpinNoHyphenMatch = LLPIN_NO_HYPHEN_RE.exec(normalized);
  if (llpinNoHyphenMatch) {
    const formatted = `${llpinNoHyphenMatch[1]}-${llpinNoHyphenMatch[2]}`;
    notes.push(`Added standard hyphen (${normalized} → ${formatted})`);
    return buildLlpinResult(
      rawLine,
      lineNumber,
      formatted,
      notes,
      true,
      llpinNoHyphenMatch[1],
      llpinNoHyphenMatch[2],
    );
  }

  // 3. Foreign Company / Foreign LLP Registration Number (FCRN / FLLPIN): F01234
  if (FCRN_RE.test(normalized)) {
    return {
      lineNumber,
      rawInput: rawLine,
      normalized,
      wasNormalized,
      normalizationNotes: notes,
      isValid: false,
      entityType: 'UNKNOWN',
      entityLabel: 'Foreign Entity (FCRN / FLLPIN)',
      listingStatus: 'N/A',
      stateCode: null,
      stateName: null,
      yearOfIncorporation: null,
      companyTypeCode: null,
      companyTypeName: null,
      nicCode: null,
      industrySector: null,
      registrationNumber: normalized,
      segments: [
        {
          label: 'Prefix',
          value: 'F',
          position: '1',
          status: 'warning',
          detail: 'Foreign entity registration prefix',
        },
        {
          label: 'Sequence',
          value: normalized.slice(1),
          position: '2–6',
          status: 'warning',
          detail: '5-digit FCRN / FLLPIN sequence',
        },
      ],
      issues: [
        {
          segment: 'Format',
          code: 'FOREIGN_ENTITY_FCRN',
          message:
            'This matches a Foreign Company/LLP Registration Number (FCRN/FLLPIN), not an Indian 21-character CIN or LLPIN (AAA-1234).',
          severity: 'error',
        },
      ],
      warnings: [],
      isDuplicate: false,
    };
  }

  // 4. Exact 21-character CIN
  if (normalized.length === 21) {
    return parseCin(
      rawLine,
      lineNumber,
      normalized,
      notes,
      wasNormalized,
      currentYear,
      provider,
    );
  }

  // 5. Near-miss hyphenated LLPIN
  const nearMissLlpin = parseNearMissLlpin(
    rawLine,
    lineNumber,
    normalized,
    notes,
    wasNormalized,
  );
  if (nearMissLlpin) {
    return nearMissLlpin;
  }

  // 6. Unrecognized length or invalid characters
  const issues: ValidationIssue[] = [];
  if (/\s/.test(normalized)) {
    issues.push({
      segment: 'Characters',
      code: 'CONTAINS_INTERNAL_WHITESPACE',
      message:
        'Contains internal spaces or tabs. Remove spaces between characters (paste one identifier per line).',
      severity: 'error',
    });
  } else if (/[^A-Z0-9-]/.test(normalized)) {
    const badChars = Array.from(new Set(normalized.match(/[^A-Z0-9-]/g) ?? [])).join(
      ' ',
    );
    issues.push({
      segment: 'Characters',
      code: 'INVALID_CHARACTERS',
      message: `Contains unexpected symbol(s): ${badChars}. Only letters (A–Z), digits (0–9), and a hyphen for LLPIN are allowed.`,
      severity: 'error',
    });
  }

  const diffFromCin = normalized.length - 21;
  const lengthHint =
    normalized.length >= 15 && normalized.length <= 25
      ? diffFromCin < 0
        ? `(${Math.abs(diffFromCin)} character${Math.abs(diffFromCin) === 1 ? '' : 's'} too short for a 21-char CIN)`
        : `(${diffFromCin} character${diffFromCin === 1 ? '' : 's'} too long for a 21-char CIN)`
      : '(expected a 21-character CIN or an LLPIN like AAA-1234)';

  issues.push({
    segment: 'Length',
    code: 'INVALID_LENGTH',
    message: `Got ${normalized.length} character${normalized.length === 1 ? '' : 's'} ${lengthHint}.`,
    severity: 'error',
  });

  return {
    lineNumber,
    rawInput: rawLine,
    normalized,
    wasNormalized,
    normalizationNotes: notes,
    isValid: false,
    entityType: 'UNKNOWN',
    entityLabel: 'Unrecognized',
    listingStatus: 'N/A',
    stateCode: null,
    stateName: null,
    yearOfIncorporation: null,
    companyTypeCode: null,
    companyTypeName: null,
    nicCode: null,
    industrySector: null,
    registrationNumber: null,
    segments: [],
    issues,
    warnings: [],
    isDuplicate: false,
  };
}

export function parseBatch(
  input: string,
  currentYear = new Date().getFullYear(),
  provider: EntityMetadataProvider = defaultMetadataProvider,
): BatchParseResult {
  if (!input) {
    return {
      results: [],
      summary: {
        totalLines: 0,
        nonEmptyCount: 0,
        validCount: 0,
        invalidCount: 0,
        companyCount: 0,
        llpCount: 0,
        duplicateCount: 0,
        warningCount: 0,
      },
    };
  }

  const lines = input.split(/\r?\n/);
  const seen = new Map<string, number>();
  const results: DecodedIdentifier[] = [];

  let validCount = 0;
  let invalidCount = 0;
  let companyCount = 0;
  let llpCount = 0;
  let duplicateCount = 0;
  let warningCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (rawLine.replace(ZERO_WIDTH_RE, '').trim() === '') {
      continue;
    }

    const decoded = parseIdentifier(rawLine, i + 1, currentYear, provider);

    const prevLine = seen.get(decoded.normalized);
    if (prevLine !== undefined) {
      decoded.isDuplicate = true;
      decoded.firstSeenLine = prevLine;
      duplicateCount++;
    } else {
      seen.set(decoded.normalized, decoded.lineNumber);
    }

    if (decoded.isValid) {
      validCount++;
    } else {
      invalidCount++;
    }

    if (decoded.entityType === 'COMPANY') {
      companyCount++;
    } else if (decoded.entityType === 'LLP') {
      llpCount++;
    }

    if (decoded.warnings.length > 0) {
      warningCount++;
    }

    results.push(decoded);
  }

  const summary: BatchSummary = {
    totalLines: lines.length,
    nonEmptyCount: results.length,
    validCount,
    invalidCount,
    companyCount,
    llpCount,
    duplicateCount,
    warningCount,
  };

  return { results, summary };
}
