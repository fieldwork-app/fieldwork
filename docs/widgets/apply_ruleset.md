# Apply ruleset

_Created 2026-11-08 · Updated 2026-12-28_

**Rules over records.** Each rule says *if* some conditions hold *then* a record gets a category, such as a band, or a
new value computed from its columns. The rules are written in the step's dialog, or read from a published ruleset.

## What it does

It checks every rule against every record and gives each record what the rules concluded, as new columns. A record no
rule matched keeps no conclusion, and the run says how many.

## What you connect

**Records**: a table, points or polygons. Connect them to the step's records port on the canvas; what you connect sets
which. Where a published ruleset is chosen, it takes the records it declares. A table imported **wide**, one row per subject and a column per variable,
is read that way: one record per subject, its columns as the file named them. It gives back the same records with the
new columns.

## How to use it

**Configure…** opens the step's dialog. On a new step, choose a published ruleset, or *Write rules for this step*, and
**Apply**: rules of your own open in the rules dialog. There, **Records and columns** comes first: how the records
arrive, each column's kind and its unit. Then the settings, the rules, and the otherwise. Nothing changes until
**Apply**.

**Say what the rules do.** In the rules dialog, **What these rules do** takes a few sentences in your own words. The
Inspector shows them under the step's sentence, as **What it does.**, and they are kept in the rules' JSON. A published
ruleset shows its own.

**As SQL**, a tab of **Configure…** — the rule editor for rules written here, the ruleset dialog for a published one —
shows the query that gives the step's table in SQLite, once the table has arrived. **Run it** runs that query over the
table on the input port and says whether its rows are the table these rules make. It writes nothing to the workflow and
leaves no step behind. Where the rules are concluded by the reasoner, a dialog cannot run them, so there is no button
and the tab says which of the two reasons applies. The query is coloured by what each piece is: the words that open a clause — **SELECT**, **FROM**, **WHERE**, **GROUP BY** — in the strongest ink and the heaviest weight, since a query is read by its shape first; the other words SQL reserves in a quieter slate; your own column and table names, the text it compares against, numbers, and the comment lines the query carries. A keyword is bold as well as coloured and a name keeps its quotes, so nothing is told by colour alone. Each
new column is a `CASE`: the value of the rule that matches, the column left as it was where two matching rules
disagree, and its otherwise where no rule gives one. A rule that reads what another rule concludes, such as a level
computed from a baseline another rule computes, is computed in a query around the one that gives it. Where SQL cannot
say what the step does, such as rules that conclude from each other in a circle, a previous row, a sort or a date, the
section says so and shows no query. It changes
nothing; copy it to run elsewhere.

A **published ruleset with a contract** shows the contract's checks as a query of their own, above the rules': a row
for each key column it declares that the table lacks, and each value outside a set it declares, with how many rows
hold it. **Query tables** runs it as it is. The unit is the table's stated unit, not in its rows, so the query names it
and does not check it.

**A published ruleset reads named columns.** Under **Which column holds each**, each input the ruleset declares has a
menu of your records' columns; left as it is, the ruleset's own column name is read. *7-1-7 timeliness* reads four
dates, emergence, detection, notification and early response complete: on a line list such as MERS-CoV, South Korea,
2015, choose `dt_onset`, `dt_diag` and `dt_report` for the first three. A chosen column the records do not carry stops
the run, naming the columns they do. The run's record states which column was read for each input.

**Each part of a rule is a block**, with its word and its colour, so a rule's shape reads at a glance:

| Block | What it decides |
| --- | --- |
| **if** (blue) | A column, a comparison (see *Comparisons* below) and a value: a typed number or one of the step's settings |
| **+ and** | Conditions in one *if* block, which must all hold |
| **or** (purple) | An alternative *if* block, any of which will do |
| **then** (green), a category | A new column and the value a matching record gets: *band* is *Short* |
| **then**, a computed value | A new column and a sum: *houses without a death* is *houses* minus *deaths*. Plus, minus, times or divided by; each side a column, a value another rule computed, or a typed number |
| **otherwise** (amber) | A column's value for a record no rule gave one: *class* is *Cannot be classified* |

**Make bands…** writes the rules for bands of a number: choose the number column, the value the first band starts at,
and the cut points, rising. *0* and *1, 5, 10, 15* write five rules, *0*, *1 to 4*, *5 to 9*, *10 to 14* and *15 and
over*, each at least its lower bound and less than its upper: no gap and no overlap. Whole numbers are labelled as age
bands are written; decimals *1.5 to under 3*. The rules are then ordinary rules, to read and change; a value below the
start gets no band.

