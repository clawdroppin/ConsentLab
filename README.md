<div align="center">

# 🍪 ConsentLab

**Master cookie consent engineering — learn a concept. Apply it in a lab. Build a CMP. Pass the audit.**

One ordered path through consent engineering: **31** bite-sized lessons, **14** hands-on labs and
**5** capstone projects — every step verified by *real code execution*, not multiple-choice clicks.
Includes a **live consent sandbox** that runs *your* banner against a simulated ShopDemo site
with Network/Storage/Audit DevTools, and a full **Japan (APPI) track** — the only learning path
that treats 外部送信規律 notice-first consent as a first-class regime.

[![Live demo](https://img.shields.io/badge/live%20demo-GitHub%20Pages-22d3ee?style=for-the-badge)](https://clawdroppin.github.io/ConsentLab/)
[![Download](https://img.shields.io/badge/download-Windows%20%2B%20Linux-0078d6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/clawdroppin/ConsentLab/releases/latest)
![Lessons](https://img.shields.io/badge/lessons-31-f59e0b?style=for-the-badge)
![Labs](https://img.shields.io/badge/labs-14-f97316?style=for-the-badge)
![Exercises](https://img.shields.io/badge/graded%20exercises-83-a855f7?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge)

<img src="docs/screenshots/home.png" alt="ConsentLab roadmap with the live sandbox running on the right" width="100%">

**[▶ Launch the web app](https://clawdroppin.github.io/ConsentLab/)** ·
**[⬇ Download for Windows](https://github.com/clawdroppin/ConsentLab/releases/latest)** ·
**[🤖 AI-agent guide](AGENTS.md)**

</div>

---

## What is this?

ConsentLab is a self-guided course **and** a working laboratory for the discipline of
*consent engineering* — the part of privacy engineering that decides, in code, which tracker may
fire, on what legal basis, with what evidence.

It is built around one idea: **you cannot click your way to competence.** Every lesson ends in
exercises graded by executing your JavaScript against real test suites; every lab ships a
verifier; the sandbox shows you the *consequence* of each decision (requests fired, cookies set,
audit findings) the moment you change your code.

## Why it's different

- **Real execution, real feedback.** 83 graded exercises run your code in-browser (`check` /
  `deepEqual` harness). Starters always fail; reference solutions always pass — verified in CI.
- **The sandbox runs *your* banner.** Your Lab 2 markup is injected into a simulated e-commerce
  site; its buttons drive the consent engine. Per-category "save my selections" payloads are
  honored, dismissal ≠ consent, refusal is stored as evidence.
- **Three regimes, one engine.** 🇪🇺 EU prior opt-in · 🇺🇸 US opt-out + GPC · 🇯 notice-first
  (APPI + 外部送信規律). Switch region live and watch the same trackers change legality —
  including an **Article 31 matching** simulator and stale-policy re-prompting.
- **A Japan track nobody else has.** 5 bilingual EN/日本語 lessons + a lab that makes you write a
  Japan-aware `decide()` gate table (sensitive → Art. 31 matching → Art. 28 cross-border →
  external-send notice → allow).
- **Spaced repetition built in.** Leitner flashcards (0/1/3/7/16/35-day intervals), quizzes,
  type-the-answer drills and timed exams — curated bank *plus* every lesson's own cards.
- **Offline-first.** The whole curriculum ships in one bundle; the Windows builds need no server.

## See it

| Roadmap & live sandbox | Japan regime, live | Lab 14: write the engine |
|---|---|---|
| <img src="docs/screenshots/home.png" width="320"> | <img src="docs/screenshots/japan-sandbox.png" width="320"> | <img src="docs/screenshots/lab14.png" width="320"> |

## Get it

| Way | What you get | Link |
|---|---|---|
| 🌐 **Web app** | Full course in the browser; progress saved per-browser (`localStorage`) | [clawdroppin.github.io/ConsentLab](https://clawdroppin.github.io/ConsentLab/) |
| 🪟 **Windows installer** | `ConsentLab-1.0.0-Setup.exe` — wizard install, desktop + Start-menu shortcuts | [Releases](https://github.com/clawdroppin/ConsentLab/releases/latest) |
| 🎒 **Windows portable** | `ConsentLab-1.0.0-Portable.exe` — single exe; **progress saved in a `ConsentLab-data` folder next to it** (USB-stick ready) | [Releases](https://github.com/clawdroppin/ConsentLab/releases/latest) |
| 🐧 **Linux AppImage** | `ConsentLab-1.0.0.AppImage` — runs on any distro, no install; **progress saved in a `ConsentLab-data` folder next to it** (USB-stick ready) | [Releases](https://github.com/clawdroppin/ConsentLab/releases/latest) |
| 📦 **Linux deb / tar.gz** | `consentlab_1.0.0_amd64.deb` (Debian/Ubuntu) · `consentlab-1.0.0.tar.gz` (any distro) | [Releases](https://github.com/clawdroppin/ConsentLab/releases/latest) |
| 🧑‍💻 **From source** | `git clone` → `npm i` → `npm run dev` | below |

> AppImage tip: `chmod +x ConsentLab-1.0.0.AppImage` first if needed; on systems without FUSE
> (some containers/WSL) run `./ConsentLab-1.0.0.AppImage --appimage-extract-and-run`.

### Run from source

```bash
git clone https://github.com/clawdroppin/ConsentLab.git
cd ConsentLab
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # typecheck + production bundle (dist/)
npm run verify     # grade every lesson solution & starter + Lab 14 engine
npm run desktop    # run the Electron desktop app against dist/
npm run dist:win   # build Windows installer + portable exe (release/)
npm run dist:linux # build Linux AppImage + deb + tar.gz (release/)
```

## The path (50 steps, nothing locked)

| # | Stage | You'll be able to… |
|---|---|---|
| 1 | **Foundations — How the Web Actually Works** | explain exactly what a browser stores, who can read it, and why every tracking request *is* a consent decision in disguise |
| 2 | **The Law — Rules a CMP Must Encode** | take any scenario — EU, US, UK, Japan — and state the legal basis, required UX and failure mode |
| 3 | **Engineering — Build the Consent Engine** | build a prior-blocking CMP: state, versioning, revocation, Consent Mode v2, tag-manager integration, embeds & facades |
| 4 | **AdTech — Protocols & Signals** | decode TCF 2.2 and GPP strings, honor GPC before first paint, route consent server-side, explain post-cookie identity |
| 5 | **Auditing — Prove It Works** | run a cookie audit with DevTools evidence, write DPAs/ROPA/DPIA artifacts, handle incidents & DSARs |
| 6 | **Japan — APPI & Consent 🇯🇵** | run a Japan-aware flow: cookies as 個人関連情報, Art. 31 matching gates, Art. 28 transfers, 外部送信規律 notice-first defaults |
| 7 | **Capstones** | ship a production-shaped CMP: mini SDK, embeds, vendor due diligence, launch-readiness audit |

Plus a **Review** mode (flashcards / quizzes / drills / exams) that merges a curated 68-card bank
with every lesson's own 250 cards, and a downloadable **certificate** at 100% mastery.

## How it works

| Piece | Role |
|---|---|
| `src/content/lessons/**.md` | The curriculum source. One markdown file per lesson with `@@`-markers for quizzes, drills, flashcards and graded exercises (see [AGENTS.md](AGENTS.md)). |
| `src/content/labs.tsx`, `projects.tsx` | 14 labs + 5 capstones, each with starter code, a verifier, hints and a reference solution. |
| `src/engine.ts` | The consent decision core: tracker registry, regime logic (EU/US/JP), GPC, stale-receipt invalidation, network/cookie snapshots, compliance scan. |
| `src/store.tsx` | Single state machine: region, GPC, policy version, consent record, audit log, progress persistence. |
| `src/components/Sandbox.tsx` + `DevTools.tsx` | The ShopDemo surface (light mode, deliberately "a real website") + Network/Storage/Audit tabs. |
| `electron/main.cjs` | Windows desktop shell; portable builds keep progress in `./ConsentLab-data`. |
| `scripts/verify-*.mjs` | Standalone graders used by `npm run verify` and CI. |

Design language: dark IDE chrome for the editor and inspector, clean light mode for the simulated
store — so "the site" and "the tooling" never blur together.

## For AI agents & contributors

- **[AGENTS.md](AGENTS.md)** — the complete authoring guide: lesson markdown grammar, engine
  invariants, verification workflow, packaging notes, and the mistakes that have already been made
  (so you don't make them again).
- Issues & PRs welcome. `npm run verify` must pass; the CI Pages deploy runs it for you.

## License

[MIT](LICENSE) © 2026 clawdroppin

<sub>ConsentLab simulates tracker behavior for teaching; it makes no legal claims about any real
site. The Japan track reflects APPI + 電事法 27-12 guidance as of 2026 — always confirm with counsel
before shipping compliance code.</sub>
