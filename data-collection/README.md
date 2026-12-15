# Data collection

> **SAMPLE / FICTIONAL.** Everything in this folder is invented for a teaching example. A real submission must use data you collected yourself.

- `questionnaire.md`: the form used at each water source.
- `field-log.csv`: one row per filled form, typed up the same evening. `data.json` was built from this file.
- `filled-form-F01.md`: an example of one filled form, as it was written in the field.

How `data.json` was made: each CSV row became one object. `price_per_20L` became `pricePer20L` (a number), `days_per_week` and `hours_per_day` became numbers, and the columns `asked`, `how`, `consent` and `notes` stayed here because they are not needed on the page.
