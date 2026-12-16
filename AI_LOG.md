# AI log

> **Example log.** It shows the format and level of detail expected. Your log must describe your own prompts honestly. The two bugs below really happened while this sample was being built.

Tool used: Claude (Anthropic), as a coding assistant.

## The 5 most important prompts

1. **"Build a one-page site for SDG 6 water sources with search, filter, sort, a reduce summary, favourites and a validated form, using plain HTML, CSS and JS only."**
   This gave a first version of all three files. I read every function and checked that each one does one job (`matchesSearch`, `matchesType`, `sortSources`).
2. **"Why should I copy the array before sorting?"**
   `Array.prototype.sort` sorts in place, so sorting the filtered list directly would change it. `sortSources` copies with `[...sources]` first.
3. **"How do I use one click listener for all the star buttons?"**
   The answer explained event delegation with `event.target.closest()`. I used it on `#cards` for both the star and the "Update" button.
4. **"How can a user share the filtered view?"**
   It suggested `URLSearchParams` and `history.replaceState`, which I used to write `readFiltersFromUrl` and `writeFiltersToUrl`.
5. **"Review my project against the assignment brief and list what is missing."**
   The review found the missing "update" feature, a confusing summary tile, the date bug below and a possible id clash. I fixed all four.

## Where the AI was wrong

**Wrong "today" date.** The first version found today's date with `new Date().toISOString().slice(0, 10)`. `toISOString` gives the date in **UTC**, and Nepal is UTC+5:45. So between midnight and 5:45 am in Nepal, "today" was still yesterday, and the form rejected today's date as "in the future". I found it in review and fixed it with `todayLocal()`, which uses `getFullYear`, `getMonth` and `getDate` (local time). I tested it with the browser time zone set to Asia/Kathmandu.

**Ids that could clash.** New records got `id = biggest id + 1`. If `data.json` later gains a record with that same id, the saved record and the new one get mixed up, and so do their favourites. New records now get text ids like `"local-1734312000000"`, and all ids are compared as strings.

## A feature I rewrote myself

The summary panel. The first idea used several separate `filter().length` calls. I rewrote it as one `reduce` in `calculateSummary` that counts shown, treated, free and open-every-day sources and the average paid price in one pass. I also split the confusing "average price (open daily: 8)" tile into two clear tiles.
