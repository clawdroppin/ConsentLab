@@lesson web4 How Requests Fire & What Leaks
@@concepts network, cors, referrer, geo

@@objectives
- Trace the request pipeline (DNS, preconnect, redirect, CORS preflight, fetch/XHR, beacon) and identify every interception point a CMP can use.
- Identify leaks that survive blocking — Referer, DNS, preconnect, and fire-and-forget pings — and close them with CSP and request gating.
- Parse CSP directives and decide which origins a consent-gated request lifecycle may call.

@@text
Consent engineering is network engineering. Every "blocked tracker" is ultimately a request that never leaves the browser — and every leak is a request that did. This lesson maps the request pipeline you will manipulate.

## Prerequisites
- Required: **web1 — Cookie Anatomy**, **web2 — Storage APIs**, **web3 — Tracking Techniques** (what a tracker is, before tracing how its request fires).
- Optional: DevTools Network tab (initiator column, filters), for the reading section below.

## Why it matters
A "blocked" tracker can still be warmed up by a `<link rel="preconnect">` in the `<head>`, and a request you *do* send leaks the Referer — including a `?uid=` query string — to whoever receives it. In the Network tab the leak looks like one harmless line; the initiator column shows which script created it, and that attribution is the difference between "blocked" and "leaked". This lesson maps every point where you can stop a request before it leaves.

**Common misconception — "An OPTIONS request is a second tracking hit."** It is not. A non-simple cross-origin fetch triggers a CORS preflight OPTIONS first, as a permission check; the POST that follows is the one logical request. Auditors who count log lines double-count the tracker — and auditors who dismiss the OPTIONS miss that the browser intended to make the real call.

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

A correct CMP produces this exact sequence in EU mode: page load → **zero** requests to non-essential domains (verify in Network tab) → user opts in → *only then* do analytics/marketing domains appear. If a single request to a marketing domain appears before the click, the audit log must flag it — that is the automated check Lab 1 (Cookie Taxonomy & Auditing) exercises.

@@quiz
Which action provides the strongest guarantee that a marketing script never fires before consent?
* Never let the script execute (type="text/plain" / remove the node) until consent exists
- Set SameSite=Strict on its cookies
- Block its cookies with an extension
- Add it to the robots.txt
? Only non-execution stops the script before it can fingerprint or beacon. `SameSite=Strict` on its cookies leaves the script running and its beacons firing — cookies are a side effect, not the mechanism. A browser extension is not under the site's control and cannot be a compliance guarantee. `robots.txt` instructs crawlers only; browsers load scripts regardless of it.

@@quiz
You see an OPTIONS request to a tracker's API right before the actual POST in the Network tab. What is it?
* A CORS preflight — the browser checking permissions before the real request; not a second tracking hit
- The tracker retrying a failed request
- A service worker heartbeat
- A CSP violation report
? A non-simple cross-origin request triggers a CORS preflight OPTIONS first — a permission check, not a tracking hit — followed by the real POST. "The tracker retrying" would follow a failed attempt, not precede a first POST. A service-worker heartbeat is a periodic background request, not a request paired with a same-URL POST. A CSP violation is logged in the console when a policy blocks something, not sent as an OPTIONS to the API.

@@quiz
Scenario: every marketing tracker is perfectly blocked, but the page still loads a font stylesheet from `fonts.example` and the visitor then clicks a checkout link whose URL carries `?uid=user-777`. A third party you *do* call receives a request. What still leaks, and what should you change?
* IP, User-Agent, and a Referer carrying the full `?uid=user-777` query travel with the allowed request — set `Referrer-Policy: strict-origin` (or strip the identifier) for that call
- Nothing: blocked means silent, so no request can leak anything
- Only the IP, and IP addresses are never personal data, so it does not matter
- The Referer, but it cannot be controlled — `Referrer-Policy` is not a settable header
? Blocking stops tracker requests, not metadata on requests you still make. "Blocked means silent" confuses a blocked domain with a silent page. IP addresses are personal data under GDPR, so dismissing them is wrong. And `Referrer-Policy` is precisely the header that truncates the Referer to the origin — the fix the scenario asks for.

@@drill
Write the CSP directive value that allows scripts only from self and https://analytics.example, and connections only to self.
= default-src 'self'; script-src 'self' https://analytics.example; connect-src 'self'
= script-src 'self' https://analytics.example; connect-src 'self'; default-src 'self'
? Directive order does not matter, but both `script-src` and `connect-src` must be present and `'self'` must be quoted — an unquoted `self` is a host named "self", not the origin. A value with only `default-src` leaves script/connect decisions to the fallback, which is a different (weaker) policy than the stem asks for; a value allowing `*` permits any origin.