Each block also has its own edge, solid, dotted, double or dashed, so the blocks are told apart without colour.
**The comparison in a condition is keyed by its family** the same way: comparisons of numbers (*is more than*, *is at
most*, *is less than*, *is at least*) teal; *is* and *is not* slate; *is recorded* and *is not recorded* rose, with a
dotted edge.

**A rule can read a category another rule gave.** Once a rule concludes *lab* is *positive*, *lab* is offered as a
column a condition can read, by that name. A category reads in the table as it was typed: *Cannot be classified*.

**Is not** matches a recorded value that differs: *rash is not No* matches *Yes* and *Unknown*. A value not recorded
never matches *is not*; ask *is not recorded* for that.

**Otherwise**, one per column, gives the column a value where no rule did. It waits for the columns its rules read: a
*class* read from *lab result* takes its otherwise only after *lab result* has had its own. So an ordered
classification, such as WHO's for measles, is written as columns in stages, each a few rules and an otherwise. The
rulesets worked example builds one, *Which suspected cases meet the case definition?* An
otherwise never settles two rules that disagree: that record stays without a value, and is named.

**+ Add a value computed for every record** writes a rule with no condition: every record gets the value.

**A new column states its unit**, and what it measures, in the two boxes after the sum: *deaths per 10,000 houses*.
The table the step gives out carries both. A new column without a unit is said in the dialog and the run.

**Settings.** *+ Add a setting* gives the step a number the rules compare against, such as a fever threshold of 38
degrees Celsius: a name, a value and a unit. A condition then reads *temperature_c is more than fever*, and the
threshold can be changed without rewriting a rule.

**Kinds.** Each column is read as a number, a date, a category, or true or false, offered from its values and changed
under *Records and columns*. **A date** is written year-month-day; one date minus another gives **days**, said as the new
column's unit: a serial interval, or the days from onset to report. A date is not added to, multiplied, or compared with
a number, and a day that does not exist, such as 1861-02-30, is reported unreadable rather than moved into March. A file that stores counts as text, "34", offers them as a category: say they are a number, and
the text is reported unreadable at the run. The step's warning, and **Data quality** on the step the records come
from, offer **Read N values as numbers**. The file is not changed, and Undo takes it back.

**A date and time.** A column can be read as a date and time, written `1940-04-19T00:30`. Where a line list writes the
date and the time apart, and not in that form, a rule puts them together: choose **a date and time** as the
conclusion, then the date column and how it writes dates (*month/day*, *day/month*, either with the year, or
*year-month-day*), the year where the column has none, and the time column on its clock (*12-hour*, as `8:00 PM`, or
*24-hour*, as `20:00`). Where every record shares one date the source gives, such as the evening of a church supper,
choose *one date for every record* and type it. A value that does not fit what was declared is never guessed: the
record gets no date and time, and the step says which record and what it saw, such as `"12:00 AM*" is not a 12-hour
time`. Times have no time zone: they are the record's local times, as written. One date and time minus another names
its unit, **days, hours or minutes**. A date is not taken from a
date and time, which would read the date as midnight.

**A part of a date.** Choose **a part of a date** as the conclusion, name the new column, then choose the part and the
date column it comes from:

| Part | `2021-01-02` gives |
| --- | --- |
| epi week | 53 |
| epi year | 2020 |
| month number | 1 |
| month name | January |
| weekday number | 6 |
| weekday name | Saturday |

Epi weeks follow the MMWR calendar. A week runs Sunday to Saturday, and it belongs to the year its Wednesday falls in.
So 2 January 2021 is in week 53 of 2020. Weekdays are numbered 1 for Monday to 7 for Sunday, as in **Cases by
period**. A number comes out as a number, with its unit: week, year, month or weekday. A name is a category, so a later
rule can ask whether the weekday is Saturday. A record with no date gets no part, and the step names the date it
lacked.

**Units.** Each column the rules read states its unit, under *Records and columns*. A setting compared with a
column must be in the column's unit, and a sum or difference must be of two columns in the same unit; either is refused
while the rule is written. Columns the rules do not read need no unit.

