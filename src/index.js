/**
 * Cloudflare Worker reverse proxy for a Wed2c storefront.
 *
 * Only deploy this for domains/services that you own or are authorized to proxy.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Upstream Wed2c host and your custom host.
    const WED2C_HOST = env.WED2C_HOST || "handmade.wed2c.com";
    const CUSTOM_HOST = env.CUSTOM_HOST || "handmade.shopping.qzz.io";

    let targetUrl;

    // API and URL mapping.
    if (url.pathname === "/api/init") {
      // Hit the main route for the token.
      targetUrl = `https://${WED2C_HOST}/`;
    } else if (url.pathname === "/api/v1/add-to-cart") {
      targetUrl = `https://${WED2C_HOST}/api/v566/customer/cart/productAdd${url.search}`;
    } else {
      // Pass-through for /orderInfo, static assets, and all other paths.
      targetUrl = `https://${WED2C_HOST}${url.pathname}${url.search}`;
    }

    // Clone incoming headers for the upstream request.
    const upstreamHeaders = new Headers(request.headers);

    // Forward the original customer IP where available.
    const clientIP = request.headers.get("CF-Connecting-IP");
    if (clientIP) {
      upstreamHeaders.set("X-Forwarded-For", clientIP);
      upstreamHeaders.set("X-Real-IP", clientIP);
    }

    // Present the request as coming from your configured custom storefront host.
    upstreamHeaders.set("Host", CUSTOM_HOST);
    upstreamHeaders.set("Origin", `https://${CUSTOM_HOST}`);
    upstreamHeaders.set("Referer", `https://${CUSTOM_HOST}/`);

    const response = await fetch(targetUrl, {
      method: request.method,
      headers: upstreamHeaders,
      body: request.method !== "GET" && request.method !== "HEAD" ? request.body : undefined,
      redirect: "manual",
    });

    // Response header cleanup and cookie-domain rewrite.
    const responseHeaders = new Headers(response.headers);
    const setCookies = getSetCookies(response.headers);

    if (setCookies.length > 0) {
      responseHeaders.delete("Set-Cookie");

      for (const cookieStr of setCookies) {
        const updatedCookie = cookieStr.replace(
          /Domain=\.?wed2c\.com/gi,
          `Domain=${CUSTOM_HOST}`,
        );
        responseHeaders.append("Set-Cookie", updatedCookie);
      }
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  },
};

function getSetCookies(headers) {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }

  const cookieHeader = headers.get("Set-Cookie");
  if (!cookieHeader) return [];

  // Fallback for runtimes that do not expose Headers.getSetCookie().
  // Keeps commas inside Expires=... dates intact.
  return cookieHeader.split(/,(?=\s*[^;=]+=[^;]+)/g).map((cookie) => cookie.trim());
}
