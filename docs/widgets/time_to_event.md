# Time to event

_Created 2026-12-26 · Updated 2026-12-26_

## What it does

It follows each subject from a start date to the event, such as death, or to the day follow-up stopped. From that it
gives:

| For each group | What it is |
| --- | --- |
| Subjects, events, person-days | How many were followed, how many had the event, and the days they were followed, added up |
| The Kaplan–Meier curve | The share still without the event on each day, with its 95% interval |
| The median | The first day half or more have had the event, or not reached |
| The risk by a day | The share who had the event by that day, with its 95% interval |

With a column to compare groups by, it also gives the **log-rank test**: whether the curves differ.

It is a step that **takes a table** (`records`), one row per subject, and **gives a table**, one row per group and day
on which an event or a censoring happened. It sits under **Epidemiology**.

## How to use it

1. Connect a table with one row per subject to **Time to event**.
2. Press **Configure…**.
   - **Time starts at**: a date column, such as the date of onset or of admission.
   - **Time ends at**: a date column, when the event happened or follow-up stopped, such as the date of death or of
     discharge.
   - **The event is recorded in**: a column such as the outcome. Tick the values that mean the event happened.
   - **Follow-up ends on**: the day the data were cut. A subject without the event and with no end date is followed to
     here.
   - **One curve per value of**: a column to compare groups by, such as age group or sex.
   - **The risk by these days**: days from the start, such as `14, 28`.
3. The preview beside the settings shows the words and the table the last run's records make. Press **Apply**.
4. Connect the result to **Table** to show it, or to **Chart** to draw the curve. In Chart's **Configure…**, choose
   **Middle line and its range**: **day** along the bottom, **lower 95%**, **survival** and **upper 95%** as the low,
   the middle and the high, **Colour by** the group column, and tick **As steps**.

## How the numbers are worked out

- Time is counted in whole days from the start date to the end date. A date with a time of day is read by its date.
- A subject without the event is **censored** on their last day: they count as at risk until then, and not after.
- On a day with both an event and a censoring, the event is counted first, so the censored subject is still at risk.
- The 95% interval is the exponential Greenwood interval. It stays between 0 and 1. On a day the curve is at 1 or 0,
  there is no interval.
- The median is the first day the curve is at one half or below. A curve that is exactly one half, which a small
  group can reach, counts as one half, however the computer rounds it.
- The log-rank test compares the events seen in each group with the events expected if the curves were one.

## Subjects left out

A subject who cannot be timed is left out, and the step says how many and why:

- no start date, or a start that is not a date;
- an end that is not a date;
- the event without an end date;
- no end date and no follow-up date;
- an end before the start.

A subject with nothing in the group column forms a group of its own, named **No** and the column.

## What it will not do

- It does not say by how much the curves differ. The log-rank test gives no hazard ratio.
- It does not adjust for other columns.
- It assumes a censored subject had the same chance of the event as those still followed. It cannot check that.

## History

### 2026-12-28 · Whole days only (0.1.2)

**Fixed:** A day to read the risk at must be a whole number of days, as the receipt writes it; 1.5 was taken.

### 2026-12-26 · A curve at one half is at one half (0.1.1)

**Fixed:** a curve exactly at one half could be held a little above it by the computer's rounding, and the median was
then given as the next event day. It is now the day the curve reaches one half.

### 2026-12-26 · Added (0.1.0)

Follows each subject from a start date to the event or the end of follow-up: person-days, the Kaplan–Meier curve with
its interval, the median, the risk by chosen days, and the log-rank test between groups.
