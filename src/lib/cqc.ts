// CQC (Care Quality Commission) helpers shared by registration, profile and
// directory pages. Keep in sync with the backend's src/app/helpers/cqc.ts.

export const ORGANIZATION_TYPES = [
  { value: "care_company", label: "Care Company", plural: "Care Companies", hint: "Home care / domiciliary care provider" },
  { value: "care_home", label: "Care Home", plural: "Care Homes", hint: "Residential care home" },
  { value: "nursing_home", label: "Nursing Home", plural: "Nursing Homes", hint: "Care home with nursing" },
] as const;

export type OrganizationType = (typeof ORGANIZATION_TYPES)[number]["value"];

export const organizationTypeLabel = (value?: string): string =>
  ORGANIZATION_TYPES.find((t) => t.value === value)?.label || "Care Company";

export const organizationTypePlural = (value?: string): string =>
  ORGANIZATION_TYPES.find((t) => t.value === value)?.plural || "Care Companies";

export const CQC_NUMBER_PATTERN = /^1-\d{6,12}$/;

export const CQC_NUMBER_HINT =
  "Format: 1-101234567 (the digit 1, a dash, then 6–12 digits).";

export const normalizeCqcNumber = (value?: string): string =>
  (value || "").replace(/\s+/g, "").trim();

export const isValidCqcNumber = (value?: string): boolean =>
  CQC_NUMBER_PATTERN.test(normalizeCqcNumber(value));

/** Official CQC search page for an ID (works for provider and location IDs). */
export const cqcPublicUrl = (cqcNumber: string): string =>
  `https://www.cqc.org.uk/search/all?query=${encodeURIComponent(normalizeCqcNumber(cqcNumber))}`;

export const CQC_FIND_NUMBER_URL = "https://www.cqc.org.uk/search";
