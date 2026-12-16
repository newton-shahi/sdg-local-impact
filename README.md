# Water Finder Ward 4 (SDG 6: Clean Water)

> **Sample project with FICTIONAL data.** This is a teaching example for Web Technology (BIT60124), Assignment 1. The ward, the sources, the questionnaire answers and the field log are all made up.
>
> **Students: start with [HOW_IT_WORKS.md](HOW_IT_WORKS.md).** It explains the method step by step. Do not reuse this topic, ward, questionnaire, data or photos. Your data must be real and collected by you, or Part A gets zero.

**Live site:** https://newton-shahi.github.io/sdg-local-impact/

## SDG and problem
SDG 6 asks for safe, affordable drinking water for everyone by 2030. In Ward 4 the public taps run only two or three days a week, so families queue before dawn, pay for jars or tankers, or drink from unsafe wells.

## Who it helps
A resident who needs water today: where to get it, when it is open, what 20 litres cost, and whether it is safe to drink.

## Features
- Cards built from `data.json` with `fetch()` (16 records, 9 fields each)
- Search by name or tole as you type, filter by type, sort by price both ways
- Summary panel computed with `reduce` (count, treated, free, average paid price, open every day), updates with every filter
- Save favourites (★) in localStorage, plus a "Saved only" filter
- "Report a new water source" form with JavaScript validation and messages next to each field
- "Update this source" on every card loads it into the same form; new and updated records are kept in localStorage
- One click listener on the card container (event delegation)
- Friendly messages when nothing matches or `data.json` fails to load
- Stretch: CSS-only bar chart of prices, dark mode remembered in localStorage, shareable filters in the URL (`?type=Tanker&sort=price-asc`)

## Files
| File | What it is |
|------|-----------|
| `index.html`, `style.css`, `script.js` | The page |
| `data.json` | The 16 records |
| `data-collection/` | Questionnaire, filled form example, field log (CSV) |
| `sources.md` | Where each record came from |
| `NETWORK.md` | Unit 1 analysis: HTTP, headers, caching, URL, DNS |
| `AI_LOG.md` | How AI was used |
| `HOW_IT_WORKS.md` | Step-by-step guide to how this sample was built |
| `lighthouse.png` | Lighthouse report of the live site |
| `screenshots/` | DevTools screenshots used in NETWORK.md |

## Run locally
`fetch()` does not work from a double-clicked file. Use VS Code Live Server, or run `python -m http.server` in this folder and open http://localhost:8000.

## Images
The photos in `images/` are AI-generated example images for this sample project. A real submission should use your own photos of the places you visited.

## Commit history
This sample was built over a short time, so its commit history does **not** show the 12+ commits on 5+ different days that the brief requires. Yours must: commit after each small step, on the days you do the work.
