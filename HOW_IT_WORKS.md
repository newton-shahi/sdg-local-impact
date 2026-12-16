# How this sample was made, step by step

This file walks through the project in the order you should build yours. Each step names the files and functions to look at. Use it to understand the method, then do every step yourself with your own topic and your own data.

> The data, questionnaire answers, photos and AI log in this repository are **examples**. Do not reuse this topic, ward, questionnaire or any record. Invented data gets zero for Part A.

---

## Step 1. Choose one problem and one area

One SDG, one local problem, one small area. Here: **SDG 6**, "where can people in Ward 4 get drinking water, and is it safe?". Ask yourself: what would a local person *do* with my page? Here they find water open today, compare prices and see if it is safe.

## Step 2. Design the questionnaire before you go out

See [`data-collection/questionnaire.md`](data-collection/questionnaire.md). Every question maps to one field in `data.json`:

| Question | Field | Kind |
|---------|-------|------|
| Name of the source | `name` | text |
| Tole | `tole` | text |
| Type | `type` | **category** (used for the filter) |
| Days per week | `daysPerWeek` | **number** |
| Hours per day | `hoursPerDay` | number |
| Price for 20 L | `pricePer20L` | **number** (used for sort and the chart) |
| Drink, boil or wash only | `quality` | category |
| Date checked | `lastChecked` | date `YYYY-MM-DD` |

Decide the units now ("price for 20 litres"), or your records will not be comparable. Ask for consent to publish, and never record private phone numbers.

## Step 3. Collect, then type up a field log

Fill one form per place ([example](data-collection/filled-form-F01.md)), then type every form as one row of [`field-log.csv`](data-collection/field-log.csv) the same day. The log keeps extra columns (who was asked, how, notes) that the page does not need. [`sources.md`](sources.md) is the public list of where each record came from.

## Step 4. Turn the log into `data.json`

An **array of objects**, one object per record, same keys in every object, numbers stored as numbers (`60`, not `"60"`), and an `id` for each record:

```json
{ "id": 3, "name": "Shrestha jar supplier", "tole": "Bazaar Tole", "type": "Jar water",
  "daysPerWeek": 6, "hoursPerDay": 10, "pricePer20L": 60, "quality": "Treated", "lastChecked": "2026-12-06" }
```

Check it is valid JSON (no trailing commas, double quotes only) before writing any JavaScript.

## Step 5. HTML skeleton (`index.html`)

Build the empty page first: `header > nav`, `main` with one `section` each for the intro, the SDG explanation, the finder and the form, then `footer`. One `h1`; `h2` for each section; `h3` inside cards. The cards container `<div id="cards">` starts **empty**: JavaScript fills it. Every form input has a `<label for="...">` and an error paragraph linked with `aria-describedby`.

## Step 6. CSS, mobile first (`style.css`)

1. Colours as variables in `:root` (and a second set in `.dark` for dark mode).
2. Write the phone layout first, with no media query: everything in one column.
3. `@media (min-width: 600px)`: two card columns, two-column form.
4. `@media (min-width: 1024px)`: three card columns, wider controls row.

Flexbox is used for one-direction rows (the nav, the card header). Grid is used for two-dimensional layouts (the cards, the summary tiles, the form). Test at 360 px and 1280 px in DevTools device mode.

## Step 7. Load the data (`script.js`: `loadSources`)

`fetch("data.json")`, check `response.ok`, then `response.json()`. Wrap it in `try/catch`: if anything fails, `showMessage(...)` tells the user, instead of showing an empty page. Remember that `fetch` does not work on a double-clicked file; use Live Server.

## Step 8. Render cards (`createCard`, `renderCards`)

`createCard` takes one record, **destructures** its fields, and fills an `<article>` with a **template literal**. `renderCards` uses `map(createCard)` and puts all cards in the container at once. Text from users goes through `escapeHtml` so that a name like `<b>` is shown as text, not run as HTML.

## Step 9. Search, filter, sort working together (`getVisibleSources`)

This is the heart of the page, and a favourite viva question. There is **one** function that starts from *all* records every time:

```
allSources
  → filter: matchesSearch (text in name or tole, lower-case)
           AND matchesType (or "all")
           AND (saved only? is it a favourite?)
  → sortSources (copy first with [...], then sort by pricePer20L up or down)
  → visible records
```

Every control (`input` on the search box, `change` on the selects and the checkbox) calls the same `update()`, which runs `getVisibleSources()` and redraws the cards, the summary and the chart. Because each step starts again from the full list, search and filter can never get "stuck".

## Step 10. Summary with `reduce` (`calculateSummary`)

One `reduce` pass over the **visible** records counts: how many are shown, how many are treated, how many are free, how many are open every day, and the total and number of paid prices (for the average). Since `update()` passes the visible list, the summary changes when the search or filter changes.

## Step 11. Event delegation and favourites

There is **one** click listener, on `#cards`. `event.target.closest("[data-action]")` finds which button was pressed, and `.closest(".card").dataset.id` finds which record. Favourites are an array of ids saved with `localStorage.setItem(key, JSON.stringify(array))` and read back with `JSON.parse`. Why delegation? The cards are re-created on every update, so listeners attached to old cards would be lost.

## Step 12. The report form (`validateForm`, `addSource`, `updateSource`)

1. `novalidate` on the form turns off the browser's own pop-ups so we can show our own messages.
2. `readForm` collects values. Empty number fields become `NaN`, not `0`, so a blank price fails the check.
3. `validateForm` returns an object of error messages, one per bad field. `showFormErrors` writes each message under its field and sets `aria-invalid`.
4. If there are no errors: add a new record, or update the one being edited. Save it in `localStorage`; on the next load `mergeLocalRecords` puts these records back on top of `data.json`.
5. New records get ids like `"local-1734312000000"`, so they can never clash with the number ids in `data.json`.

## Step 13. Accessibility pass

Keyboard only: Tab reaches the skip link, every control, every star and every update button; focus is always visible. Alt text on every image. Lighthouse Accessibility 90+ (see `lighthouse.png`).

## Step 14. Publish and analyse (`NETWORK.md`)

Push to GitHub, turn on Pages, open the live site, then record what DevTools shows: status codes, headers, the second load (cache or 304), the URL parts and `nslookup`.

## Step 15. Commit as you go

Commit after every small step above, on the days you actually do the work. The brief needs **12+ commits on 5+ different days**. *This sample was built in a short time and its history does not show that spread. Yours must.*

---

## Practise for the viva with this sample

Try these changes yourself. Each one takes a few lines:

- Make the search also match `type`. (`matchesSearch`)
- Sort by `hoursPerDay` instead of price. (`sortSources` and the `<option>` values)
- Add a rule: hours per day × days per week must be at most 100. (`validateForm`)
- Change the laptop card grid from 3 columns to 2. (the 1024 px media query)
- Add a summary tile for "not safe to drink". (`calculateSummary` and `renderSummary`)
