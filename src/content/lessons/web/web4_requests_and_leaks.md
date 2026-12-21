@@lesson web4 How Requests Fire & What Leaks
@@concepts network, cors, referrer, geo

@@objectives
- Trace the request pipeline (DNS, preconnect, redirect, CORS preflight, fetch/XHR, beacon) and identify every interception point a CMP can use.
- Identify leaks that survive blocking — Referer, DNS, preconnect, and fire-and-forget pings — and close them with CSP and request gating.
- Parse CSP directives and decide which origins a consent-gated request lifecycle may call.

@@text
Consent engineering is network engineering. Every "blocked tracker" is ultimately a request that never leaves the browser — and every leak is a request that did. This lesson maps the request pipeline you will manipulate.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. The pipeline, and where you can intercept.** Interception point #1 (never create the request) beats everything downstream:

```javascript
const stages = ["DNS", "TCP/TLS", "request + metadata", "response", "execute", "script fires more requests"];
console.log(stages.map((s, i) => `${i + 1}. ${s}`).join("\n"));
console.log("type=text/plain stops it at stage 1 — nothing fires, nothing fingerprints.");
```

**2. Parse a CSP header** — the server-side allowlist that makes blocking enforceable:

```javascript
const csp = "default-src 'self'; script-src 'self' https://analytics.example; connect-src 'self'";
const directives = Object.fromEntries(
  csp.split(";").map((d) => d.trim()).filter(Boolean).map((d) => {
    const [name, ...srcs] = d.split(/\s+/);
    return [name, srcs];
  })
);
console.log("script-src allows:", directives["script-src"].join(", "));
console.log("is analytics.example allowed?", directives["script-src"].includes("https://analytics.example"));
```

**3. The referrer leak.** Every request you *do* send tells the receiver where you came from — query string and all:

```javascript
const url = "https://shopdemo.example/checkout?uid=user-777";
console.log("Referer the tracker receives:", url);
console.log("Referrer-Policy: strict-origin would send only https://shopdemo.example/");
```

**4. CORS preflight is not a second hit.** A non-simple cross-origin fetch triggers OPTIONS first — auditors must attribute both lines to one logical request:

```javascript
const networkLog = ["OPTIONS https://tracker.example/api", "POST https://tracker.example/api"];
const logical = new Set(networkLog.map((l) => l.split(" ").slice(1).join(" ")));
console.log("logical requests:", [...logical].length, "(two log lines, one hit)");
```

**5. Preconnect warms up your "blocked" trackers.** Audit the `<head>` — a hint opens the connection before any consent:

```javascript
const head = `<link rel="preconnect" href="https://analytics.example">`;
console.log("this opens DNS/TLS to analytics.example before consent — remove it for blocked domains.");
```

**6. The EU-mode sequence your audit checks.** Zero non-essential requests until the click:

```javascript
const requests = [];
const consent = { marketing: false };
const fire = (domain) => { if (consent.marketing) requests.push(domain); };
fire("connect.facebook.net"); // pre-consent: nothing
console.log("pre-consent requests:", requests.length);
consent.marketing = true;
fire("connect.facebook.net"); // post-consent: now it fires
console.log("post-consent requests:", requests);
```

## The request pipeline (and every interception point)

When a page loads `<script src="https://analytics.example/lib.js">`, the browser: resolves DNS → opens TCP/TLS → sends the request **with metadata** → receives the response → executes the script → *that script* fires more requests (beacons, XHR/fetch, pixels). Interception points, in order of power:

1. **Never create the request** — don't execute the script (`type="text/plain"`, remove the node, CSP). Strongest: nothing fires, nothing fingerprints.
2. **CSP (`Content-Security-Policy`)** — the server can refuse connections to domains you didn't allow (`script-src`, `connect-src`). A report-only CSP is the auditor's friend: violations log without blocking.
3. **Service worker interception** — a SW can swallow/modify requests, but SWs themselves are storage and outlive expectations.
4. **Browser extensions / tracker blockers** — not under your control; never rely on them for compliance claims.

