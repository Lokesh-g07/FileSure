export interface CompanyTypeInfo {
  name: string;
  shortLabel: string;
  description: string;
}

/**
 * Official MCA 3-letter Company Ownership / Type codes used in positions 13–15 of a CIN.
 */
export const MCA_COMPANY_TYPES: Record<string, CompanyTypeInfo> = {
  PTC: {
    name: 'Private Limited Company',
    shortLabel: 'Private',
    description: 'Non-government company limited by shares with restricted share transfer.',
  },
  PLC: {
    name: 'Public Limited Company',
    shortLabel: 'Public',
    description: 'Non-government company limited by shares eligible to invite public capital.',
  },
  OPC: {
    name: 'One Person Company (Private)',
    shortLabel: 'One Person',
    description: 'Single-shareholder private company introduced under the Companies Act, 2013.',
  },
  GOI: {
    name: 'Union Government Company',
    shortLabel: 'Union Govt.',
    description: 'Company with 51%+ paid-up capital held by the Central Government (Govt. of India).',
  },
  SGC: {
    name: 'State Government Company',
    shortLabel: 'State Govt.',
    description: 'Company with 51%+ paid-up capital held by one or more State Governments.',
  },
  FTC: {
    name: 'Subsidiary of a Foreign Company',
    shortLabel: 'Foreign Sub.',
    description: 'Indian-incorporated company that is a subsidiary of a foreign body corporate.',
  },
  NPL: {
    name: 'Not-for-Profit (Section 8) Company',
    shortLabel: 'Section 8',
    description: 'Non-profit company licensed under Section 8 (formerly Section 25).',
  },
  GAP: {
    name: 'Public Company (Guarantee & Association)',
    shortLabel: 'Public Guarantee',
    description: 'Public company limited by guarantee or association.',
  },
  GAT: {
    name: 'Private Company (Guarantee & Association)',
    shortLabel: 'Private Guarantee',
    description: 'Private company limited by guarantee or association.',
  },
  ULL: {
    name: 'Public Unlimited Company',
    shortLabel: 'Public Unlimited',
    description: 'Public company with unlimited member liability.',
  },
  ULT: {
    name: 'Private Unlimited Company',
    shortLabel: 'Private Unlimited',
    description: 'Private company with unlimited member liability.',
  },
  FLC: {
    name: 'Financial Lease Company (Public)',
    shortLabel: 'Financial Lease',
    description: 'Public company registered under the financial lease classification.',
  },
};
