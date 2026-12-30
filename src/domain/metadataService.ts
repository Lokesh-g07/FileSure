import { MCA_STATES, type StateCodeInfo } from './reference/states';
import { MCA_COMPANY_TYPES, type CompanyTypeInfo } from './reference/companyTypes';
import { NIC_DIVISIONS } from './reference/nicDivisions';

/**
 * Clean seam for entity metadata lookups.
 * Today backed by static official MCA reference tables; can be swapped or extended
 * with an async live FileSure / MCA Master Data API provider without touching the parser or UI.
 */
export interface EntityMetadataProvider {
  getState(code: string): StateCodeInfo | undefined;
  getCompanyType(code: string): CompanyTypeInfo | undefined;
  getNicDivision(fiveDigitCode: string): string | null;
}

export class LocalReferenceMetadataProvider implements EntityMetadataProvider {
  getState(code: string): StateCodeInfo | undefined {
    return MCA_STATES[code];
  }

  getCompanyType(code: string): CompanyTypeInfo | undefined {
    return MCA_COMPANY_TYPES[code];
  }

  getNicDivision(fiveDigitCode: string): string | null {
    if (!/^\d{5}$/.test(fiveDigitCode)) return null;
    const division = fiveDigitCode.slice(0, 2);
    return NIC_DIVISIONS[division] ?? null;
  }
}

export const defaultMetadataProvider: EntityMetadataProvider =
  new LocalReferenceMetadataProvider();