**One rule can read what another computed.** *deaths per house* is deaths divided by houses; *deaths per 10,000
houses* is deaths per house times 10,000. The order the rules are listed in does not matter.

**A rule can read the previous row.** *new cases* is *cumulative_cases* minus *cumulative_cases in the previous
row*. Such a rule needs the records sorted, which is set above the rules:

| Setting | What it decides |
| --- | --- |
| **Sort by** | The column the rows are put in order by. Date columns are offered first. The file's own order is never used |
| **Within each** | The columns that say whose rows these are, such as the place: each place's rows are sorted, and a row's previous one is its own place's |
| **The previous row is** | *The row recorded before*, or *the day*, *the week* or *the month before*. Where that period has no row, the value is empty, and counted |

The table comes out in this order. The preview is then **Before**, **Sorted** and **After**.

**Before and after.** The dialog's Preview shows the records as they arrive and as these rules would leave
them, on every edit: each new column, and which rule each record matched. Each rule's heading says how many records it
matched. The first 50 records are drawn; the counts are of all of them.

## Comparisons

| In the editor | Means | Example | Matches |
| --- | --- | --- | --- |
| **is (=)** | equal to | *rash* is *Yes* | records whose rash is Yes |
| **is not (≠)** | a recorded value other than this | *rash* is not *No* | Yes and Unknown; not a rash left blank |
| **is more than (>)** | greater than | *temperature_c* is more than *38* | 38.1 and over; not 38 |
| **is at least (≥)** | greater than or equal to | *days_to_detect* is at least *8* | 8 and over |
| **is less than (<)** | less than | *age* is less than *5* | 4.9 and under; not 5 |
| **is at most (≤)** | less than or equal to | *days_to_detect* is at most *7* | 7 and under: 7-1-7's target met |
| **contains any of** | the text holds one of the words, ignoring capitals | *chief_complaint* contains any of *vomit, n/v, diarrh* | "N/V/D", "Vomitting x2" |
| **contains none of** | the text holds none of the words | *chief_complaint* contains none of *pregnan* | every complaint not naming pregnancy |
| **has an item starting with any of** | some code or word in the text, between `;`, `/`, `&` or spaces, begins with one of the words | *discharge_diagnosis* has an item starting with any of *J10, J11* | "R50.9;J10.1"; not "XJ10" |
| **has no item starting with any of** | no code or word in the text begins with one of the words | *discharge_diagnosis* has no item starting with any of *J10, J11* | "A08.1"; not "A08.1;J11.1" |
| **has an item matching any of** | some whole item in the text, between `,`, `;`, `/`, `&` or spaces, equals one of the tokens, ignoring capitals | *rt_mutations* has an item matching any of *M41L, K103N* | "M41L M184V"; not "M141L" |
| **has no item matching any of** | no whole item in the text equals any of the tokens | *rt_mutations* has no item matching any of *K103N, Y181C* | "M184V"; not "K103N M184V" |
| **is recorded** | the column has a readable value | *dt_diag* is recorded | records with a diagnosis date |
| **is not recorded** | the column is blank or unreadable | *dt_diag* is not recorded | records with no diagnosis date |

The four comparisons of size, >, ≥, < and ≤, are offered for numbers, and for the days between two dates; *is* and
*is not* for categories and for true or false too; *contains any of*, *contains none of* and the two *item* comparisons
for text, the words separated by commas. A word matches inside a longer one: *diarrh* finds *diarrhea* and *diarrhoea*.
Put a word in double quotes to keep its spaces: *" flu "* finds *stomach flu today* and not *influenza*. The start and end of the text are not spaces, so *" flu "* does not find *stomach flu* alone. A starting word for the two *item* comparisons holds no spaces, `;`, `/` or `&`, since those separate the items. A record whose column is not recorded matches none of the first
six: it is neither more nor less than 7. Ask *is not recorded* for it.

## The rules as JSON

**JSON** beside **Rules** shows the same ruleset as text: its title, the columns it reads with their kinds, its
settings, its rules and each column's default. Type in it, or **Upload (JSON)** a file; **Download (JSON)** keeps one.

- **Checked as you type.** After a pause, the text is read and checked: where the JSON breaks (*line 20: a comma is
  missing after the value of "comparator"*), then whether the rules can run (a field not declared, a comparison that
  does not exist, words left out). Each problem is listed with its line and marked beside it; choosing one goes there.
