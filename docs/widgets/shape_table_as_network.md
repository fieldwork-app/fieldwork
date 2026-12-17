# Shape as a network

_Created 2026-12-04 · Updated 2026-12-17_

## What it does

Makes a network from a table, and gives either its **nodes** or its **links** as a table. A table comes in one of two
shapes:

| What one row is | Example | Choose |
| --- | --- | --- |
| One link: two columns name its two ends | a case and the case named as its source; a referral from one facility to another | the two columns, and a weight column if there is one |
| One member of a group | an author of a paper; a child in a household or a class | the member column and the group column |

Rows naming the same two nodes are one link, their weights added; with no weight column, each row counts 1. A link
table is undirected unless **Directed** is ticked.

In a membership table, two members are linked when they share a group. **Counted fully**, each shared group adds 1 to
the pair. **Counted fractionally**, a group of n members gives each of its pairs 1/(n−1), so a member's links from one
group total 1 however large the group is. Fully is the default. The two can rank a network's strongest links
differently, and the step says which it used.

| The nodes table | The links table |
| --- | --- |
| `id`, its `name` where a name column is chosen; for membership, `groups` (how many it is in) and `compared_by` | `source`, `target`, `weight`; for membership, `groups` (how many the pair share) |
| `degree` (links it is an end of; `in_degree` and `out_degree` when directed), `strength` (their total weight) | |
| `component` (its connected group) and `component_size` | |
| `x` and `y`, its position for **Network**, unless **Positions** is set to none | |

It is a step that **takes a table** (`records`) and **gives a table**. It sits under **Summaries**. It also takes a
**study design**, which is optional and changes nothing on its own.

**If a bibliometric study design is connected, the two must agree about counting.** That design asks how a work is
credited to an author or a country — whole, or shared among them — and this step has the same choice. If the answer
says shares and the step counts fully, the run stops and says so, naming both ways out: change the setting here, or
change the answer there. With no design connected, or with an answer of *both* or *not sure*, the network counts
however it was configured.

## How to use it

1. Connect a table to **Shape as a network**. A point layer works too, read as its attribute table.
2. Press **Configure…**, choose what one row is, and the columns. The preview shows the network the last run's table
   makes. Its `x` and `y` are laid out when the workflow runs.
3. Choose whether this step gives the nodes or the links. To draw the network, add two: one giving the nodes, one the
   links, with the same columns. Nodes that are only counted need no positions: choose none, which is quicker on a
   large network.
4. Connect them to **Network** to draw it, or to any table step: **Select rows by value** keeps the most linked nodes,
   **Total within groups** counts nodes by connected group.

Where the member column is an identifier (an ORCID, a ROR) and some rows have none, choose the name column beside it.
A member with no identifier is then joined by its name, the default, or left out; the step says how many went each way.
Where the table has a second identifier, choose it under **Where that is empty, it is named in**: an author with no
ORCID is then compared by `openalex_author` before their name. Each node's `compared_by` names the column it was
compared by. Where a name or a second identifier is spelled as another node's identifier, its `id` has its column after
it, for example `Ann (author)`, so one `id` is one node.

## What it will not do

- It does not decide that two spellings are one person, or that one name is two. Nodes are compared as written, after
  trimming spaces, and the step says how many were compared by each identifier and how many by name.
- A link from a shared group is co-appearance. Two authors of one paper did not necessarily work together; two
  children in one class did not necessarily meet.
- A node's position is drawn from a seed and pushed by forces between nodes. The same table and seed give the same
  positions, but where a node sits, and how far apart two sit, mean nothing a reader can measure.

## History

### 2026-12-17 · Counted the way the study design declares (0.2.0)

**Added:** an optional **study design** port. A bibliometric design says whether a work is credited to each author
whole or shared among them, and this step has the same setting; connected, the two must agree or the run stops,
naming the setting and the answer. With no design connected nothing changes.

### 2026-12-05 · The groups counted in the facts (0.1.1)

The step's facts hold the number of groups its sentence gives for a membership network.

### 2026-12-04 · Added (0.1.0)

Added with **Network** (experiment 241).
