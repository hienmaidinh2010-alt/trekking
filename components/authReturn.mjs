export function authReturn(origin, basePath = "") {
  return new URL(basePath.replace(/\/$/, "") + "/", origin).href;
}
