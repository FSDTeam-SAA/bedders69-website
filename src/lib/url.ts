// Website inputs accept what people naturally type ("mycare.co.uk",
// "www.mycare.co.uk") and we add "https://" ourselves.

/** "mycare.co.uk" -> "https://mycare.co.uk"; "" stays "". */
export const normalizeWebsite = (value?: string): string => {
  const v = (value || "").trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
};

/** True for empty input or something that looks like a domain/URL. */
export const isValidWebsite = (value?: string): boolean => {
  const v = (value || "").trim();
  if (!v) return true;
  try {
    const url = new URL(normalizeWebsite(v));
    return /^[^\s.]+(\.[^\s.]+)+$/.test(url.hostname);
  } catch {
    return false;
  }
};

/** For display: "https://www.mycare.co.uk/" -> "www.mycare.co.uk". */
export const displayWebsite = (value?: string): string =>
  (value || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");

export const WEBSITE_PLACEHOLDER = "e.g. www.yourcompany.co.uk";
