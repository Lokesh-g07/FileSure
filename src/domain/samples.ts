/**
 * Curated sample batch showcasing valid CINs, LLPINs, normalization edge cases,
 * legacy state codes, foreign entity FCRNs, duplicates, and multi-error invalid inputs.
 */
export const SAMPLE_BATCH_TEXT = [
  'L17110MH1973PLC019786',
  'L85110KA1981PLC013115',
  'U72900DL2020PTC365412',
  '  u74999mh2019opc321456, ',
  'U40100DL1975GOI007966',
  'U85300TN2018NPL123456',
  'U72200TS2012PTC081234',
  'AAA-1234',
  'aab5678',
  'L17110MH1973PLC019786',
  'F01234',
  'X00000ZZ2099XYZ000000',
  'AA-123',
  'U72900MH2020PTC12345',
].join('\n');

export const SAMPLE_CIN_DEMO = 'L17110MH1973PLC019786';
export const SAMPLE_LLPIN_DEMO = 'AAA-1234';
