const CSRF_COOKIE_NAME = "edlegna_csrf";

function readCookie(name: string) {
  if (typeof document === "undefined") return "";
  return document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
    ?.split("=")
    .slice(1)
    .join("=") ?? "";
}

export function csrfFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const method = (init.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const token = readCookie(CSRF_COOKIE_NAME);
    if (token && !headers.has("x-csrf-token")) headers.set("x-csrf-token", decodeURIComponent(token));
  }
  return fetch(input, { ...init, headers, credentials: init.credentials ?? "same-origin" });
}
