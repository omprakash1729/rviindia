// Pre-launch gate: until the launch moment every page request is answered with
// the countdown page. After it, requests pass straight through to the real site.
const LAUNCH = Date.parse("2026-12-30T09:25:00+05:30"); // Wed 30 Dec 2026, 9:25 am IST

export const config = {
  matcher: ["/((?!assets/|launch\.html|favicon\.ico).*)"],
};

export default function middleware(request) {
  if (Date.now() >= LAUNCH) return; // launched: serve the site as normal
  return new Response(null, {
    headers: {
      "x-middleware-rewrite": new URL("/launch.html", request.url).toString(),
      "cache-control": "no-store",
    },
  });
}