- **The two views are one ruleset.** Valid JSON is the rules, at once. While it has a problem, the rules stay as they
  were last valid, Apply waits, and the Rules view says so.
- **Brackets close themselves.** Typing `{`, `[` or `"` adds its partner; typing the partner steps over it; Backspace
  between a pair removes both; Enter between them opens an indented line; selected text is wrapped.
- **Colours.** Names are bold and blue, text green, numbers brown, *true*, *false* and *null* purple; a line with a
  problem is tinted. Every colour is readable in both themes. **Colours** turns them off.
- **Start from a template…** loads a small ruleset that runs as it is, on this step's own columns where it has the kind
  each needs: categories from words, bands from a number, days between two dates against a target, or one column
  divided by another.
- **Arriving columns**, beside the text: each column the connected step sends, with its kind and a few of its values,
  marked *declared* where `fields` names it. **Add to fields** writes its entry, spelled as the column is. A declared
  column that does not arrive is listed under *Declared but not arriving*, and the check names it, with the nearest
  arriving column.

A file is a ruleset a person wrote: what it must not be read as goes with it.

## Writing rules as JSON

A ruleset is one object with these parts. **Bold** ones are required.

| Part | What it holds |
| --- | --- |
| **title** | What the rules decide, in words |
| description | What the rules do, in your own words: shown in the Inspector |
| **mustNotBeReadAs** | What the result must not be taken to mean, such as *a diagnosis* |
| **fields** | The columns the rules read: `attribute` as the file spells it, `predicate` the name the rules use (`fwa:` and the column), and `kind`: `number`, `boolean`, `term` (text or a category), `date` or `datetime`. A number also gives its `unit` |
| parameters | Settings: numbers a person can change without rewriting a rule, each with a `name`, its `meaning` and unit |
| **rules** | The rules, below |
| otherwise | A column's value where no rule gave it one |
| order | The order records are read in, where a rule reads the previous row |

A downloaded file starts with `"$schema"`, the address of the [schema](../../schemas/authored-ruleset.schema.json): an
editor such as VS Code reads it and offers the parts, kinds and comparisons as you type.

### A rule

A rule says **when** and **then**. `any` lists alternatives, and the rule holds when any one of them does; each
alternative's `all` lists conditions that must all hold. `then` says what the rule gives.

```json
{
  "title": "Syndrome from the chief complaint",
  "mustNotBeReadAs": "a diagnosis",
  "fields": [{"attribute": "chief_complaint", "predicate": "fwa:chief_complaint", "kind": "term"}],
  "rules": [
    {"any": [{"all": [{"field": "fwa:chief_complaint", "comparator": "contains", "value": "vomit, diarrh, n/v"}]}],
     "then": [{"predicate": "fwa:syndrome", "value": "gastrointestinal"}]}
  ],
  "otherwise": [{"predicate": "fwa:syndrome", "value": "other"}]
}
```

Visits whose complaint holds *vomit*, *diarrh* or *n/v* are gastrointestinal; every other visit is other.

### Every comparison

| `comparator` | Means | For |
| --- | --- | --- |
| `equals` | is | every kind |
| `notEquals` | is not: a recorded value other than this one | every kind |
| `greaterThan`, `notGreaterThan` | is more than; is at most | numbers |
| `lessThan`, `notLessThan` | is less than; is at least | numbers |
| `contains` | holds any of the words, separated by commas, ignoring capitals | text |
| `notContains` | holds none of the words | text |
| `startsWith` | has an item starting with any of the words: each part of the text between `;`, `/`, `&` or spaces is an item, such as each code in a list of diagnoses | text |
| `notStartsWith` | has no item starting with any of the words | text |
| `containsToken` | has an item matching any of the whole tokens, separated by commas, ignoring capitals (items split at `,`, `;`, `/`, `&` or spaces) | text |
| `notContainsToken` | has no item matching any of the whole tokens | text |

A word in double quotes keeps its spaces. `" flu "` finds *stomach flu today* and not *influenza*, which holds *flu* with no
space either side. The start and end of the text are not spaces: `" flu "` does not find *stomach flu* alone. A starting word
for `startsWith` and `notStartsWith` holds no spaces, `;`, `/` or `&`: those separate the items, so it could start none.

### Codes in a list

A column of discharge diagnoses holds several codes, such as `J10.1;R50.9`. `startsWith` reads each code on its own, so
`J10, J11` finds a visit with any influenza code and not one with a code that only contains those letters.