## What leaks even when you "block" things

- **The referrer** — every request you *do* send carries `Referer` (or a truncated `Sec-GPC`-era variant via `Referrer-Policy`). A pixel to `collect.example/p?u=` leaks the full URL including query-string user IDs.
- **The IP** — any request to a third party exposes the visitor's IP to that party. GDPR treats IP as personal data; geo-IP is how "region switching" works in the real world (and why your banner must decide regime from IP, not from the user's honesty).
- **Timing & DNS side channels** — whether a domain resolved/blocked changes timing; sophisticated fingerprinters use this.
- **Preconnect/prefetch hints** — `<link rel="preconnect">` opens connections *before* consent; a "blocked" tracker can still be warmed up. Audit your `<head>`.
- **CORS preflight** — a cross-origin `fetch` with custom headers triggers an OPTIONS request first. In the Network tab this looks like a *second* request to the tracker — auditors must not double-count.

## Reading the Network tab like a professional

The skills that make you dangerous in an audit:

- **Filter syntax**: `domain:` examples.com, `-domain:` to exclude, `mime-type:`, `status-code:`, method filters.
- **Initiator column** — click any request to see *which script* created it. This is how you attribute a beacon to a tag manager, and how you prove "marketing pixel fired before consent" in an audit report.
- **Blocking reasons**: `(blocked:tracker)`, `(canceled)`, CSP violations in the console — each tells you *which layer* stopped the request.
- **Preserve log** — keep entries across navigations so consent-gated flows can be traced end-to-end.

## The consent-gated request lifecycle

A correct CMP produces this exact sequence in EU mode: page load → **zero** requests to non-essential domains (verify in Network tab) → user opts in → *only then* do analytics/marketing domains appear. If a single request to a marketing domain appears before the click, the audit log must flag it — that is the automated check your Lab 3 and Lab 6 exercises simulate.

@@quiz
Which action provides the strongest guarantee that a marketing script never fires before consent?
* Never let the script execute (type="text/plain" / remove the node) until consent exists
- Set SameSite=Strict on its cookies
- Block its cookies with an extension
- Add it to the robots.txt
? Cookie-level controls still let the script run, fingerprint, and beacon. Only non-execution guarantees silence.

@@quiz
You see an OPTIONS request to a tracker's API right before the actual POST in the Network tab. What is it?
* A CORS preflight — the browser checking permissions before the real request; not a second tracking hit
- The tracker retrying a failed request
- A service worker heartbeat
- A CSP violation report
? Non-simple cross-origin requests trigger a preflight OPTIONS first. Auditors should attribute both to one logical request.

@@quiz
Which leak survives even when every tracker request is perfectly blocked?
* The visitor's IP is still exposed to any third party you DO call (and referrer/UA on your own requests)
- Nothing leaks, blocked means silent
- IP addresses are never personal data
- Referrer-Policy cannot be set
? Blocking trackers stops *their* requests, but your own page still talks to your servers (and any allowed ones) — IP/UA/referrer metadata travels with real requests.

@@drill
Write the CSP directive value that allows scripts only from self and https://analytics.example, and connections only to self.
= default-src 'self'; script-src 'self' https://analytics.example; connect-src 'self'
= script-src 'self' https://analytics.example; connect-src 'self'; default-src 'self'
? Order of directives doesn't matter; both script-src and connect-src must be present, 'self' quoted.

@@flashcards
initiator column :: DevTools Network — shows which script created a request; attribution gold
CSP :: server-enforced allowlist of script/connect sources; report-only mode is the auditor's friend
preflight (OPTIONS) :: CORS permission check before a non-simple cross-origin request
Referer leak :: every request you send tells the receiver where you came from
preconnect leak :: link rel=preconnect warms connections before consent
IP as personal data :: GDPR treats IP addresses as personal data — geo-IP drives region logic
blocked:tracker :: Chromium's block reason when a tracker classifier stops a request
preserve log :: keeps Network entries across navigations for end-to-end consent tracing

