@@lesson web1 Cookie Anatomy & The Cookie Jar
@@concepts cookies, http, same-site

@@objectives
- Explain what each Set-Cookie attribute (Max-Age, Expires, Secure, HttpOnly, SameSite, Partitioned) does and how it changes whether a cookie is stored, sent, or readable.
- Distinguish session cookies from persistent cookies by browser-session end versus explicit expiry, and parse a Set-Cookie header into its attributes.
- Explain why document.cookie can show fewer cookies than DevTools (HttpOnly, Secure, partitioning) and why consent receipts must respect cookie size limits.


@@text
Every consent decision you will ever engineer is, at the bottom, a fight over one HTTP header: `Set-Cookie`. Before you can design a CMP you need to know exactly what a cookie is made of and what each attribute does — because a banner that "blocks cookies" without understanding attributes blocks nothing.

## Prerequisites
- Required: none — this is the first lesson. Only basic HTTP (a server sends a response; the browser sends requests back) is assumed.
- Optional: DevTools Application-panel familiarity, so you can check the jar you are about to learn about.

## Why it matters
A banner that claims to "block cookies" but lets a tracker set a `Secure; SameSite=None` cookie over HTTPS before consent has blocked nothing. Worse, if that cookie is `HttpOnly`, `document.cookie` will not show it, so a quick JS audit misses it while the Network tab and the Application panel show it being sent on every request. See it yourself: open DevTools → Application → Cookies, load a page, and compare what the jar holds with what `document.cookie` reports.

**Common misconception — "Session cookies die when you close a tab."** Wrong. A session cookie has no `Max-Age`/`Expires`, so the browser discards it when the *browser session* ends — typically when the browser closes, not when one tab closes. Closing a tab and reopening the page can leave the same session cookie in place. The related trap is "if `document.cookie` does not show it, it is not there": `HttpOnly` cookies are real, are sent on requests, and are simply hidden from JavaScript.

## Learn it by running it

Every block below is runnable — edit it, hit Run, and watch the console. Each block teaches one piece of the concept that the prose sections explain.

**1. A cookie is a string, not an object.** The header the server sends is one `; `-joined string. Split it and you have the jar:

```javascript
const header = "uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Path=/; Domain=shopdemo.example; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax";
const [pair, ...attrs] = header.split("; ");
const [name, value] = pair.split("=");
const flags = Object.fromEntries(attrs.map((a) => [a.toLowerCase(), true]));
console.log(name, "=", value);
console.log("flags:", Object.keys(flags).join(", "));
```

**2. Session vs persistent** is decided by exactly one thing: the presence of `Max-Age`/`Expires`.

```javascript
function isSessionCookie(attrs) {
  return !("max-age" in attrs) && !("expires" in attrs);
}
console.log(isSessionCookie({ httponly: true }));         // true — discarded when the browser session ends (browser closes, not necessarily when a tab closes)
console.log(isSessionCookie({ "max-age": "31536000" })); // false — persistent
```

**3. The SameSite gate** — the cross-site switch that decides what a cookie does on other sites:

```javascript
const samesite = { Strict: "never cross-site", Lax: "top-level navigations only", None: "always (requires Secure)" };
for (const [v, meaning] of Object.entries(samesite)) console.log(`SameSite=${v} -> ${meaning}`);
```

**4. HttpOnly hides from JS, not from the network.** This single fact explains half of all DevTools confusion:

```javascript
const jar = "uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; theme=dark; _ga=GA1.2.294827163.1769012345";
const httpOnlyNames = new Set(["_ga"]); // pretend the server flagged these
const visible = jar.split("; ").filter((p) => !httpOnlyNames.has(p.split("=")[0]));
console.log("JS sees:", visible.join(" | "));
console.log("DevTools sees all three — HttpOnly hides from document.cookie, not from the wire.");
```

**5. The 4KB cap is real** — measure before you serialize a whole TCF string into one cookie:

```javascript
const receipt = { consentId: "uuid-1234", categories: { essential: true, functional: true, analytics: false, marketing: false }, policyVersion: 3, timestamp: 1765987200000, region: "EU", gpc: true };
console.log("receipt bytes:", JSON.stringify(receipt).length, "- cap is ~4096 per cookie");
console.log("fits — but add a 600-char TCF string and you are flirting with the cap.");
```

