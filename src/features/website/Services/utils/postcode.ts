// UK full postcode ("B61 8ES") or outward code ("B61").
const FULL_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const OUTWARD_CODE = /^[A-Z]{1,2}\d[A-Z\d]?$/i;

export const looksLikeUkPostcode = (value?: string | null): boolean => {
  const v = value?.trim();
  return Boolean(v) && (FULL_POSTCODE.test(v as string) || OUTWARD_CODE.test(v as string));
};

export const formatMiles = (miles: number): string =>
  miles < 0.1 ? "Less than 0.1 miles away" : `${miles.toFixed(1)} miles away`;
