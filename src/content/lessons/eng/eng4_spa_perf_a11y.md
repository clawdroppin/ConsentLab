@@lesson eng4_spa_perf_a11y SPAs, Performance & Accessibility
@@concepts spa, performance, a11y

@@objectives
- Keep consent state authoritative across SPA route changes so a later route never re-fires a denied tracker.
- Budget the banner for performance and fail closed when the CMP script itself fails to load.
- Audit a banner for accessibility: real buttons, labelled toggles, focus trap and restore, and AA contrast — failures that break consent validity.

@@text
The banner you built works on a static page. Now make it survive the three production realities that break naive implementations: client-side routing, page-weight budgets, and users who cannot see or click your beautiful banner.

## Prerequisites
- Required: eng1 (promotion and the fired-set) and eng2 (persisted consent state).
- Optional: eng3 (Consent Mode, for the Google half of an SPA's route-change hits).

## Why it matters
In a naive SPA the banner component is mounted on route A; navigate to `/checkout` and a fresh component re-reads (or resets) consent, so a denied analytics tracker fires on the new route even though the user never granted it. The same class of bug lets a CMP that fails to load leave trackers unblocked, and a banner a keyboard user cannot operate produces consent that was never validly given. All three failures are invisible until you navigate, break the script, or tab through the banner.

**Named misconceptions.** "A route change is a reload, so state resets" — wrong: client-side navigation keeps the store; only the DOM re-renders. "Fail-closed means the site breaks" — wrong: the site stays usable, only non-essential tracking is silent. "A close X and a big font make it accessible" — wrong: without focus trapping, labelled toggles and AA contrast, the choice is not an unambiguous action by that user.

## Learn it by running it

Run each block, then read the prose — the code is the concept.

**1. Consent lives in a store, not the DOM.** Route changes never reset it:

```javascript
const store = { consent: null };
function navigate(route) {
  // route change: the store survives; the banner component re-reads it
  return `route=${route}, consent=${JSON.stringify(store.consent)}`;
}
store.consent = { analytics: true };
console.log(navigate("/checkout"));
console.log(navigate("/about")); // same consent — no re-prompt
```

**2. Virtual pageviews are consent-gated.** A route change fires an analytics hit *only if* analytics consent is granted:

```javascript
const sent = [];
function virtualPageview(route, consent) {
  if (consent.analytics) sent.push(route);
}
const consent = { analytics: false };
virtualPageview("/cart", consent);
console.log("pre-consent hits:", sent.length);
consent.analytics = true;
virtualPageview("/checkout", consent);
console.log("post-consent hits:", sent);
```

**3. Fail closed.** If the CMP script itself fails to load, nothing non-essential fires — the site stays usable, tracking is silent:

```javascript
function defaultsWhenCmpMissing() { return { essential: true, functional: false, analytics: false, marketing: false }; }
console.log("fail-closed defaults:", JSON.stringify(defaultsWhenCmpMissing()));
```

**4. Contrast ratio, computed.** WCAG AA needs 4.5:1 for text — your dark IDE aesthetic must not bleed into legal text:

```javascript
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); }
console.log("#94a3b8 on #0f172a:", contrast("#94a3b8", "#0f172a").toFixed(2), "- AA needs 4.5");
```

**5. The test matrix that proves it all.** {region} × {GPC} × {first visit/returning} × {keyboard} — enumerate it:

```javascript
const regions = ["EU", "US"];
const gpc = [true, false];
const visits = ["first", "returning"];
const cases = regions.flatMap((r) => gpc.flatMap((g) => visits.map((v) => `${r}|gpc=${g}|${v}`)));
console.log("QA cases:", cases.length, "- this matrix IS your production QA plan");
```

## SPAs: the consent state must outlive the route

In React/Vue/etc., a full-page reload is the exception, not the rule. Consequences:
- **Consent state lives in a store, not the DOM.** The banner component subscribes to the consent store; route changes never reset it.
- **Script promotion must be route-aware.** When a blocked tracker is promoted after consent, it must survive navigation (append to `document.head` once, guard with the fired-set from eng1).
- **Pageview tracking**: in an SPA, "pageview" is a route change. Your analytics bridge must dispatch a virtual pageview on route change *only if* analytics consent is granted — and must not double-count on re-renders.
- **Hydration/SSR**: the banner must not flash for users who already consented (read persisted state before first paint, or render server-side with the cookie).
- **Race conditions**: a user clicks Accept while a route transition is in flight → the promoted script must attach to the *new* document context, not a discarded one.

## Performance: the banner is part of the page-weight story

- **Lazy-load the CMP itself.** A 200KB consent library on every page is its own tax. Load it deferred; block trackers until it initializes (fail-closed).
- **CLS discipline**: an overlay banner that pops in after layout shifts content = Core Web Vitals penalty. Reserve space or use a non-shifting placement (bottom bar with fixed height, or pre-rendered hidden).
- **Font/render blocking**: never make consent a render-blocking resource. The page must be usable (and auditable) with the CMP script failed to load — fail-closed means *nothing* non-essential fires, not that the site breaks.
- **Measure the block**: every blocked tracker still costs DNS/TLS if you preconnect. Audit the `<head>` for hints pointing at blocked domains.

## Accessibility: a consent banner is a modal dialog with legal weight

If a keyboard or screen-reader user cannot operate your banner, you have both an a11y failure and a consent-validity failure (consent must be an unambiguous action *by that user*).

The checklist that passes axe + real users:
- **Focus management**: move focus into the banner on open; trap focus within it; return focus to the trigger on close.
- **Roles**: `role="dialog" aria-modal="true" aria-labelledby=...`; the reject button must be a real `<button>`, not a styled div.
- **Labels**: every toggle has an accessible name; state changes are announced (`aria-pressed` or `role="switch"` with `aria-checked`).
- **Contrast**: WCAG AA 4.5:1 for text — your dark IDE aesthetic must not bleed into the banner's legal text.
- **Reduced motion**: respect `prefers-reduced-motion` for slide-ins.
- **Keyboard parity**: Tab/Enter/Space/Escape all work; Escape = reject in opt-in regimes only where lawfully sensible (many CMPs map Escape to "close without consenting" = no consent, which is valid).
- **Screen reader order**: the choice must be announced *before* the user can accidentally accept — never auto-focus the Accept button.

## The integration test that proves it all

Write one test matrix: {region: EU/US} × {GPC on/off} × {first visit/returning} × {keyboard/screen reader} and assert: correct regime behavior, zero pre-consent requests, focus trapped, state persisted, revoke path reachable. That matrix *is* your production QA plan — and the shape of the final capstone project.

@@quiz
In an SPA, a user consents to analytics on route A, then navigates to route B. What must happen for correct tracking?
* The consent store persists across routes; a virtual pageview fires on B only because analytics consent is granted
- Consent resets on every route change
- The banner reappears on B
- Analytics cookies are route-scoped
? The consent store persists across routes, and a virtual pageview on B fires only because analytics consent is granted. "Consent resets on every route change" describes the naive DOM-stored implementation — the bug this lesson fixes. "The banner reappears on B" would be a re-prompt loop, not state persistence. "Analytics cookies are route-scoped" confuses cookie scope with consent scope: consent is global to the store, not per-route.

@@quiz
Why should a CMP fail closed when its own script fails to load?
* Because no consent exists, so nothing non-essential may fire — the site must remain usable but silent
- Because the browser will block the page anyway
- To save bandwidth
- Because CSP requires it
? With no consent, nothing non-essential may fire, while the site itself stays usable. "The browser will block the page anyway" is false — without your fail-closed default, trackers load. "To save bandwidth" reverses the priority: bandwidth is a side effect, not the reason. "Because CSP requires it" invents a CSP mandate; fail-closed is a consent-state decision, not a header rule.

@@quiz
Which a11y failure simultaneously breaks consent validity?
* A screen-reader user cannot operate the toggle-based banner (no accessible name, focus not trapped)
- The banner uses 20px font
- The banner has a close X button
- The banner is bottom-anchored
? A screen-reader user who cannot operate the toggle-based banner cannot give an unambiguous affirmative action, so the consent itself is invalid — an a11y failure is a legal failure. "The banner uses 20px font" mistakes font size for operability; large text can still be untrappable. "The banner has a close X button" is not a failure by itself; the question is whether choices are operable and announced. "The banner is bottom-anchored" confuses placement with accessibility.

@@drill
List the three Core Web Vitals metrics a consent banner can damage (hint: the big three of 2026).
= LCP, CLS, INP
= largest contentful paint, cumulative layout shift, interaction to next paint
? The big three are LCP (a render-blocking CMP delays the largest paint), CLS (a late-popping overlay shifts layout), and INP (heavy consent JS delays the next paint after an interaction). Naming only two, or substituting FID or TTI for INP, fails the stem: those are retired/superseded metrics, and the banner's damage runs through exactly these three.

@@flashcards
The CMP script fails to load, so nothing non-essential may fire. What posture is that, and what stays usable? :: Fail-closed: if the CMP script fails to load, nothing non-essential fires, but the site itself stays usable. Fail-closed means silence for tracking, not a broken page — the visitor can browse while consent state is unknown.
An SPA route change never reloads the page, but analytics should still see a pageview. What is that, and what gates it? :: A route change is an analytics event, not a reload: the SPA must emit a pageview on navigation, gated by consent like any other analytics event. Consent state persists across client-side navigation — only the DOM re-renders.
While the banner dialog is open, keyboard focus must cycle inside it. What is that accessibility behaviour? :: Focus trapping: while the dialog is open, keyboard focus cycles inside the banner and cannot escape to the page behind it. Without the trap, a keyboard user can tab past the choice into trackers or content while the decision is pending.
Assistive technology must know the banner is a modal dialog. Which ARIA attribute marks it? :: role="dialog" with aria-modal="true" and aria-labelledby pointing at the banner title. The reject button must also be a real <button>, not a styled div — modal semantics without operable controls still fail.
The banner pops in late and pushes the hero down by 180 px. Which Core Web Vital is that, and what prevents it? :: CLS (cumulative layout shift) from late overlay insertion. Reserve min-height space for the banner before it renders, or use a fixed-height non-shifting placement, so the hero never moves.
A visitor prefers reduced motion, so the banner slide-in should be toned down. Which media query do you honor? :: prefers-reduced-motion: suppress or reduce banner slide-in animations for users who request it. Motion preferences are an accessibility requirement, not a styling nicety, for a consent dialog.
Already-consented users see the banner flash before state loads. How do you read state before paint to avoid it? :: Read persisted consent state pre-paint (synchronously, before first render) and suppress the banner when a valid decision already exists. A post-paint check guarantees the flash for every returning user.
Production QA must cover region, GPC, visit type and accessibility together. What is that plan called? :: The production QA test matrix: {region: EU/US} x {GPC on/off} x {first visit/returning} x {keyboard/screen reader}, asserting correct regime behaviour, zero pre-consent requests, focus trapping, persisted state and a reachable revoke path. Each axis alone misses combinations — the matrix is the plan.

@@text
## Worked example — audit a banner that fails exactly two checks

Trace the capstone audit on a banner that looks fine in a mouse test. The first exercise isolates only the contrast boundary; the worked example shows why one passing check never proves the banner.

```javascript
function auditBannerA11y(banner) {
  const issues = [];
  if (!banner.focusTrapped) issues.push("focus not trapped");
  if (!banner.focusRestored) issues.push("focus not restored");
  if (!banner.rejectIsButton) issues.push("reject not a button");
  if (!banner.togglesLabeled) issues.push("unlabeled toggle");
  if (banner.contrastRatio < 4.5) issues.push("low contrast");
  if (banner.autoFocusAccept) issues.push("auto-focus on accept");
  return { pass: issues.length === 0, issues };
}
const banner = { focusTrapped: true, focusRestored: true, rejectIsButton: true, togglesLabeled: true, contrastRatio: 3.9, autoFocusAccept: true };
console.log(auditBannerA11y(banner));
// Trace: four checks pass silently. Two fail -> { pass: false, issues: ["low contrast", "auto-focus on accept"] }.
// 3.9 is below the 4.5 AA floor; auto-focus on Accept announces the choice after steering the user to it.
```

Consequence: `pass` is true only when `issues` is empty — a single failure fails the audit. The final exercise below adds the SPA race this static audit cannot see: consent changing mid-navigation.

@@exercise Warm-up: Does this contrast pass AA?
WCAG AA requires a contrast ratio of at least 4.5:1 for normal text. Write `meetsAA(ratio)` that returns `true` when `ratio >= 4.5`, `false` otherwise.
@@starter
function meetsAA(ratio) {
  throw new Error("TODO: implement meetsAA");
}
@@tests
check(meetsAA(7), true, "7:1 passes comfortably");
check(meetsAA(4.5), true, "exactly 4.5 passes (boundary is inclusive)");
check(meetsAA(4.49), false, "4.49 fails");
check(meetsAA(1), false, "1:1 (invisible text) fails");
@@hint
Tier 1 — concept: AA is a floor, not a target — text at or above the floor passes, text below it does not.
Tier 2 — approach: decide whether the ratio reaches the floor, treating a ratio exactly on the floor as reaching it.
Tier 3 — code: `return ratio >= 4.5;` — the boundary test (exactly 4.5) is what catches a `>`.
@@solution
function meetsAA(ratio) {
  return ratio >= 4.5;
}
@@exercise Warm-up: Is the audit a pass?
The audit pattern used everywhere in this app: collect issues into an array, and the result passes only when the array is empty. Write `passes(issues)` that returns `true` when `issues` is an empty array, `false` otherwise.
@@starter
function passes(issues) {
  throw new Error("TODO: implement passes");
}
@@tests
check(passes([]), true, "no issues = pass");
check(passes(["low contrast"]), false, "one issue = fail");
check(passes(["a", "b", "c"]), false, "many issues = fail");
@@hint
Tier 1 — concept: an audit passes only when nothing was found wrong; any issue at all fails it.
Tier 2 — approach: reduce the collected issue list to a single pass/fail decision by checking whether it holds anything.
Tier 3 — code: `return issues.length === 0;` — the capstone applies this exact reduction after collecting six possible issues.
@@solution
function passes(issues) {
  return issues.length === 0;
}
@@exercise Write an a11y banner audit
Write `auditBannerA11y(banner)` returning `{ pass: boolean, issues: string[] }`. `banner` = `{ focusTrapped: boolean, focusRestored: boolean, rejectIsButton: boolean, togglesLabeled: boolean, contrastRatio: number, autoFocusAccept: boolean }`. Issues to emit (exact strings): `'focus not trapped'` when `!focusTrapped`; `'focus not restored'` when `!focusRestored`; `'reject not a button'` when `!rejectIsButton`; `'unlabeled toggle'` when `!togglesLabeled`; `'low contrast'` when `contrastRatio < 4.5`; `'auto-focus on accept'` when `autoFocusAccept`. `pass` is true only when `issues` is empty.
@@starter
function auditBannerA11y(banner) {
  throw new Error("TODO: auditBannerA11y");
}
@@tests
const good = { focusTrapped: true, focusRestored: true, rejectIsButton: true, togglesLabeled: true, contrastRatio: 7, autoFocusAccept: false };
check(auditBannerA11y(good).pass, true, "good banner passes");
check(auditBannerA11y(good).issues.length, 0, "no issues");
const bad = { focusTrapped: false, focusRestored: false, rejectIsButton: false, togglesLabeled: false, contrastRatio: 2.1, autoFocusAccept: true };
const res = auditBannerA11y(bad);
check(res.pass, false, "bad banner fails");
check(res.issues.length, 6, "all six issues");
check(res.issues.includes('low contrast'), true, "contrast issue");
check(res.issues.includes('auto-focus on accept'), true, "autofocus issue");
check(auditBannerA11y({ ...good, contrastRatio: 4.5 }).pass, true, "4.5 passes (AA boundary)");
@@hint
Tier 1 — concept: each checklist item is independent — a banner can fail one check and pass the rest, and any single failure fails the audit.
Tier 2 — approach: walk the six properties in the order given, record the exact issue string for each failing one, and only then decide pass/fail from whether anything was recorded; treat the contrast floor as inclusive.
Tier 3 — code: push the exact strings conditionally, e.g. `if (!banner.focusTrapped) issues.push('focus not trapped');`, `if (banner.contrastRatio < 4.5) issues.push('low contrast');`, then `return { pass: issues.length === 0, issues };`.
@@solution
function auditBannerA11y(banner) {
  const issues = [];
  if (!banner.focusTrapped) issues.push('focus not trapped');
  if (!banner.focusRestored) issues.push('focus not restored');
  if (!banner.rejectIsButton) issues.push('reject not a button');
  if (!banner.togglesLabeled) issues.push('unlabeled toggle');
  if (banner.contrastRatio < 4.5) issues.push('low contrast');
  if (banner.autoFocusAccept) issues.push('auto-focus on accept');
  return { pass: issues.length === 0, issues };
}

@@exercise Debug the SPA route-change race
A naive SPA bridge reads consent from the banner component on every render, so re-rendering the same route re-fires the pageview, and a route change during the Accept click reads stale consent. Write `processRouteChange(session, route)` where `session` is `{ analytics: boolean, lastRoute: string | null, fired: string[] }` and the result is `{ emit: boolean, session: <new session> }`. Rules: `emit` is true only when `session.analytics === true` (strict) and `route !== session.lastRoute`; the returned session always records `lastRoute: route` and appends `route` to `fired` only when emitting. Never mutate the input session or its `fired` array.
@@starter
function processRouteChange(session, route) {
  throw new Error("TODO: processRouteChange");
}
@@tests
const denied = { analytics: false, lastRoute: null, fired: [] };
const r1 = processRouteChange(denied, "/cart");
check(r1.emit, false, "denied analytics: no pageview on first navigation");
check(r1.session.lastRoute, "/cart", "route is recorded even when denied, so a later grant on the same route does not retro-fire");
check(r1.session.fired, [], "nothing fired while denied");
const granted = { analytics: true, lastRoute: "/cart", fired: [] };
check(processRouteChange(granted, "/cart").emit, false, "re-render of the same route does not double-count");
const r3 = processRouteChange({ analytics: true, lastRoute: "/cart", fired: [] }, "/checkout");
check(r3.emit, true, "new route with consent emits");
check(r3.session.fired, ["/checkout"], "fired history records the emitted route");
check(processRouteChange({ analytics: "yes", lastRoute: null, fired: [] }, "/x").emit, false, "truthy string is not consent");
check(granted.fired, [], "input session not mutated");
check(granted.lastRoute, "/cart", "input lastRoute not mutated");
@@hint
Tier 1 — concept: a route change is an event that happens once, and consent is a property of the session, not of the component that happens to be mounted.
Tier 2 — approach: decide emission from two independent facts — whether analytics is explicitly consented and whether this route is genuinely new compared with the last recorded route — then always record the route, appending to the history only when emitting, and build a fresh session.
Tier 3 — code: `const emit = session.analytics === true && route !== session.lastRoute; return { emit, session: { analytics: session.analytics, lastRoute: route, fired: emit ? [...session.fired, route] : [...session.fired] } };`.
@@solution
function processRouteChange(session, route) {
  const emit = session.analytics === true && route !== session.lastRoute;
  return {
    emit,
    session: {
      analytics: session.analytics,
      lastRoute: route,
      fired: emit ? [...session.fired, route] : [...session.fired],
    },
  };
}


@@text
## Try it, then eng5 and Lab 12

There is no lab immediately after this lesson. Next is **eng5 (GTM integration)**, then **Lab 12 — CMP Architecture & Performance**, which grades the SPA-awareness, CLS-reservation and cleanup properties this lesson names.

Sandbox check (exploratory, not credited): set the region to **US · Opt-out** and toggle **GPC = true**. Expected: marketing tags flip to BLOCKED and the "GPC Signal Honored" badge appears — consent state outliving a UI change, in miniature. Keyboard-check the banner itself: focus should move into the dialog, trap, and return to the trigger on close.

