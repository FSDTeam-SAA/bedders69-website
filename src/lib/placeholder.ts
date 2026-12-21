// Neutral placeholders used when a record has no photo of its own.
// They show the person's initials (or "No image") instead of a stock photo of
// someone else, so nothing on the page pretends to be real when it is not.

const svgDataUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const escapeXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const initialsOf = (name?: string): string => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
};

/** Square avatar with initials, e.g. for a carer without a profile picture. */
export const initialsAvatar = (name?: string): string =>
  svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">` +
      `<rect width="240" height="240" fill="#E5F2FC"/>` +
      `<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial, sans-serif" font-size="88" font-weight="700" fill="#2B6EA6">${escapeXml(
        initialsOf(name)
      )}</text></svg>`
  );

/** Plain "No image" tile, e.g. for a product without photos. */
export const NO_IMAGE_PLACEHOLDER = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">` +
    `<rect width="600" height="450" fill="#F1F5F9"/>` +
    `<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" fill="#94A3B8">No image available</text></svg>`
);
