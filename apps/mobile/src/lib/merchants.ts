/** The server treats two names as one merchant when they only differ by case or spaces. */
export function isSameName(a: string, b: string) {
  return normalize(a) === normalize(b);
}

function normalize(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}
