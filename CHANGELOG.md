# Changelog

All notable changes to ConsentLab are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-23

### Added

- Learning objectives for all 31 lessons, and "Sources & check date" footers
  (checked 2026-12-21) on fast-moving lessons covering standards, vendor APIs,
  and enforcement guidance.
- New verifier guards, all wired into `npm run verify`: a `verify-labs` guard
  for labs, capstones, and the review bank; negative tests for
  `complianceScan`; a Lab 14 drift guard; an engine-gating check; a
  memoization check; and a `dist/index.html` relative-path check that also
  runs as part of `npm run build`.
- Sandbox levers (region, GPC, policy version, notice, ad matching, and the
  consent receipt) persist under the progress key, so a stale-receipt demo
  survives a reload.

### Changed

- **Curriculum correctness.** US state law now distinguishes sale from
  sharing, teaches sensitive personal information as Right to Limit (not
  opt-in), and covers the full range of minor opt-in ages. A single retention
  model is taught throughout: 12-month opt-out re-ask, 13-month TCF cap, and
  purpose-specific evidence. Japan (APPI) content downgrades the unconfirmed
  2026 amendment and qualifies the Art. 28 / allow branches; Project 5 now
  includes a Japan APPI branch. TCF teaching is rebuilt on live GVL names
  with the Purpose 1 vendor-consent gate, and GPP/USP teaching uses one
  consistent semantics for TCF 2.4, GPP 1.0, legacy USP, and GPC as separate
  layers. Privacy Sandbox is taught as deprecated with its removal history,
  ITP is taught under the WebKit version model, and embeds/facades are gated
  by URL host — click-to-load is no longer presented as consent. Server-side
  and hashed-data overclaims are corrected, Consent Mode / blocking
  conventions and the consent-category vocabulary are unified, and the
  global-law map and other factual errors were fixed in a batch pass.
- **Consent-engine hardening.** `complianceScan` now derives its verdicts
  from the actual network snapshot instead of context flags or fresh gating
  calls. Consent staleness is enforced inside `trackerStatus`, so a stale
  receipt cannot gate a tracker on a direct call. Lab 14 now has a single
  source shared by the app and the verifier, so the shipped solution is what
  gets graded. The lesson parser strips a UTF-8 BOM and is shared with the
  verifier.
- **Teaching-quality pass.** The web, law, engineering, adtech, audit, and
  Japan tracks were rewritten to teach jurisdiction, decoding, debugging,
  and decision reasoning rather than definitions alone. Lesson and review
  flashcards are now scenario cards; review answer keys were corrected and
  per-distractor explanations added. Lab and capstone verification is
  behavioral and diagnostic, and the review bank is application-focused and
  requeues misses.
- **UX, accessibility, and mobile.** The right pane can be reopened at
  1024–1279px and short viewports no longer crush the sandbox. Overlays got
  keyboard/focus/ARIA handling with `aria-live` announcements; headings,
  tabs, toggles, and labels use real semantics; targets, contrast, input
  size, focus rings, and reduced motion were fixed; and the banner viewport,
  guards, and overflow issues were addressed.
- **Performance.** The store is memoized so typing in one editor no longer
  re-renders unrelated consumers, and CodeMirror is deferred until an editor
  mounts. The eager curriculum bundle is kept deliberately, with the
  rationale and measured sizes recorded.
- **Packaging.** Linux packaging (AppImage, deb, tar.gz) and a
  tag-triggered release workflow, the desktop window-class naming, and the
  app icon.

### Fixed

- Exercise starters now pass the "correctly failing" check only by throwing
  a `TODO`-style error or failing an assertion; a syntax error fails
  `npm run verify` instead of passing as a correctly failing starter.

## [1.0.0] - 2026-12-18

### Added

- Initial release: interactive consent-engineering course with a live
  sandbox, Japan/APPI track, and Windows packaging.