@@flashcards
A non-essential request fired before consent, but the team blames 'the page' because no script name is recorded. Which DevTools view settles attribution? :: DevTools Network: its initiator column shows which script created the request. Attribute by initiator and timestamp, not by who claims ownership — an unattributed pre-consent request is still a finding until the initiator is identified and gated.
You must enforce an allowlist of which scripts and connections may run, and first watch violations without breaking the site. What do you ship? :: A Content-Security-Policy header with script-src/connect-src allowlists, in report-only mode while auditing. Report-only lets you measure violations and name the sources; enforcement comes only after the allowlist matches the consented tag set.
A cross-origin POST with a JSON body is stopped by the browser before the real request leaves. What check just happened, and why does it matter for consent auditing? :: A CORS permission check: a non-simple cross-origin request first sends a preflight, and the browser enforces the server's permission response before the real request. Do not mistake a blocked preflight for a consent gate — CORS is a browser permission mechanism, not a lawful-basis check.
Every page load, a visitor's shop sends requests that reveal the page they came from to a tracker — before any banner choice. What leak is this, and what is the fix? :: Referrer leakage: every request tells the receiver where the visitor came from. Before consent, that disclosure itself needs a basis, so gate the request (or strip/control the Referer) until the relevant category is granted — 'the request was just navigation' is not an exemption.
The page loads link rel=preconnect to a tracker host before consent, 'just to make ads faster later'. Is that harmless? :: No. Preconnect warms the connection to the tracker before consent, opening the channel the tracker will use. Treat connection-warming to non-essential hosts as part of the tracker load: suppress it until the category is granted.
Your region logic keys off the visitor's IP, and a regulator asks whether that IP is personal data. What is the answer, and what does it change? :: Under the GDPR, IP addresses are personal data. Geo-IP therefore is not an anonymous technical lookup: collect and use it only as needed for the region decision, minimise retention, and do not let it silently become a tracking identifier.
Chromium stops a request and the Network log labels it as a tracker-classifier block. Does that mean consent handling worked? :: No — that label identifies a browser tracker-classifier block, a separate protection from your consent gate. Relying on it leaves the same request unblocked in other browsers and in server-side paths, so your own blocking must still prove zero pre-consent requests.
An auditor must replay a multi-page consent journey and see the same Network entries after navigation. Which DevTools setting preserves them? :: Enable 'Preserve log' in DevTools Network so entries survive navigations. End-to-end consent tracing needs the whole journey in one view; without it, a pre-consent fire on an earlier page disappears before review.

@@text
## Worked example — reduce a URL to its origin
Trace this before coding; the first exercise asks you to do it for an unseen URL.

```javascript
const u = new URL("https://shopdemo.example:8443/cart?id=1");
console.log("origin:", u.origin); // https://shopdemo.example:8443
console.log("host:  ", u.host);   // shopdemo.example:8443 (no scheme)
console.log("hostname:", u.hostname); // shopdemo.example (no port)
```

Reasoning trace: origin is scheme + host + port, with the default port omitted — the path and query are not part of it. The first exercise changes the load-bearing fact: a non-default port (8443) must be *kept*, which is exactly what `u.host` alone or a manual split on `/` gets wrong.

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
Tier 1 — concept: CSP compares origins, not full URLs — scheme and port are part of identity, path and query are not.
Tier 2 — approach: parse the URL once and take the parsed origin rather than splitting the string by hand.
Tier 3 — code: `return new URL(url).origin;`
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
Tier 1 — concept: a CSP header is a list of directives, each a name followed by its allowed sources.
Tier 2 — approach: split the header into directives, then split each directive into tokens, keeping the first token separate.
Tier 3 — code: split on `;`, `trim()` and split on `/\s+/`, skip empty parts, and store `out[tokens[0]] = tokens.slice(1)`.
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
Debug this checker: a version that merges `default-src` into `script-src` passes the examples above but allows a host the specific directive deliberately omitted, and one that compares full URLs rejects an allowed origin when the entry carries a path. Write `cspAllows(directiveValue, requestUrl)` that returns `true` only when `requestUrl` is permitted by a CSP string like `"default-src 'self'; script-src 'self' https://analytics.example"`. Rules: a request is allowed if its origin exactly matches an entry in the relevant directive (script-src for script loads — treat all requests here as script-src for simplicity), or matches `default-src` when no specific directive exists, or matches `'self'` when the URL origin equals `"https://shopdemo.example"` (this lesson's house convention for self). Assume single-space-separated entries, origins may include paths but compare origin only.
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
const csp3 = "default-src *; script-src 'self'";
check(cspAllows(csp3, "https://analytics.example/lib.js"), false, "specific script-src overrides permissive default-src");
check(cspAllows(csp3, "https://shopdemo.example/app.js"), true, "script-src 'self' still allows self");
check(cspAllows("script-src https://analytics.example/cdn", "https://analytics.example/lib.js"), true, "entry path ignored — origin only");
check(cspAllows("script-src 'none'", "https://analytics.example/lib.js"), false, "'none' allows nothing");
@@hint
Tier 1 — concept: a specific directive overrides the default; there is no merging of allowlists.
Tier 2 — approach: parse the directives, pick script-src if present else default-src, then compare the request's origin against each entry's origin.
Tier 3 — code: `const list = directives["script-src"] || directives["default-src"] || [];` then `list.some((entry) => ...)`, treating `'self'` as `https://shopdemo.example` and parsing other entries with `new URL(entry).origin` inside a try/catch.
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

@@text
## Try it, then Lab 1
Next: **web5 — Fingerprinting, ITP & The Post-Cookie Landscape** (what survives when cookies are capped or partitioned). After web5, **Lab 1 — Cookie Taxonomy & Auditing** traces request sequences like the EU-mode lifecycle in this lesson.

Sandbox check (exploratory, not credited): set the region to EU, leave consent unset, and open the Network tab with Preserve log on. Expected: zero requests to non-essential domains before a decision. If a marketing request appears, use its initiator column to find which script created it — that attribution is the audit evidence.