**6. Host-only vs domain cookie** — omitting `Domain` is a stricter choice, not an accident:

```javascript
function isHostOnly(domainAttr) { return !domainAttr; }
console.log("no Domain attribute -> host-only?", isHostOnly(undefined));
console.log("Domain=shopdemo.example -> host-only?", isHostOnly("shopdemo.example"));
```

## The response that creates a cookie

When a server sends `Set-Cookie: session=9f2c1a7e4d3b4e5a9c1d2b7f8a6e5d4c; Path=/; Domain=shopdemo.example; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`, the browser stores **one cookie** with seven independent pieces of metadata. Each piece changes consent behavior:

- **Name=Value** — the payload. Often an opaque ID (`_ga`, `uid`). The value is what crosses borders between requests.
- **Domain** — who may *send it back*. `Domain=shopdemo.example` lets sub-strings of that domain read it; omitting Domain makes it a **host-only** cookie (stricter — only the exact host).
- **Path** — which URLs trigger the cookie. Usually `/`.
- **Max-Age / Expires** — persistence. `Max-Age` is relative seconds (robust against clock skew); `Expires` is an absolute date. No attribute = **session cookie**: the browser discards it when the browser session ends (typically when the browser closes) — not necessarily when a single tab closes.
- **Secure** — only sent over HTTPS. A consent banner that blocks "cookies" but lets a `Secure` tracker cookie be *set* over HTTPS is doing nothing.
- **HttpOnly** — invisible to `document.cookie` and JS. Analytics JS can't read it; a server-side audit can still see it in responses.
- **SameSite** — the cross-site gate: `Strict` (never cross-site), `Lax` (top-level navigations only — the modern default in Chrome), `None` (always, **requires `Secure`**).

## The cookie jar is per-browser, not per-site

A common misconception: "the site stores the data." No — **the browser** stores it, keyed by origin rules, and the site only gets it back on requests that match Domain/Path/SameSite. This is why:

- Clearing site data (DevTools → Application → Cookies, or browser settings) resets all consent state stored in cookies.
- Two browsers on the same machine have two independent jars — your consent receipt must survive *its* browser's rules, not assume a database you control.
- Incognito mode = empty jar every session. Any consent stored *only* in cookies vanishes; that's why serious CMPs store receipts in **multiple** places (cookie + localStorage) and re-derive.

## Size limits and the 4KB rule

Browsers cap a cookie at roughly **4096 bytes** and cap the number of cookies per domain (Chrome: ~180). A consent receipt with categories, timestamp, policy version, consent ID and vendor list can approach that limit — engineers who serialize a whole TCF vendor string into one cookie blow the cap and silently lose consent. Store big payloads in `localStorage`, keep only a pointer/summary in the cookie, and always version your schema.

## Reading cookies from JS

`document.cookie` does **not** return all cookies — it returns only the non-HttpOnly cookies for the current path/domain, as one `; `-joined string. That single fact explains half of DevTools confusion: an auditor sees `_ga` in the Application panel but `document.cookie` doesn't show it (it's HttpOnly), or shows a cookie the site "doesn't know about" (host-only vs domain cookie).

@@quiz
A tracker sets `Set-Cookie: uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c` with NO Max-Age, NO Expires, NO SameSite, NO Secure. What happens?
* A session cookie with browser-default SameSite (Lax in modern Chrome) — discarded when the browser session ends (browser closes), not necessarily when a tab closes
- A persistent cookie that lasts 2 years by default
- The browser rejects it because SameSite is required
- It is stored but never sent back to the server
? No `Max-Age`/`Expires` means session-scoped, and modern Chrome defaults an unset `SameSite` to Lax. The 2-year option invents a default lifetime that does not exist. "The browser rejects it because SameSite is required" confuses a default with a requirement — SameSite may be omitted. "Stored but never sent back" is backwards: a session cookie is sent on matching requests for the rest of the session; it is only discarded when the browser session ends.

