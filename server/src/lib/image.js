// Images are transmitted as base64 data URLs. Only PNG/JPEG are accepted
// anywhere in the app — mirrors the client-side restriction so it can't be
// bypassed by calling the API directly.
const ALLOWED_IMAGE_RE = /^data:image\/(png|jpe?g);base64,/i;

// Returns true when `value` is empty (no image) or an allowed PNG/JPEG data URL.
export function isAllowedImage(value) {
  if (!value) return true; // empty means "no image" / removed
  return ALLOWED_IMAGE_RE.test(value);
}

export const IMAGE_ERROR = 'Yalnız PNG, JPG və ya JPEG şəkilləri qəbul edilir';