```json
{
  "title": "Influenza by diagnosis",
  "mustNotBeReadAs": "a diagnosis made here: the codes are the ones the visit was given",
  "fields": [{"attribute": "chief_complaint", "predicate": "fwa:chief_complaint", "kind": "term"},
             {"attribute": "discharge_diagnosis", "predicate": "fwa:discharge_diagnosis", "kind": "term"}],
  "rules": [
    {"any": [{"all": [{"field": "fwa:discharge_diagnosis", "comparator": "startsWith", "value": "J10, J11"}]},
             {"all": [{"field": "fwa:chief_complaint", "comparator": "contains", "value": "influenza, \" flu \""}]}],
     "then": [{"predicate": "fwa:influenza", "value": "yes"}]}
  ]
}
```

### Two conditions, and an alternative

Conditions in one `all` must all hold; another object in `any` is an alternative. A fever with a cough, or the word
*influenza*:

```json
{
  "title": "Influenza-like illness",
  "mustNotBeReadAs": "a diagnosis",
  "fields": [{"attribute": "chief_complaint", "predicate": "fwa:chief_complaint", "kind": "term"}],
  "rules": [
    {"any": [
       {"all": [{"field": "fwa:chief_complaint", "comparator": "contains", "value": "fever, fevr"},
                {"field": "fwa:chief_complaint", "comparator": "contains", "value": "cough"}]},
       {"all": [{"field": "fwa:chief_complaint", "comparator": "contains", "value": "influenza"}]}],
     "then": [{"predicate": "fwa:ili", "value": "yes"}]}
  ],
  "otherwise": [{"predicate": "fwa:ili", "value": "no"}]
}
```

### A setting in place of a number

Write `{"setting": "name"}` where a number would go, and declare the setting: the number is then set on the step, and
changed without touching the rule.

```json
{
  "title": "A fever",
  "mustNotBeReadAs": "a diagnosis",
  "fields": [{"attribute": "temperature_c", "predicate": "fwa:temperature_c", "kind": "number",
              "unit": "http://qudt.org/vocab/unit/DEG_C", "unitLabel": "degrees Celsius"}],
  "parameters": [{"name": "fever_from", "meaning": "The lowest temperature counted as a fever",
                  "unit": "http://qudt.org/vocab/unit/DEG_C", "unitLabel": "degrees Celsius"}],
  "rules": [
    {"any": [{"all": [{"field": "fwa:temperature_c", "comparator": "notLessThan", "value": {"setting": "fever_from"}}]}],
     "then": [{"predicate": "fwa:fever", "value": "yes"}]}
  ]
}
```

### When two rules disagree

A record two rules give different values to gets none, and the step names it. Keep rules apart with a condition that
rules the other out: a fever that is not gastrointestinal.

```json
{
  "title": "Syndromes, kept apart",
  "mustNotBeReadAs": "a diagnosis",
  "fields": [{"attribute": "chief_complaint", "predicate": "fwa:chief_complaint", "kind": "term"}],
  "rules": [
    {"any": [{"all": [{"field": "fwa:chief_complaint", "comparator": "contains", "value": "vomit, diarrh"}]}],
     "then": [{"predicate": "fwa:syndrome", "value": "gastrointestinal"}]},
    {"any": [{"all": [{"field": "fwa:chief_complaint", "comparator": "contains", "value": "fever"},
                      {"field": "fwa:chief_complaint", "comparator": "notContains", "value": "vomit, diarrh"}]}],
     "then": [{"predicate": "fwa:syndrome", "value": "influenza-like"}]}
  ]
}
```

### Rules in stages

A later rule can read a column an earlier one gave, by its name: here a band first, then whether the band is a child.

```json
{
  "title": "Children",
  "mustNotBeReadAs": "a finding: the cut points are a choice",
  "fields": [{"attribute": "age", "predicate": "fwa:age", "kind": "number",
              "unit": "http://qudt.org/vocab/unit/YR", "unitLabel": "years"}],
  "rules": [
    {"any": [{"all": [{"field": "fwa:age", "comparator": "lessThan", "value": 18}]}],
     "then": [{"predicate": "fwa:band", "value": "under 18"}]},
    {"any": [{"all": [{"field": "fwa:band", "comparator": "equals", "value": "under 18"}]}],
     "then": [{"predicate": "fwa:child", "value": "yes"}]}
  ]
}
```

