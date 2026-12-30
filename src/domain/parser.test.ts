import { describe, it, expect } from 'vitest';
import { parseBatch, parseIdentifier } from './parser';

const REF_YEAR = 2026;

describe('parseIdentifier — valid CINs', () => {
  it('decodes Reliance Industries sample listed PLC CIN', () => {
    const res = parseIdentifier('L17110MH1973PLC019786', 1, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.entityType).toBe('COMPANY');
    expect(res.listingStatus).toBe('Listed');
    expect(res.stateCode).toBe('MH');
    expect(res.stateName).toBe('Maharashtra');
    expect(res.yearOfIncorporation).toBe(1973);
    expect(res.companyTypeCode).toBe('PLC');
    expect(res.companyTypeName).toBe('Public Limited Company');
    expect(res.nicCode).toBe('17110');
    expect(res.industrySector).toContain('textiles');
    expect(res.registrationNumber).toBe('019786');
    expect(res.issues).toHaveLength(0);
    expect(res.warnings).toHaveLength(0);
  });

  it('decodes unlisted Private Limited Company (PTC)', () => {
    const res = parseIdentifier('U72900DL2020PTC365412', 1, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.listingStatus).toBe('Unlisted');
    expect(res.stateName).toBe('Delhi');
    expect(res.yearOfIncorporation).toBe(2020);
    expect(res.companyTypeCode).toBe('PTC');
    expect(res.industrySector).toContain('Computer');
  });

  it.each([
    ['OPC', 'U74999MH2019OPC321456', 'One Person Company (Private)'],
    ['GOI', 'U40100DL1975GOI007966', 'Union Government Company'],
    ['SGC', 'U40109KA1999SGC025123', 'State Government Company'],
    ['NPL', 'U85300TN2018NPL123456', 'Not-for-Profit (Section 8) Company'],
    ['FTC', 'U72200KA2015FTC084111', 'Subsidiary of a Foreign Company'],
    ['GAP', 'U91110MH2005GAP154321', 'Public Company (Guarantee & Association)'],
    ['GAT', 'U91110MH2010GAT204321', 'Private Company (Guarantee & Association)'],
    ['ULL', 'U65990WB1998ULL087654', 'Public Unlimited Company'],
    ['ULT', 'U65990WB2001ULT097654', 'Private Unlimited Company'],
    ['FLC', 'L65910MH1995FLC091234', 'Financial Lease Company (Public)'],
  ])('supports company type %s', (code, cin, expectedName) => {
    const res = parseIdentifier(cin, 1, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.companyTypeCode).toBe(code);
    expect(res.companyTypeName).toBe(expectedName);
  });

  it.each([
    ['OR', 'Odisha', false],
    ['OD', 'Odisha', true],
    ['TG', 'Telangana', false],
    ['TS', 'Telangana', true],
    ['UR', 'Uttarakhand', false],
    ['UK', 'Uttarakhand', true],
    ['UA', 'Uttarakhand', true],
    ['CT', 'Chhattisgarh', false],
    ['CG', 'Chhattisgarh', true],
    ['LA', 'Ladakh', false],
  ])('accepts state code %s (%s) with alternate warning=%s', (code, name, isAlt) => {
    const res = parseIdentifier(`U72200${code}2021PTC123456`, 1, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.stateName).toBe(name);
    const hasAltWarning = res.warnings.some((w) => w.code === 'CIN_ALTERNATE_STATE_CODE');
    expect(hasAltWarning).toBe(isAlt);
  });

  it('normalizes whitespace, lowercase, quotes, and trailing commas with disclosure', () => {
    const res = parseIdentifier('  "u72900mh2022ptc123456", ', 3, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.lineNumber).toBe(3);
    expect(res.normalized).toBe('U72900MH2022PTC123456');
    expect(res.wasNormalized).toBe(true);
    expect(res.normalizationNotes.length).toBeGreaterThanOrEqual(3);
  });

  it('emits domain cross-check warnings for pre-2013 OPC, listed OPC, listed PTC, and pre-2014 TG/TS', () => {
    const pre2013Opc = parseIdentifier('U74999MH2010OPC123456', 1, REF_YEAR);
    expect(pre2013Opc.isValid).toBe(true);
    expect(pre2013Opc.warnings.some((w) => w.code === 'CIN_OPC_PRE_2013')).toBe(true);

    const listedOpc = parseIdentifier('L74999MH2020OPC123456', 1, REF_YEAR);
    expect(listedOpc.warnings.some((w) => w.code === 'CIN_LISTED_OPC')).toBe(true);

    const listedPtc = parseIdentifier('L74999MH2020PTC123456', 1, REF_YEAR);
    expect(listedPtc.warnings.some((w) => w.code === 'CIN_LISTED_PRIVATE')).toBe(true);

    const pre2014Ts = parseIdentifier('U72200TS2012PTC081234', 1, REF_YEAR);
    expect(pre2014Ts.warnings.some((w) => w.code === 'CIN_TELANGANA_PRE_2014')).toBe(true);
  });
});