@@exercise Warm-up: Get a URL's origin
Write `originOf(url)` that returns just the origin (scheme + host + port) of a URL string. CSP rules compare origins, not full URLs — this one-liner is the foundation of the capstone.
@@starter
function originOf(url) {
  throw new Error("TODO: implement originOf");
}
@@tests
check(originOf("https://analytics.example/lib.js"), "https://analytics.example", "origin strips the path");
check(originOf("https://shopdemo.example:8443/cart?id=1"), "https://shopdemo.example:8443", "origin keeps a non-default port");
check(originOf("http://localhost:5199/x"), "http://localhost:5199", "scheme is part of the origin");
@@hint
`new URL(url).origin` is literally the whole job — but know WHY origin (not host) is the right unit: it includes scheme and port.
@@solution
function originOf(url) {
  return new URL(url).origin;
}
@@exercise Warm-up: Parse CSP directives
Write `parseDirectives(csp)` that takes a CSP string like `"default-src 'self'; script-src 'self' https://analytics.example"` and returns an object mapping each directive name to its space-separated sources: `{ "default-src": ["'self'"], "script-src": ["'self'", "https://analytics.example"] }`.
@@starter
function parseDirectives(csp) {
  throw new Error("TODO: implement parseDirectives");
}
@@tests
const d = parseDirectives("default-src 'self'; script-src 'self' https://analytics.example");
check(d["default-src"], ["'self'"], "default-src parsed");
check(d["script-src"], ["'self'", "https://analytics.example"], "script-src parsed");
check(parseDirectives("connect-src 'none'")["connect-src"], ["'none'"], "single directive works");
@@hint
Split on `;`, then split each part on whitespace: the first token is the directive name, the rest are its sources.
@@solution
function parseDirectives(csp) {
  const out = {};
  for (const part of csp.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length) out[tokens[0]] = tokens.slice(1);
  }
  return out;
}
@@exercise Write a CSP allowlist checker
Write `cspAllows(directiveValue, requestUrl)` that returns `true` only when `requestUrl` is permitted by a CSP string like `"default-src 'self'; script-src 'self' https://analytics.example"`. Rules: a request is allowed if its origin exactly matches an entry in the relevant directive (script-src for script loads — treat all requests here as script-src for simplicity), or matches `default-src` when no specific directive exists, or matches `'self'` when the URL origin equals `"https://shopdemo.example"`. Assume single-space-separated entries, origins may include paths but compare origin only.
@@starter
function cspAllows(directiveValue, requestUrl) {
  throw new Error("TODO: implement cspAllows");
}
@@tests
const csp = "default-src 'self'; script-src 'self' https://analytics.example";
check(cspAllows(csp, "https://analytics.example/lib.js"), true, "explicit allow");
check(cspAllows(csp, "https://shopdemo.example/app.js"), true, "'self' allow");
check(cspAllows(csp, "https://evil.example/x.js"), false, "not allowed");
const csp2 = "default-src 'self'";
check(csp2 && cspAllows(csp2, "https://other.example/x.js"), false, "default-src only blocks others");
check(cspAllows(csp2, "https://shopdemo.example/x.js"), true, "default-src 'self' allows self");
@@hint
Parse directives into a map, then check script-src first, falling back to default-src. Compare origins with `new URL(url).origin`.
@@solution
function cspAllows(directiveValue, requestUrl) {
  const directives = {};
  for (const part of directiveValue.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length) directives[tokens[0]] = tokens.slice(1);
  }
  const origin = new URL(requestUrl).origin;
  const list = directives["script-src"] || directives["default-src"] || [];
  return list.some((entry) => {
    if (entry === "'self'") return origin === "https://shopdemo.example";
    if (entry === "*") return true;
    try { return new URL(entry).origin === origin; } catch { return false; }
  });
}