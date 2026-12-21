@@lesson web1 Cookie Anatomy & The Cookie Jar
@@concepts cookies, http, same-site

@@objectives
- Explain what each Set-Cookie attribute (Max-Age, Expires, Secure, HttpOnly, SameSite, Partitioned) does and how it changes whether a cookie is stored, sent, or readable.
- Distinguish session cookies from persistent cookies by browser-session end versus explicit expiry, and parse a Set-Cookie header into its attributes.
- Explain why document.cookie can show fewer cookies than DevTools (HttpOnly, Secure, partitioning) and why consent receipts must respect cookie size limits.


@@text
Every consent decision you will ever engineer is, at the bottom, a fight over one HTTP header: `Set-Cookie`. Before you can design a CMP you need to know exactly what a cookie is made of and what each attribute does — because a banner that "blocks cookies" without understanding attributes blocks nothing.

## Learn it by running it

Every block below is runnable — edit it, hit Run, and watch the console. Each block teaches one piece of the concept that the prose sections explain.

**1. A cookie is a string, not an object.** The header the server sends is one `; `-joined string. Split it and you have the jar:

```javascript
const header = "uid=abc; Path=/; Domain=shopdemo.example; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax";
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
const jar = "uid=abc; theme=dark; _ga=xyz";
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

When a server sends `Set-Cookie: session=abc; Path=/; Domain=shopdemo.example; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`, the browser stores **one cookie** with seven independent pieces of metadata. Each piece changes consent behavior:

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
A tracker sets `Set-Cookie: uid=123` with NO Max-Age, NO Expires, NO SameSite, NO Secure. What happens?
* A session cookie with browser-default SameSite (Lax in modern Chrome) — discarded when the browser session ends (browser closes), not necessarily when a tab closes
- A persistent cookie that lasts 2 years by default
- The browser rejects it because SameSite is required
- It is stored but never sent back to the server
? No Max-Age/Expires means session-scoped. Modern browsers default SameSite to Lax when unset; Secure is not required for non-None SameSite.

@@quiz
Why can `document.cookie` show fewer cookies than the DevTools Application panel?
* HttpOnly cookies are invisible to JavaScript but visible in DevTools
- DevTools shows cookies from all sites, document.cookie only from this one
- HttpOnly cookies are encrypted and can't be decoded
- document.cookie only reads session cookies
? HttpOnly exists precisely to keep JS away from cookies like session tokens — and it applies to analytics cookies too.

@@quiz
You store the full consent receipt (categories + 600-char TCF string + audit hash) in a single cookie. What breaks?
* The ~4KB per-cookie cap — the cookie is silently truncated or refused, losing consent state
- Cookies cannot hold JSON
- The browser encrypts cookies over 1KB
- localStorage would be faster
? Big payloads belong in localStorage/IndexedDB; cookies should carry a minimal pointer or summary.

@@drill
Write the Set-Cookie value (header value only, no "Set-Cookie:" prefix) that sets a cookie named `consent` with value `v2`, scoped to `shopdemo.example`, lasting 365 days, HTTPS-only, readable by JS, and never sent cross-site.
= consent=v2; Domain=shopdemo.example; Max-Age=31536000; Secure; SameSite=Strict
= consent=v2; Domain=shopdemo.example; Max-Age=31536000; Secure; SameSite=Strict; Path=/
= consent=v2; Path=/; Domain=shopdemo.example; Max-Age=31536000; Secure; SameSite=Strict
? Order of attributes doesn't matter to browsers. SameSite=Strict is the only value that is *never* sent cross-site; Secure is mandatory when SameSite=None but good practice always.

@@flashcards
Set-Cookie :: the response header that creates a cookie; the atom of tracking
host-only cookie :: cookie set without Domain attribute — only the exact host sees it
session cookie :: no Max-Age/Expires — discarded when the browser session ends (browser closes), not necessarily when a tab closes
HttpOnly :: cookie invisible to document.cookie and JS, visible in DevTools and on the wire
SameSite=Strict :: never sent on cross-site requests
SameSite=None :: always sent cross-site; requires Secure
Max-Age vs Expires :: relative seconds (clock-robust) vs absolute date
4KB cookie cap :: per-cookie size limit ~4096 bytes; big payloads go in localStorage

@@exercise Warm-up: Read one cookie from the jar
`document.cookie` is a single `; `-joined string, not an object. Write `getCookie(jar, name)` that pulls one value out of that string and returns `null` when the cookie is missing.
@@starter
function getCookie(jar, name) {
  throw new Error("TODO: implement getCookie");
}
@@tests
check(getCookie("uid=abc; theme=dark", "theme"), "dark", "finds the second cookie");
check(getCookie("uid=abc; theme=dark", "uid"), "abc", "finds the first cookie");
check(getCookie("uid=abc", "missing"), null, "null when the cookie is absent");
check(getCookie("token=a=b=c", "token"), "a=b=c", "values containing = survive");
@@hint
Split on `;`, trim each part, then split on the FIRST `=` only — the value itself may contain `=`.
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
check(cookieKind("uid=abc"), "session", "no lifetime attributes = session");
check(cookieKind("uid=abc; Max-Age=60"), "persistent", "Max-Age makes it persistent");
check(cookieKind("uid=abc; expires=Wed, 09 Jun 2027 10:18:14 GMT"), "persistent", "Expires makes it persistent (lowercase)");
check(cookieKind("uid=abc; Secure; HttpOnly"), "session", "flags do not affect persistence");
@@hint
Lowercase the whole header first, then look for `max-age=` / `expires=`.
@@solution
function cookieKind(header) {
  const h = header.toLowerCase();
  return (h.includes("max-age=") || h.includes("expires=")) ? "persistent" : "session";
}
@@exercise Parse a Set-Cookie header
Write `parseCookie(header)` that takes a raw `Set-Cookie` header value string (e.g. `"uid=abc; Max-Age=60; Secure; HttpOnly; SameSite=Lax"`) and returns an object `{ name, value, maxAge, secure, httpOnly, sameSite, session }`. Flagless attributes (`Secure`, `HttpOnly`) map to `true`; `maxAge` is a number or `null`; `session` is `true` when no Max-Age/Expires was present.
@@starter
function parseCookie(header) {
  throw new Error("TODO: implement parseCookie");
}
@@tests
const c = parseCookie("uid=abc; Max-Age=60; Secure; HttpOnly; SameSite=Lax");
check(c.name, "uid", "name");
check(c.value, "abc", "value");
check(c.maxAge, 60, "maxAge parsed as number");
check(c.secure, true, "Secure flag");
check(c.httpOnly, true, "HttpOnly flag");
check(c.sameSite, "Lax", "SameSite");
check(c.session, false, "not a session cookie");
const s = parseCookie("sid=xyz; Path=/");
check(s.session, true, "session cookie when no Max-Age");
check(s.maxAge, null, "maxAge null for session cookie");
@@hint
Split on `;`, first piece is name=value, the rest are attributes — some `key=value`, some flag-only. Use parseInt for Max-Age and treat NaN as null.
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