describe('parseIdentifier — LLPINs', () => {
  it('decodes standard hyphenated LLPIN', () => {
    const res = parseIdentifier('AAA-1234', 1, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.entityType).toBe('LLP');
    expect(res.listingStatus).toBe('N/A');
    expect(res.stateName).toBeNull();
    expect(res.yearOfIncorporation).toBeNull();
    expect(res.wasNormalized).toBe(false);
    expect(res.warnings.some((w) => w.code === 'LLPIN_NO_ENCODED_META')).toBe(true);
  });

  it('normalizes missing-hyphen LLPIN (aab5678 → AAB-5678) and discloses it', () => {
    const res = parseIdentifier('aab5678', 1, REF_YEAR);
    expect(res.isValid).toBe(true);
    expect(res.entityType).toBe('LLP');
    expect(res.normalized).toBe('AAB-5678');
    expect(res.wasNormalized).toBe(true);
    expect(res.normalizationNotes.some((n) => n.includes('hyphen'))).toBe(true);
  });

  it('rejects all-zero LLPIN sequence AAA-0000 and AAA0000', () => {
    expect(parseIdentifier('AAA-0000', 1, REF_YEAR).isValid).toBe(false);
    expect(parseIdentifier('AAA0000', 1, REF_YEAR).isValid).toBe(false);
  });

  it.each(['AA-1234', 'AAA-123', 'AAA-12345', '123-4567', 'AAA-12A4', 'AA-BB-12'])(
    'rejects malformed LLPIN %s with specific diagnostics',
    (badLlpin) => {
      const res = parseIdentifier(badLlpin, 1, REF_YEAR);
      expect(res.isValid).toBe(false);
      expect(res.entityType).toBe('LLP');
      expect(res.issues.length).toBeGreaterThan(0);
    },
  );
});

describe('parseIdentifier — invalid CINs and special formats', () => {
  it('reports every invalid segment simultaneously in a completely corrupted CIN', () => {
    const res = parseIdentifier('X00000ZZ2099XYZ000000', 1, REF_YEAR);
    expect(res.isValid).toBe(false);
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('CIN_INVALID_LISTING');
    expect(codes).toContain('CIN_ZERO_NIC');
    expect(codes).toContain('CIN_UNKNOWN_STATE');
    expect(codes).toContain('CIN_YEAR_FUTURE');
    expect(codes).toContain('CIN_UNKNOWN_TYPE');
    expect(codes).toContain('CIN_ZERO_REG');
    expect(res.issues).toHaveLength(6);
  });

  it('flags non-numeric NIC, pre-1850 year, and non-numeric reg number', () => {
    const res = parseIdentifier('U72A00MH1849PTC12345B', 1, REF_YEAR);
    expect(res.isValid).toBe(false);
    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain('CIN_INVALID_NIC_FORMAT');
    expect(codes).toContain('CIN_YEAR_TOO_EARLY');
    expect(codes).toContain('CIN_INVALID_REG_FORMAT');
  });

  it('rejects 20-char and 22-char CINs with exact character difference', () => {
    const shortRes = parseIdentifier('U72900MH2020PTC12345', 1, REF_YEAR);
    expect(shortRes.isValid).toBe(false);
    expect(shortRes.issues[0].message).toContain('1 character too short');

    const longRes = parseIdentifier('U72900MH2020PTC1234567', 1, REF_YEAR);
    expect(longRes.isValid).toBe(false);
    expect(longRes.issues[0].message).toContain('1 character too long');
  });

  it('identifies Foreign Company/LLP Registration Numbers (FCRN/FLLPIN)', () => {
    const res = parseIdentifier('F01234', 1, REF_YEAR);
    expect(res.isValid).toBe(false);
    expect(res.entityLabel).toContain('FCRN');
    expect(res.issues[0].code).toBe('FOREIGN_ENTITY_FCRN');
  });

  it('flags internal spaces and illegal punctuation', () => {
    const spaceRes = parseIdentifier('L17110 MH 1973 PLC 019786', 1, REF_YEAR);
    expect(spaceRes.isValid).toBe(false);
    expect(spaceRes.issues.some((i) => i.code === 'CONTAINS_INTERNAL_WHITESPACE')).toBe(true);

    const symbolRes = parseIdentifier('U72900@H2020PTC123456', 1, REF_YEAR);
    expect(symbolRes.isValid).toBe(false);
    expect(symbolRes.issues.some((i) => i.code === 'CIN_INVALID_STATE_FORMAT')).toBe(true);
  });
});

describe('parseBatch', () => {
  it('handles empty input cleanly', () => {
    const { results, summary } = parseBatch('');
    expect(results).toHaveLength(0);
    expect(summary.totalLines).toBe(0);
    expect(summary.nonEmptyCount).toBe(0);
  });

  it('skips blank lines, preserves original line numbers, and detects duplicates after normalization', () => {
    const input = [
      '',
      'L17110MH1973PLC019786',
      '   ',
      'l17110mh1973plc019786',
      'aab5678',
      'AAB-5678',
      'X00000ZZ2099XYZ000000',
    ].join('\n');

    const { results, summary } = parseBatch(input, REF_YEAR);
    expect(results).toHaveLength(5);
    expect(results[0].lineNumber).toBe(2);
    expect(results[1].lineNumber).toBe(4);
    expect(results[1].isDuplicate).toBe(true);
    expect(results[1].firstSeenLine).toBe(2);
    expect(results[3].isDuplicate).toBe(true);
    expect(results[3].firstSeenLine).toBe(5);

    expect(summary.nonEmptyCount).toBe(5);
    expect(summary.validCount).toBe(4);
    expect(summary.invalidCount).toBe(1);
    expect(summary.companyCount).toBe(3);
    expect(summary.llpCount).toBe(2);
    expect(summary.duplicateCount).toBe(2);
  });

  it('processes 2,000 lines in under 200ms', () => {
    const lines = Array.from({ length: 2000 }, (_, i) =>
      i % 5 === 0
        ? `AAA-${String((i % 9998) + 1).padStart(4, '0')}`
        : `U72900MH2020PTC${String(i + 1).padStart(6, '0')}`,
    ).join('\n');

    const start = performance.now();
    const { results, summary } = parseBatch(lines, REF_YEAR);
    const elapsed = performance.now() - start;

    expect(results).toHaveLength(2000);
    expect(summary.validCount).toBe(2000);
    expect(elapsed).toBeLessThan(200);
  });
});
