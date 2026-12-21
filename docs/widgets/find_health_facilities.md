# Find health facilities

_Created 2026-11-08 · Updated 2026-12-20_

**A source of facility points**, two ways: every facility a source records inside a study area, or the facility each
row of a list names.

## What it does

Inside a study area, it fetches the health facilities a source records there. From a list, it finds the facility each
row names in a national register, and marks how sure the match is. Either way it hands on points, each carrying where
it came from.

## How to use it

Add it from the library, then choose the way in under **Configure…**: *Inside the study area* or *From a list*. Each is
described below.

## Inside the study area

Connect a **Study area**: it is the scope of the query. In **Configure…**, choose the source (OpenStreetMap live, the
Humanitarian OpenStreetMap Team's country export, or Overture Maps Places), the kinds of facility, and whether to keep
only named ones; each source's licence is shown before anything is fetched. Then **Retrieve facilities**. The Result
says how many were kept and how many were dropped, and why.

## From a list

For a list that names facilities, such as a line list's organisation units. In **Configure…**, choose *From a list*,
then:

| Setting | What it decides |
| --- | --- |
| **Column naming the facility** | The list's column holding each row's facility name |
| **Column naming its area** | Optional: a district or similar, to tell apart two facilities of one name |
| **Registers, matched in this order** | Facility lists from the registers declared in the ontology: GRID3 for Sierra Leone, Nigeria and DR Congo, and OpenStreetMap for any country. A name is looked for in the first register, then the next. A register that cannot be read is shown and cannot be chosen |
| **Country to read OpenStreetMap for** | Shown when OpenStreetMap is chosen. It starts as the other registers' country |
| **Spelling allowed** | How similar a name must be to count as a spelling of another, 0.88 to start |
| **Words that mark a name as an area** | Such as *Communities*: a reporting unit for an area, which has no point |

Then **Fetch the registers**: a register is fetched once and kept on this device.

**OpenStreetMap is matched by name only.** It has no facility types, so a name it matches allowing for spelling is held
for your review under Decisions. It has no point until you choose. A name it matches exactly is handed on. Put it after
a national register, for what that register does not have. Its points are under the Open Database License, which is
share-alike: anything made from them is under it too.

**Every row gets one outcome, and none is dropped:**

| Outcome | What it means |
| --- | --- |
| matched exactly | The name and its type are one facility's |
| matched allowing for spelling | One facility's name within the tolerance, the same type. From OpenStreetMap, held for your review |
| type differs | The name matches and the type does not, as MCHP against CHP: for your review |
| ambiguous | Several facilities could be the one named: choose, under Decisions |
| an area, not a facility | No point, said |
| not found | In no register chosen |

The dialog's **Preview** counts them, by name and by row, before you apply. **Decisions** lists each ambiguous name,
each type that differs and each spelling held, with its candidates, so you choose the facility it means, or none. Rows with a facility become
points carrying the outcome, the register's name and identifier, and the score.

## What it will not do

- Place anyone at home. A point is where the register places the facility.
- Guess. A type that differs, an ambiguous name, a spelling held, an area and a name not found have no point until you decide.
- Geocode an address or a place that is not a facility.
- Show every facility that exists. A source records what it records: an absence is not evidence of absence.

## History

### 2026-12-20 · Records the HDX export's digest (0.6.2)

A retrieval from the HDX country export now records the file's checksum (sha256) beside its size.

### 2026-12-12 · Every record a source returns is read (0.6.1)

**Changed:** a source that returns more than 20,000 records is read whole. It was refused. A million records are read and
placed in about 3 seconds; drawing that many points on a map is slower.

### 2026-12-06 · Only the settings its way in reads (0.6.0)

From a list, a step keeps no source, kinds, country or confidence: those are for a search inside a study area. Inside a
study area, the confidence is kept only for Overture Places and the country only for the HOT country export, and
**Retrieve** fills in the study area's country only for that source. A step converted from the retired healthsites
widget is no longer given the country PHL, the Philippines, which nobody chose.

### 2026-12-04 · Overture's files from its catalogue (0.5.2)

Overture Maps Places reads only the files Overture's catalogue says cover the study area, where it read the index of
every file first.

### 2026-11-30 · The file's own columns (0.5.1)

On a wide file, Configure… no longer offers the melted table's measure key, which names the file's columns and is not one of them. Nor its value: a name or an area is text.

### 2026-11-24 · The Inspector on the standard (0.5.0)

**Configure…** now sits alone in Settings, the way it does on every other step. **Retrieve facilities** — or **Fetch
the registers**, when you are matching a list — has moved down to **Result**, beside the facilities it produces. It
is the highlighted button until there is something, and highlighted again when what the step holds is not what the
settings now ask for.

The dialog also used to send you to retrieve "under Settings", which was not where the button was. It names Result
now, and says to apply your settings first.

### 2026-11-23 · Moved out of the application's main file (0.4.3)

Its Inspector moved into this widget's own module. **Retrieve facilities**, on a step that named no country, filled in
the study area's country and then refused the retrieval, saying the workflow had changed while it ran. It now fills in
the country first, so the retrieval goes ahead.
