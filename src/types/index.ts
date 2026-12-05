// geo types
export interface District {
  id: string;
  name: string;
  stateId: string;
  population: number;
  area: number; // sq km
  density: number;
  literacyRate: number;
  sexRatio: number; // females 
  headquarters?: string;
  tier?: number;
  /**
   * True if this district contains the state/UT capital
   */
  isCapital?: boolean;
  /**
   * True if this district includes a metro city
   */
  isMetro?: boolean;
}

export interface State {
  id: string;
  name: string;
  code: string;
  capital: string;
  capitalDistrict?: string;
  region: "North" | "South" | "East" | "West" | "Central" | "Northeast";
  population: number;
  area: number; // sq km
  density: number; // per sq km
  literacyRate: number; // %
  sexRatio: number; // females per 1000 males
  gdp: number; // crores INR
  gdpYear?: string;
  gdpPerCapita: number; // INR per person
  hdi: number; // 0-1
  cities: City[];
  districts?: District[];
}

export type MetricKey = keyof Pick<State, "population" | "gdp" | "gdpPerCapita" | "literacyRate" | "hdi" | "density" | "sexRatio" | "area">;

export interface City {
  id: string;
  name: string;
  stateId: string;
  districtId?: string;
  population: number;
  area: number;
  isCapital: boolean;
  isMetro: boolean;
  tier: 1 | 1.5 | 2 | 2.5 | 3 | 4;
}

export interface Country {
  id: string;
  name: string;
  code: string;
  population: number;
  area: number;
  states: State[];
}

export type SchemeScope = "central" | "state" | "Union Territories";
export type SchemeStatus =
  | "active"
  | "closed"
  | "merged"
  | "replaced"
  | "renamed"
  | "discontinued";

export type SchemeCategory =
  | "education"
  | "healthcare"
  | "employment"
  | "agriculture"
  | "women-child"
  | "financial-inclusion"
  | "housing"
  | "social-security"
  | "msme"
  | "rural-development"
  | "urban-development"
  | "infrastructure"
  | "scholarships"
  | "senior-citizens"
  | "sc-st-obc"
  | "state-welfare";
export interface SchemeSource {
  title: string;
  url: string;
  accessed: string;
}
export interface SchemeEligibility {
  appliesTo: string;
  criteria: string;
}

export interface SchemeBenefit {
  summary: string;
  details?: string;
}

export interface SchemeApplicationStep {
  channel: string;
  steps: string;
  url?: string;
}

export interface Scheme {
  id: string;
  name: string;
  aliases?: string[];
  scope: SchemeScope;
  stateId?: string;
  government: string;
  ministry?: string;
  department?: string;
  launchDate?: string;
  launchYear?: number;
  categories: SchemeCategory[];
  objectives: string;
  targetBeneficiaries: string[];
  eligibility: SchemeEligibility[];
  benefits: SchemeBenefit[];
  application: SchemeApplicationStep[];
  officialUrls: string[];
  sources: SchemeSource[];
  status: SchemeStatus;
  statusNote?: string;
  renamedTo?: string;
  supersedes?: string[];
  supersededBy?: string[];
  lastUpdated: string;
  verified: boolean;
}
export interface SchemeSummary {
  id: string;
  name: string;
  aliases?: string[];
  scope: SchemeScope;
  stateId?: string;
  government: string;
  ministry?: string;
  categories: SchemeCategory[];
  launchYear?: number;
  status: SchemeStatus;
  officialUrl?: string;
  file: string;
}

export type SchemeText = Pick<Scheme, "name" | "government" | "ministry" | "objectives" | "statusNote" | "targetBeneficiaries" | "eligibility" | "benefits"> & {
  application: Omit<SchemeApplicationStep, "url">[];
};
