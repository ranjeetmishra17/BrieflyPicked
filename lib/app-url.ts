/**
 * Returns the canonical public base URL for emailed links (candidate invites,
 * report shares, team invites). Never falls back to localhost in production.
 */
export function getAppBaseUrl(request?: Request): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/$/, "");
  const isProd = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";

  if (configured && !(isProd && configured.includes("localhost"))) {
    return configured;
  }

  const vercelProdUrl = (process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "").trim().replace(/\/$/, "");
  if (vercelProdUrl) {
    return vercelProdUrl.startsWith("http") ? vercelProdUrl : `https://${vercelProdUrl}`;
  }

  if (request) {
    const reqOrigin = new URL(request.url).origin.replace(/\/$/, "");
    if (!(isProd && reqOrigin.includes("localhost"))) {
      return reqOrigin;
    }
  }

  if (isProd) {
    console.error("[APP URL] NEXT_PUBLIC_APP_URL is unset or points to localhost in production.");
  }

  return configured || "http://localhost:3000";
}
