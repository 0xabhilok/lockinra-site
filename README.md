# lockinra-site

The public website for **LockinRa** — [lockinra.xyz](https://lockinra.xyz) — and the home of its public
releases. The app itself lives in a private repo; every downloadable build is published here under
[Releases](https://github.com/0xabhilok/lockinra-site/releases).

---

## Downloads

**843 total downloads** across every channel, as of 2026-12-21.

| Channel | Downloads | Share |
| --- | ---: | ---: |
| GitHub Releases — public (`lockinra-site`) | 600 | 71% |
| GitHub Releases — private repo (draft/staging) | 141 | 17% |
| [Microsoft Store](https://apps.microsoft.com/detail/9N6KKXPCV2JW) (Windows) | 102 | 12% |
| **Total** | **843** | |

### Over time

```mermaid
xychart-beta
    title "GitHub downloads — per release (bars) and running total (line)"
    x-axis ["Jun 19", "Jun 24", "Jun 27", "Jul 3", "Jul 11", "Jul 17", "Jul 18", "Aug 4", "Aug 14", "Aug 22", "Dec 17"]
    y-axis "Downloads" 0 --> 780
    bar [12, 20, 30, 16, 9, 7, 9, 64, 64, 372, 138]
    line [12, 32, 62, 78, 87, 94, 103, 167, 231, 603, 741]
```

Read this as *downloads attributed to the release published on that date*, not downloads that happened
on that date — GitHub reports one lifetime counter per file and no timestamps, so a v1.0.0 download
could have happened yesterday. Jul 17 combines v1.5.0 and its same-day hotfix v1.5.1. Counts include
both public `lockinra-site` releases (600) and private-repo draft releases for matching tags (141). The
Microsoft Store's 102 is a single lifetime figure with no date breakdown, so it can't be plotted here.

### By release

| Release | Date | Windows | macOS | Linux | Total |
| --- | --- | ---: | ---: | ---: | ---: |
| v1.9.1 — Faster startup, Bloom onboarding, Memory Graph & AI polish | 2026-12-17 | 38 | 60 | 40 | **138** |
| v1.9.0 — Glass Notes, lock-in that actually blocks, and capture from anywhere | 2026-08-22 | 114 | 148 | 110 | **372** |
| v1.8.0 — macOS you can actually open, and Notes that think with you | 2026-08-14 | 22 | 25 | 17 | **64** |
| v1.7.0 — first macOS build, Linux brought current | 2026-08-04 | 22 | 23 | 19 | **64** |
| v1.6.0 | 2026-07-18 | 9 | — | — | 9 |
| v1.5.1 — same-day hotfix | 2026-07-17 | 3 | — | — | 3 |
| v1.5.0 | 2026-07-17 | 4 | — | — | 4 |
| v1.4.0 | 2026-07-11 | 9 | — | — | 9 |
| v1.3.0 | 2026-07-03 | 9 | — | 7 | 16 |
| v1.2.0 | 2026-06-27 | 27 | — | 3 | **30** |
| v1.1.0 | 2026-06-24 | 16 | — | 4 | 20 |
| v1.0.0 | 2026-06-19 | 12 | — | — | 12 |

50% of all GitHub downloads belong to v1.9.0 (372 downloads — 281 public, 91 private), followed by
v1.9.1 (138 downloads — 118 public, 20 private) and v1.8.0 (64 downloads — 34 public, 30 private).
Windows was the only platform available for the first two releases and again for v1.4.0–v1.6.0, so the
platform totals below are not a like-for-like comparison — see the multi-platform releases
(v1.7.0–v1.9.1) for like-for-like adoption across OSes.

### By platform

| Platform | GitHub | Store | Total | Share |
| --- | ---: | ---: | ---: | ---: |
| Windows | 285 | 102 | **387** | 46% |
| macOS | 256 | — | 256 | 30% |
| Linux | 200 | — | 200 | 24% |

On GitHub alone, macOS (256) and Linux (200) together outpace Windows (456 vs 285). Across
v1.7.0–v1.9.1 — the releases offered on all three platforms simultaneously — macOS leads with 256
downloads, followed by Windows (196) and Linux (186).

### By installer format

| Format | Platform | Downloads | Share |
| --- | --- | ---: | ---: |
| `.exe` (NSIS) | Windows | 192 | 26% |
| `.dmg` | macOS | 184 | 25% |
| `.AppImage` | Linux | 125 | 17% |
| `.zip` | macOS | 72 | 10% |
| `.msi` | Windows | 49 | 7% |
| `.appx` | Windows | 44 | 6% |
| `.deb` | Linux | 40 | 5% |
| `.rpm` | Linux | 35 | 5% |

The `.exe` is what the site's Windows download button points to, which is a large part of why it
dominates; `.dmg` and `.AppImage` lead on macOS and Linux. The 44 `.appx` downloads (16 public, 28
private) are the store package pulled straight from GitHub — separate from the 102 the Store counts
itself.

### Bandwidth

**199.2 GB** (185.5 GiB) served across GitHub Releases — **158.8 GB** (147.9 GiB) from 54 public
installer assets and **40.4 GB** (37.6 GiB) from 31 private-repo installer assets. Individual
installers run 189–363 MB, median 272 MB.

---

## Release cadence

| | |
| --- | ---: |
| Releases published | 12 |
| First → latest (v1.0.0 → v1.9.1) | 181 days |
| Average gap between releases | 16.5 days |
| Longest gap | 117 days (v1.9.0 → v1.9.1) |
| Shortest gap | same day (v1.5.0 → v1.5.1 hotfix) |
| Installer assets published | 54 (public) + 31 (private drafts) |

## Repo traffic

Rolling 14-day window on `lockinra-site`, as of 2026-12-21 — GitHub keeps no longer history, and
reading it needs push access on the repo.

| | Total | Unique |
| --- | ---: | ---: |
| Clones | 42 | 29 |
| Views | 42 | 2 |

Top referrers: `github.com` (14 views, 2 unique), `lockinra.xyz` (1 view, 1 unique).

---

## Counting notes

- GitHub numbers are **installer assets only** across both public `lockinra-site` releases (600) and
  private-repo draft releases (141) — 37 non-installer metadata downloads (`SHA256SUMS.txt` × 36 and
  `SOURCE-COMMIT.txt` × 1) are excluded. Including them, the raw combined GitHub asset total is 778
  (624 public, 154 private).
- GitHub counts every fetch of a file, so re-downloads, mirrors, CI pulls and bots are in there too.
  There is no unique-downloader figure and no per-day breakdown.
- The **Microsoft Store** figure (102, last checked 2026-11-25) is read from Partner Center and has to
  be updated by hand — there is no API behind it here. It is lifetime installs, undated.
- Percentages are rounded, so columns may not total exactly 100.
- Website visitor figures from Cloudflare Web Analytics are not included here.

### Refreshing these numbers

```bash
gh api repos/0xabhilok/lockinra-site/releases --paginate --jq '[.[].assets[] | select(.name != "SHA256SUMS.txt" and .name != "SOURCE-COMMIT.txt") | .download_count] | add'
```

Per release:

```bash
gh api repos/0xabhilok/lockinra-site/releases --paginate --jq '.[] | "\(.tag_name)\t\(.published_at[0:10])\t\([.assets[] | select(.name != "SHA256SUMS.txt" and .name != "SOURCE-COMMIT.txt") | .download_count] | add // 0)"'
```

Traffic:

```bash
gh api repos/0xabhilok/lockinra-site/traffic/clones --jq '{total: .count, unique: .uniques}'
```

---

## The site

GitHub Pages serves the static files at the root of `main` on the domain in `CNAME`. Keep `CNAME`, the homepage verification tag, the web manifest and `install-macos.sh` when refreshing the site.

The pricing page previews lifetime prices in USD and INR. Its dialog links to the free download. Keep checkout disabled until the payment and license delivery service is ready and the public desktop release can activate licenses. Keep server code, credentials and signing keys outside this repository.

| File | Page |
| --- | --- |
| `index.html` | Landing page |
| `students.html`, `developers.html`, `detox.html` | Use cases |
| `extension.html`, `extensions/` | Focus Helper installation, generic browser packages and checksums |
| `pricing.html`, `activate.html` | Price preview and offline activation instructions |
| `download.html` | Downloads hub — all three platforms |
| `windows.html`, `mac.html`, `linux.html` | Platform-specific install guides |
| `support.html` | Support page |
| `privacy.html` | Privacy policy |
| `sitemap.xml`, `robots.txt`, `site.webmanifest` | Site metadata |
| `style.css`, `alpine.css`, `chapters.css`, `motion.css`, `journey.css` | Themes, responsive layouts and animation |
| `site.js`, `journey.js`, `store.js`, `pricing.js` | Navigation, search, guides, film chapters, downloads and pricing |
| `alpine.js`, `sky.js`, `preview.js`, `work.js`, `audio.js`, `ui.js` | Interactive demos and shared controls |
| `assets/` | Artwork, demo video, desktop screenshots, social image, fonts and licenses |