### What the editor says, and what to do

| It says | Do |
| --- | --- |
| *A comma is missing after the value of "title"* | Put a comma at the end of that line |
| *A comma is left before "]"* | Remove the comma after the last item |
| *JSON writes names and strings in double quotes* | Change `'` to `"` |
| *fwa:age is not a declared field* | Add the column to `fields`, or correct the name |
| *"Age" is not a column of … Did you mean "age"?* | Spell `attribute` as the column arrives, or choose **Add to fields** |
| *"comparator" is one of …* | Use one of the comparisons above |
| *write the words to look for* | Give `contains` its words, separated by commas |
| *… is a number, so it holds no words* | Look for words in a text column (`kind` `term`) |


## Combining conditions

**+ and** puts conditions in one *if* block, all of which must hold; **or** adds another *if* block, any of which will
do. Every rule is one or more *if* blocks joined by *or*, each holding conditions joined by *and*. Any combination of
*and*, *or* and *not* can be written that way:

| You want | Write it as | In the editor |
| --- | --- | --- |
| A and B | one *if* block | *if* A **+ and** B |
| A or B | two *if* blocks | *if* A **or** *if* B |
| (A and B) or (C and D) | two *if* blocks of two conditions | *if* A **+ and** B **or** *if* C **+ and** D |
| A and (B or C) | the A repeated in each block | *if* A **+ and** B **or** *if* A **+ and** C |
| a range, 5 ≤ x ≤ 10 | two conditions in one block | *if* x is at least 5 **+ and** x is at most 10 |
| outside a range, x < 5 or x > 10 | two blocks | *if* x is less than 5 **or** *if* x is more than 10 |
| not (A and B) | each condition turned round, joined by *or* | *if* not-A **or** *if* not-B |
| not (A or B) | each condition turned round, joined by *and* | *if* not-A **+ and** not-B |
| x is not more than 7 | the comparison turned round | *if* x is at most 7 |

A condition is turned round by its opposite comparison: *is* and *is not*, *is more than* and *is at most*, *is less
than* and *is at least*, *is recorded* and *is not recorded*. There is no *not* around a whole block: it is written as in
the last three rows. When nothing else applies, **otherwise** gives the value.

## What it says instead of guessing

- **A division by zero** gives an empty value, and is counted and named: *1 record has an empty value, from a division
  by zero: Harbour.*
- **A value to compute from that is missing** gives no value, and is named.
- **Two rules giving one record different values** give it none, and both rules are named.
- **The first row of a place has no previous one.** Its value is empty, counted and named.
- **Two rows for one period** have no single previous row: both, and every later row of their place, get no value
  rather than a guessed one, and are named.
- **A value that fell** below the previous row's, such as a cumulative count corrected down, is kept as computed and
  named.
- **A number without a unit** stops the rules from running until its unit is stated, and a rule comparing two
  different units is refused while it is being written.
- **A table outside a published ruleset's contract**, missing a key column it declares, in a unit it does not read,
  or holding a value outside a set it declares, is run all the same. Each is named with the step's other findings:
  **Field missing**, **Unit not read** or **Not among its codes**. Values are kept as stated and not converted.
- **A table whose source does not say what a published ruleset requires**, such as the dataset's DOI or a licence, is
  run all the same. Each is named on the step as **Not declared**. Say it in **Describe source…** on the step the table
  comes from.
- **A record that took an otherwise** is counted by column, so a default is never read as a rule's conclusion: *2
  records took class's otherwise, because no rule gave class a value.*

On a wide table, a computed value is a new variable of each subject: in the table it is one more row per subject,
named for the new column, as **Derive a value** adds it.

**A published ruleset** opens in its own dialog: the ruleset, its settings, and as the preview what it decides, its
basis and what it obliges, its **Citation note** and what the table's source must say. *Read them in the rule editor* shows its rules there, every control disabled. A newer
version is under **Decisions**: the step stays on the version it was built on until you choose.

## What it will not do

- Order the rules. Every rule is checked against every record; an otherwise is a default, not a last rule.
- Settle two rules that disagree. The record gets no value, and both rules are named.
- Guess a unit, a kind or a column from its name.
- Change a published ruleset in place. A copy can be edited on the step.


## History

### 2026-12-28 · Values of several words, and the Result line (0.29.1)

