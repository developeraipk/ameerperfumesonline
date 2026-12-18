const CLOUDINARY_HOST = "res.cloudinary.com";
const UPLOAD_MARKER = "/image/upload/";
const TRANSFORM_TOKEN_PATTERN =
  /^(?:f|q|w|h|c|g|e|dpr|ar|fl|b|t|r|o|bo|co|cs|dn|if|l|u|x|y|z|a|ac|af|br|dl|du|eo|fps|ki|pg|so|sp|vc|vs)_[^,/]+(?:,(?:f|q|w|h|c|g|e|dpr|ar|fl|b|t|r|o|bo|co|cs|dn|if|l|u|x|y|z|a|ac|af|br|dl|du|eo|fps|ki|pg|so|sp|vc|vs)_[^,/]+)*$/i;

/**
 * Adds on-the-fly Cloudinary optimization (`f_auto,q_auto,c_limit,w_<width>`)
 * to `res.cloudinary.com` image delivery URLs without modifying stored URLs
 * or affecting non-Cloudinary assets.
 */
export function optimizeCloudinaryUrl(
  url: string | undefined | null,
  width = 1200
): string {
  const trimmed = (url || "").trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }

  if (parsed.hostname.toLowerCase() !== CLOUDINARY_HOST) {
    return trimmed;
  }

  const markerIndex = parsed.pathname.indexOf(UPLOAD_MARKER);
  if (markerIndex === -1) {
    return trimmed;
  }

  // Keep vector assets untouched
  if (parsed.pathname.toLowerCase().endsWith(".svg")) {
    return trimmed;
  }

  const safeWidth = Number.isFinite(width)
    ? Math.max(64, Math.min(2400, Math.round(width)))
    : 1200;

  const afterMarker = parsed.pathname.slice(markerIndex + UPLOAD_MARKER.length);
  if (!afterMarker) {
    return trimmed;
  }

  const segments = afterMarker.split("/");
  const leadingTransforms: string[] = [];
  for (const segment of segments) {
    if (!segment) break;
    if (/^v\d+$/.test(segment)) break;
    if (TRANSFORM_TOKEN_PATTERN.test(segment)) {
      leadingTransforms.push(segment);
      continue;
    }
    break;
  }

  const transformTokens = leadingTransforms
    .flatMap((seg) => seg.split(","))
    .map((tok) => tok.trim().toLowerCase());

  const hasFormat = transformTokens.some((tok) => tok.startsWith("f_"));
  const hasQuality = transformTokens.some((tok) => tok.startsWith("q_"));
  const hasWidth = transformTokens.some((tok) => tok.startsWith("w_"));

  const paramsToAdd: string[] = [];
  if (!hasFormat) paramsToAdd.push("f_auto");
  if (!hasQuality) paramsToAdd.push("q_auto");
  if (!hasWidth) {
    paramsToAdd.push("c_limit", `w_${safeWidth}`);
  }

  if (paramsToAdd.length === 0) {
    return trimmed;
  }

  const insertAt = markerIndex + UPLOAD_MARKER.length;
  parsed.pathname =
    parsed.pathname.slice(0, insertAt) +
    `${paramsToAdd.join(",")}/` +
    parsed.pathname.slice(insertAt);

  return parsed.toString();
}
