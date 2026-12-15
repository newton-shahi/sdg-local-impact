# AI log

> Sample log for the teaching example. A student's log must describe their own prompts honestly.

Tool used: Claude (Anthropic), as a coding assistant.

## The 5 most important prompts

1. **"Build a one-page site for SDG 6 water sources with search, filter, sort, reduce summary, favourites and a validated form, plain HTML/CSS/JS only."**
   Gave a first version of all three files. I read every function and renamed some so each one does one thing (`matchesSearch`, `matchesType`, `sortSources`).
2. **"Why does my sort change the original array?"**
   Learned that `Array.prototype.sort` sorts in place. I now copy with `[...sources]` before sorting.
3. **"How do I use one click listener for all the star buttons?"**
   Explained event delegation with `event.target.closest()`. Used it on `#cards`.
4. **"How can a user share the filtered view?"**
   Suggested `URLSearchParams` and `history.replaceState`. Added `readFiltersFromUrl` and `writeFiltersToUrl`.
5. **"Check my page for accessibility problems."**
   Pointed out missing labels for the error messages. I added `aria-describedby`, `aria-invalid` and a skip link.

## Where the AI was wrong or unhelpful
For the form, the first suggestion used `Number(value)` on empty inputs. `Number("")` is `0`, so an empty price field passed validation as "free". I found it by submitting the form with the price blank. I fixed it with `numberOrNaN`, which turns an empty field into `NaN` so the check fails.

## A feature I wrote or rewrote myself
The summary panel. The AI used four separate `filter().length` calls; I rewrote it as a single `reduce` in `calculateSummary` that counts shown, safe, free and open-daily sources and the average paid price in one pass.
