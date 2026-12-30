export interface StateCodeInfo {
  name: string;
  /** Set when this code is a legacy or alternate MCA RoC code for a canonical code */
  alternateOf?: string;
}

/**
 * Official MCA Indian State & Union Territory RoC codes used in positions 7–8 of a CIN.
 * Includes legacy and alternate codes encountered in historical filings.
 */
export const MCA_STATES: Record<string, StateCodeInfo> = {
  AN: { name: 'Andaman and Nicobar Islands' },
  AP: { name: 'Andhra Pradesh' },
  AR: { name: 'Arunachal Pradesh' },
  AS: { name: 'Assam' },
  BR: { name: 'Bihar' },
  CH: { name: 'Chandigarh' },
  CT: { name: 'Chhattisgarh' },
  CG: { name: 'Chhattisgarh', alternateOf: 'CT' },
  DD: { name: 'Daman and Diu' },
  DL: { name: 'Delhi' },
  DN: { name: 'Dadra and Nagar Haveli' },
  GA: { name: 'Goa' },
  GJ: { name: 'Gujarat' },
  HP: { name: 'Himachal Pradesh' },
  HR: { name: 'Haryana' },
  JH: { name: 'Jharkhand' },
  JK: { name: 'Jammu and Kashmir' },
  KA: { name: 'Karnataka' },
  KL: { name: 'Kerala' },
  LA: { name: 'Ladakh' },
  LD: { name: 'Lakshadweep' },
  MH: { name: 'Maharashtra' },
  ML: { name: 'Meghalaya' },
  MN: { name: 'Manipur' },
  MP: { name: 'Madhya Pradesh' },
  MZ: { name: 'Mizoram' },
  NL: { name: 'Nagaland' },
  OR: { name: 'Odisha' },
  OD: { name: 'Odisha', alternateOf: 'OR' },
  PB: { name: 'Punjab' },
  PY: { name: 'Puducherry' },
  RJ: { name: 'Rajasthan' },
  SK: { name: 'Sikkim' },
  TG: { name: 'Telangana' },
  TS: { name: 'Telangana', alternateOf: 'TG' },
  TN: { name: 'Tamil Nadu' },
  TR: { name: 'Tripura' },
  UP: { name: 'Uttar Pradesh' },
  UR: { name: 'Uttarakhand' },
  UK: { name: 'Uttarakhand', alternateOf: 'UR' },
  UA: { name: 'Uttarakhand', alternateOf: 'UR' },
  WB: { name: 'West Bengal' },
};