**Fixed:** a value of several words is said in **Methods** as the table carries it, *Cannot be classified* rather
than *Cannot_be_classified*, both for what a rule gives and for the value given when no rule gives one. The
Inspector's **Result** line again says how many records took that value; 0.29.0's new wording had dropped it there.

### 2026-12-28 · Methods says what each rule gave, in sentences (0.29.0)

**Changed:** the line this step writes into **Methods** names the step, says how many rules were applied to how many
records, what each rule gives and to how many, how many records no rule matched or took the value for when no rule
gives one, and which records a problem touched. Why the rules were evaluated directly rather than by the N3 reasoner
comes last, where before it came first.

### 2026-12-25 · Columns of computed areas, and cells and km² as units (0.28.0)

**Fixed:** after a step that computes polygons, such as Sample a raster over areas, the rule editor offered no columns:
it read the columns of points only. It now offers the columns of a polygon layer too.

**Added:** *cells*, and *km²* (also written *km2*, *square kilometres* or *square kilometers*), are units a rule can
state, so a count of cells or an area converts as any other quantity.

### 2026-12-22 · A column of points is a number, under its own name (0.27.2)

**Fixed:** a column a rule adds points to, or one that counts words, reaches the next step as a column of numbers
named as you named it. It reached it as a category under an internal name: points added to `died` showed in Rate's
numerator list as `c_died`, and could not be chosen. Found building the MERS Korea age-standardized workflow.

### 2026-12-18 · Run it waits for the step, and a counted column is empty rather than zero (0.27.1)

**Changed:** **Run it** is not drawn while the step refuses to apply the rules. A column the rules name that the
table has not got, a setting with no number, or JSON the editor cannot read each blocks **Apply**; the **As SQL**
tab now says what to set before **Run it** appears, rather than offering to compare the query with a table the step
would never make. The query itself is unchanged and still shown.

**Changed:** a rule that counts words leaves an empty cell where no rule matched, or where the text it counts is
empty. The query wrote an empty piece of text, which an average or a total over its output reads as zero.

### 2026-12-17 · The query moved into Configure…, as a tab (0.27.0)

**Changed:** **As SQL** is a tab of **Configure…** rather than a section of the Inspector, where a query with quoted
column names wrapped mid-identifier in a rail about 400 wide. It is written from the settings as they stand in the
dialog, so a change rewrites a clause before anything is applied, and the Inspector points at it.
**Added:** **Run it** runs the query over the table on the input port and reports whether its rows are the table the
rules make, in both dialogs; where the reasoner concludes the rules, the tab says so instead. On its first comparison it
found a computed column with nothing in it written as an empty string where the step writes nothing at all, which a
later average or total would read as zero; that is fixed.
**Added:** the query is coloured by what each piece is, with a bold keyword and quoted names so that nothing is told by
colour alone.

**Changed, the same day:** the words that open a clause are told apart from the other reserved words. A clause word carries the query's shape, so it takes the strongest ink and the heaviest weight, while **AND**, **CASE** and **NULL** sit inside a clause and read quieter, in a slate. Functions have an ink of their own too.


### 2026-12-15 · Whole-token matching, distinct token counts, and additive point scoring (0.26.0)

**Added:** **has an item matching any of** (`containsToken`) and **has no item matching any of** (`notContainsToken`)
match whole delimited tokens (preventing substring collisions such as `M41L` matching `M141L` or `RR22` matching
`RR220`). **Added:** `countTokens` counts how many distinct listed tokens appear in a delimited text column, and
`addPoints` sums points across every matching rule targeting a dedicated score column (supporting clinical and
drug-resistance point scores alongside combination rules; mixing `addPoints` with a fixed conclusion on the same column
is refused). All three evaluate directly and compile to exact SQLite queries in **As SQL**.

### 2026-12-15 · A column computed from itself (0.25.0)

**Fixed:** **As SQL** is not shown for a rule that computes a new column from itself, and says why. The step leaves
that column unknown.

### 2026-12-14 · As SQL for rules that build on each other (0.25.0)

**Added:** **As SQL** shows the query where a rule reads or computes from what another rule concludes, such as the
sea-level example's 2100 level at the gauge. It was said as not shown.

**Fixed:** a step's new columns come in the order its rules are written, and the column the table measures stays
last, whichever row first has a value. **As SQL** selects them in the same order.

### 2026-12-14 · A pin naming other rules is chosen again (0.24.0)