@@quiz
Scenario: an auditor opens DevTools → Application and sees `_ga` on `shopdemo.example`, but a console check of `document.cookie` on the same page does not list it, and the analytics script cannot read it either. The cookie is persistent, not a session cookie. What explains the gap?
* `_ga` is `HttpOnly`: sent on requests and visible in DevTools, but hidden from JavaScript and `document.cookie`
- DevTools aggregates cookies from every site, so it is showing a cookie from elsewhere
- `_ga` is encrypted, so `document.cookie` cannot decode it
- `document.cookie` only reads session cookies, so a persistent cookie is filtered out
? `HttpOnly` is a visibility rule for script, not an encryption or expiry rule. The "all sites" option mistakes a per-origin panel for a global list, the "encrypted" option mistakes hiding from JS for cryptography, and the "session only" option is falsified by the stem: persistent `HttpOnly` cookies are hidden too.

@@quiz
You store the full consent receipt (categories + 600-char TCF string + audit hash) in a single cookie. What breaks?
* The ~4KB per-cookie cap — the cookie is silently truncated or refused, losing consent state
- Cookies cannot hold JSON
- The browser encrypts cookies over 1KB
- localStorage would be faster
? The failure is size, not syntax: a cookie is capped at roughly 4096 bytes, so an over-long receipt is truncated or refused and consent state is silently lost. "Cookies cannot hold JSON" is false — JSON fits fine when it is small enough. "The browser encrypts cookies over 1KB" invents a size-triggered encryption step that does not exist. "localStorage would be faster" may be true in places, but speed is not what breaks here; the cap is.

@@drill
Write the Set-Cookie value (header value only, no "Set-Cookie:" prefix) that sets a cookie named `consent` with value `v2`, scoped to `shopdemo.example`, lasting 365 days, HTTPS-only, readable by JS, and never sent cross-site.
= consent=v2; Domain=shopdemo.example; Max-Age=31536000; Secure; SameSite=Strict
= consent=v2; Domain=shopdemo.example; Max-Age=31536000; Secure; SameSite=Strict; Path=/
= consent=v2; Path=/; Domain=shopdemo.example; Max-Age=31536000; Secure; SameSite=Strict
? Order of attributes does not matter, and `SameSite=Strict` is the only value never sent cross-site — `Lax` still allows top-level navigations. A partial answer missing `Secure`, or one using `SameSite=None`, fails the stem: `None` is always sent cross-site and requires `Secure`. Adding `HttpOnly` would also fail, because the stem requires the cookie to be readable by JS. The three accepted answers differ only in attribute order.

@@flashcards
A server response sets a cookie — which header creates it, and why is that the atom of tracking? :: Set-Cookie. One response header creates the cookie; every later request re-sends it, so controlling Set-Cookie is controlling tracking.
A cookie is set with no Domain attribute on shopdemo.example — who else can see it? :: Only the exact host. A host-only cookie is not sent to subdomains; add Domain=shopdemo.example only if you deliberately want subdomain sharing.
A cookie has no Max-Age and no Expires, and the user closes the browser — what happens to it? :: It is a session cookie: discarded when the browser session ends (browser closes, not necessarily when a tab closes). No lifetime attribute means no persistence.
document.cookie shows only two cookies but DevTools shows four — why? :: HttpOnly cookies are invisible to document.cookie and JS but visible in DevTools and on the wire. Your banner code cannot read or clear them; only the server can.
A consent cookie must never be sent cross-site — which SameSite value do you set? :: SameSite=Strict. It is never sent on cross-site requests; Lax still allows top-level navigations.
An embedded widget needs its cookie sent from another site — which SameSite value, and what else is required? :: SameSite=None, and it requires Secure. None is always sent cross-site; browsers reject it without Secure.
You store a consent receipt and it is silently truncated — what limit bit you, and where should big payloads go? :: The ~4096-byte per-cookie cap. Cookies hold small values only; put larger payloads in localStorage (and keep a server-side copy).
A cookie uses Max-Age=31536000 while another uses Expires with an absolute date — which survives a client clock change? :: Max-Age (relative seconds) is clock-robust; Expires is an absolute date, so a skewed clock can make it expire early or live too long.