**Fixed:** a step pinned to other rules than this build's opens in **Configure…**, which says so, and **Apply** pins
this build's rules, keeping the step's wiring. A table's contract findings are in the receipt on every path, and the
line after a run names them. A second Apply ruleset raises only its own findings. **As SQL**'s contract query names its
columns for any contract, and finds a key column among the table's keys, as the step does.

### 2026-12-13 · A table outside its contract is run and named (0.24.0)

**Changed:** a table that misses a key column a published ruleset declares, states a unit it does not read, or holds
a value outside a set it declares no longer stops the run. The rules run, and each is a finding on the step.
**Added:** As SQL shows a published ruleset's contract as a query of its own, which Query tables runs as it is.
**Added:** a published ruleset can say what the table's source must state, and a source that does not say it is
**Not declared** on the step. Its **Citation note** is shown beside its references. Published projection extract 1.1.0
does both.
**Added:** the step keeps a digest of the published ruleset it was set up with, and the run's record cites it. If that
ruleset has changed at the same version, the run stops and says so.

### 2026-12-13 · A rule's column, and SQL said as it is

**Fixed:** a rule that names its own column writes that column however its rules run. Run by the reasoner, it wrote the
column under the rule's term instead. **Fixed:** As SQL says no query is shown where a rule looks for a word in text
holding a letter past A to Z, such as "Ébola" (SQLite's LOWER changes only A to Z), or where a rule concludes the
column the table measures. A value such as "unknown" in a column of numbers is said as not a number.

### 2026-12-12 · What the rules do, and As SQL (0.23.0)

**Added:** a description of what the rules do, written in the rules dialog, kept in their JSON and shown in the
Inspector; a published ruleset's own is shown there too. **Added:** As SQL in the Inspector, where the records are a
table: the query that gives the step's table in SQLite, or why none is shown.

### 2026-12-11 · Rules evaluated directly reach the evidence (0.22.3)

**Fixed:** rules with a computed value, a date or an otherwise are written into the step's evidence as written,
with the settings they ran with. The evidence had the records and their values, and no rules.

### 2026-12-10 · A column's unit carried from its table (0.22.2)

**Fixed:** a number column whose table states its unit now arrives in **Column, Kind, Unit** with that unit filled
in. In the sea-level example, the years brought beside each other by Relate are in millimetres; the rules refused
them as numbers stating no unit, and the unit had to be typed once per column.

**Fixed, 2026-12-11 (PR #42's review):** a unit declared on one of the table's columns, as Query tables with SQL gives
its columns of numbers, is filled in too; and a column named `constructor` no longer stops the dialog.

### 2026-12-08 · Read numbers written as text, from the warning (0.22.1)

Where a run could not read numbers written as text, its warning offers **Read N values as numbers**, as **Data
quality** does on the step the records come from.

### 2026-12-08 · Fixes from the audit (0.22.0)

Rules that look for words can be applied without an otherwise. A column a rule computes, or the number of a part of a
date, offers **is more than** and the other number comparisons. A setting can be a value in a computed rule. A rule
writing a date and time or a part of a date stays when its last condition is removed, and its column needs a name of its
own. A published ruleset shows its otherwise with its rules, and a copy keeps it.

### 2026-12-08 · The records follow what is connected (0.21.0)

A new step has its records port. Points, a table or polygons connected to it set what the records are; **Records arrive
as** is no longer asked in the rules dialog, which says what arrives and from which step. Where the kind changes, a
step after it that cannot take the new output is disconnected.

### 2026-12-08 · Parts of a date (0.20.0)

A rule writes a date's epi week, epi year, month or weekday as a new column. Epi weeks follow the MMWR calendar.

### 2026-12-08 · A number written with its unit (0.19.2)

A rule reads `4 hours` as 4 in a column whose unit, hours, was accepted in **Describe columns**. A value in another unit
stays unreadable.

### 2026-12-04 · No empty Inputs heading (0.19.1)

A step that takes no input shows no Inputs heading.

### 2026-11-28 · A published ruleset's Preview shows what it concludes (0.19.0)

For a published ruleset that computes its values, such as 7-1-7, **Configure…**'s Preview now shows the records
connected and the columns the ruleset concludes for each, read from the columns chosen for its inputs, as the rule
editor's After shows them. It had listed the rules only. A ruleset that goes to the reasoner is run only when the
workflow runs, and the Preview says its conclusions are in the Result.