@@text
## Worked example — pull one value out of a messy jar (before you code it)
Trace this by hand first; the first exercise changes the jar and asks for a missing name.

```javascript
const jar = "theme=dark; pref=dark%3Dblue; uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c";
const parts = jar.split("; ");
// 1. Split on "; " -> ["theme=dark", "pref=dark%3Dblue", "uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c"]
// 2. For each part, split on the FIRST "=" only.
//    "pref=dark%3Dblue" -> name "pref", value "dark%3Dblue" (the %3D stays data).
// 3. Keep the value whose name matches; stop there.
for (const part of parts) {
  const eq = part.indexOf("=");
  console.log(part.slice(0, eq), "->", part.slice(eq + 1));
}
```

Why step 2 matters: splitting on *every* `=` and taking element 1 would still work here, but a value such as `token=a=b=c` would come back as just `a`. The first exercise uses exactly that shape, and also asks for a cookie that is not in the jar — so returning the first part, or `undefined` for a miss, fails.

@@exercise Warm-up: Read one cookie from the jar
`document.cookie` is a single `; `-joined string, not an object. Write `getCookie(jar, name)` that pulls one value out of that string and returns `null` when the cookie is missing.
@@starter
function getCookie(jar, name) {
  throw new Error("TODO: implement getCookie");
}
@@tests
check(getCookie("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; theme=dark", "theme"), "dark", "finds the second cookie");
check(getCookie("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; theme=dark", "uid"), "8f3a1c9d2e4b6a07c5d8e2a4f60b91c", "finds the first cookie");
check(getCookie("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c", "missing"), null, "null when the cookie is absent");
check(getCookie("token=a=b=c", "token"), "a=b=c", "values containing = survive");
@@hint
Tier 1 — concept: `document.cookie` is one flat string, not an object, so you must find the right `name=value` pair inside it.
Tier 2 — approach: scan the parts one by one, compare the name portion of each part, and return only the value portion; a miss is a defined return, not an exception.
Tier 3 — code: split on `;`, `trim()` each part, use `indexOf("=")` to separate name from value (first `=` only), and `return null` after the loop.
@@solution
function getCookie(jar, name) {
  for (const part of jar.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq !== -1 && trimmed.slice(0, eq) === name) return trimmed.slice(eq + 1);
  }
  return null;
}
@@exercise Warm-up: Session or persistent?
A cookie's persistence is decided by exactly one thing: a lifetime attribute. Write `cookieKind(header)` that takes a raw `Set-Cookie` value and returns `"persistent"` when Max-Age or Expires is present, `"session"` otherwise. Compare attribute names case-insensitively.
@@starter
function cookieKind(header) {
  throw new Error("TODO: implement cookieKind");
}
@@tests
check(cookieKind("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c"), "session", "no lifetime attributes = session");
check(cookieKind("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=60"), "persistent", "Max-Age makes it persistent");
check(cookieKind("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; expires=Wed, 09 Jun 2027 10:18:14 GMT"), "persistent", "Expires makes it persistent (lowercase)");
check(cookieKind("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Secure; HttpOnly"), "session", "flags do not affect persistence");
@@hint
Tier 1 — concept: persistence is decided by whether a lifetime attribute is present at all, not by any other flag.
Tier 2 — approach: make the comparison case-insensitive, then test for the presence of the two lifetime attributes.
Tier 3 — code: `header.toLowerCase()`, then `h.includes("max-age=") || h.includes("expires=")` decides `"persistent"` vs `"session"`.
@@solution
function cookieKind(header) {
  const h = header.toLowerCase();
  return (h.includes("max-age=") || h.includes("expires=")) ? "persistent" : "session";
}
@@exercise Parse a Set-Cookie header
Debug this parser: two naive versions pass the happy path above and fail real headers. One splits the whole header on `=` and breaks values that contain `=`; the other treats `session` as `!maxAge`, so `Max-Age=0` and an `Expires`-only header both misclassify. Write `parseCookie(header)` that takes a raw `Set-Cookie` header value string (e.g. `"uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=60; Secure; HttpOnly; SameSite=Lax"`) and returns `{ name, value, maxAge, secure, httpOnly, sameSite, session }`. Flagless attributes (`Secure`, `HttpOnly`) map to `true`; `maxAge` is a number or `null`; `session` is `true` when no Max-Age/Expires was present. Attribute names are case-insensitive; the `SameSite` value keeps its case.
@@starter
function parseCookie(header) {
  throw new Error("TODO: implement parseCookie");
}
@@tests
const c = parseCookie("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; Max-Age=60; Secure; HttpOnly; SameSite=Lax");
check(c.name, "uid", "name");
check(c.value, "8f3a1c9d2e4b6a07c5d8e2a4f60b91c", "value");
check(c.maxAge, 60, "maxAge parsed as number");
check(c.secure, true, "Secure flag");
check(c.httpOnly, true, "HttpOnly flag");
check(c.sameSite, "Lax", "SameSite");
check(c.session, false, "not a session cookie");
const e = parseCookie("sid=5e1b9a2c4d6f8a0b2c4d6e8f0a1b2c3d; Expires=Wed, 09 Jun 2027 10:18:14 GMT");
check(e.session, false, "Expires alone ends session status (lifetime is Max-Age OR Expires)");
check(e.maxAge, null, "Expires gives no numeric Max-Age");
check(parseCookie("pref=dark%3Dblue; MAX-AGE=60; SECURE").value, "dark%3Dblue", "value with = survives; attribute names case-insensitive");
check(parseCookie("pref=dark%3Dblue; MAX-AGE=60; SECURE").maxAge, 60, "uppercase MAX-AGE counts");
check(parseCookie("flag=1; Max-Age=0").session, false, "Max-Age=0 is an explicit lifetime, not a session cookie");
check(parseCookie("uid=8f3a1c9d2e4b6a07c5d8e2a4f60b91c; SameSite=None").sameSite, "None", "SameSite value case preserved");
const s = parseCookie("sid=5e1b9a2c4d6f8a0b2c4d6e8f0a1b2c3d; Path=/");
check(s.session, true, "session cookie when no Max-Age");
check(s.maxAge, null, "maxAge null for session cookie");
@@hint
Tier 1 — concept: a header is one name/value pair followed by attributes; only Max-Age and Expires decide `session`, and presence matters more than the number.
Tier 2 — approach: split the pair from the attributes first, then walk each attribute, splitting each on its first `=` so flag-only and valued attributes both work.
Tier 3 — code: lowercase each attribute key before comparing, `parseInt(v, 10)` with NaN -> `null` for `max-age`, and set `session = false` on either `max-age` or `expires` — even `Max-Age=0`.
@@solution
function parseCookie(header) {
  const parts = header.split(";").map((p) => p.trim()).filter(Boolean);
  const [nv, ...attrs] = parts;
  const eq = nv.indexOf("=");
  const name = eq === -1 ? nv : nv.slice(0, eq);
  const value = eq === -1 ? "" : nv.slice(eq + 1);
  const out = { name, value, maxAge: null, secure: false, httpOnly: false, sameSite: null, session: true };
  for (const a of attrs) {
    const i = a.indexOf("=");
    const k = (i === -1 ? a : a.slice(0, i)).trim().toLowerCase();
    const v = i === -1 ? "" : a.slice(i + 1).trim();
    if (k === "max-age") { const n = parseInt(v, 10); out.maxAge = isNaN(n) ? null : n; out.session = false; }
    else if (k === "expires") { out.session = false; }
    else if (k === "secure") out.secure = true;
    else if (k === "httponly") out.httpOnly = true;
    else if (k === "samesite") out.sameSite = v;
  }
  return out;
}

@@text
## Try it, then Lab 1
Next: **web2 — Storage APIs Beyond Cookies** (what survives a rejection when storage is not just cookies). After web5, **Lab 1 — Cookie Taxonomy & Auditing** classifies real cookie headers the way this lesson parses them.

Sandbox check (exploratory, not credited): set the region to EU and leave consent unset, then open DevTools → Application → Cookies and the Network tab. Expected: non-essential cookies do not appear before a decision, and any cookie that does appear is visible in the panel even when `document.cookie` hides it. If a cookie appears pre-consent, that is exactly the failure Lab 1 trains you to catch.