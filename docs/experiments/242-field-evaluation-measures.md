# 242 · Field evaluation: a standard check, measured and signed

_Created 2026-12-03 · Updated 2026-12-03_

**Status:** asked. Written before any code. The first version is settled: measures signed with the tester's identity
and saved as a file. Four choices are still the practitioner's, listed at the end. In 0.213, after the baseline.

## The question

Can field testers run one standard check on their own machines and send back how fast, how light and how right
Fieldwork was there, signed so that each report is known to be theirs, so that the gains audit and the limits ledger
rest on more than one laptop?

The practitioner, 2026-12-03, in order:

- *"We should also enable field testers to submit fieldwork efficiency and effectiveness analytics. They can be checked
  in (credentials and identify), we can collect the data via Supabase, recording their machine specs, browser version
  and type of analysis."*
- *"We could piggy back the field analytics on collaborative gaming."*
- *"It could be the field evaluation button found at the bottom of the screen."*
- *"We will make the fieldwork analytics reporting a requirement before playing collaborative games."*
- *"We can even standardize the check like a worked example. They download it, sign in with identity and credentials
  and run it. Fieldwork then collects analytics and reports to supabase."*
- Asked how a report reaches the practitioner with only an identity file open: *"Signed file"*.

## What exists (inventory, by input and output)

| What | Holds | For this |
| --- | --- | --- |
| Lab evaluation, in the footer (experiment 184) | the switch, and **Evaluate**: findings against Nielsen's ten heuristics for one screen, saved as Markdown and JSON, or opened as a GitHub issue | the place a tester already reports; it holds no measures |
| `.github/ISSUE_TEMPLATE/field-test.yml` | a field-test issue form, with a `field-test` label | a second way out, for testers with a GitHub account |
| The run's trace (`src/core.ts`) | each step's type and milliseconds | the time per step, already recorded |
| The identity file (`src/identity-file.ts`) | `signStatement` and `verifyStatement` | signing a report, and checking it when it arrives |
| Credentials (experiment 233, spike 1) | a Supabase publishable key, checked on the spot; a secret key refused | the later route to a database |
| Experiment 233, spikes 2 and 3 | Supabase sign-in and row-level security, 127 of 127 checks passing on a local stack | the shared foundation the game reuses |
| The worked examples, pinned | versioned repositories, opened from their pins | the shape the standard check takes |

## The proposal

1. **A standard check, as a worked example.** An example repository of its own, pinned and versioned, so results from
   different months compare only when the check has not changed. A workflow chosen for breadth (a table, a raster
   through the kernel, a street network, a map, a chart), at a ladder of sizes from the everyday towards the brink, with
   reference results so rightness is checked. Its data are public and known, so a report reveals nothing about anyone's
   work. Its name goes through the name review.
2. **Run with an identity open.** The tester opens it from its pin, opens their identity file, and runs it.
3. **Measures collected as it runs**, and nothing else:
   - **the machine:** CPU cores, the memory band and GPU adapter where the browser gives them, the browser and its
     version, the operating system, the storage available;
   - **Fieldwork:** its version and the check's version;
   - **the run:** each step's widget and input size, its time, requests and bytes by host, memory where the browser
     gives it; whether each step finished, was refused (by which cap) or failed (the error's kind);
   - **the tester's own words**, if they write any.
4. **Shown, then signed and saved.** The footer's Evaluate shows the report as the record itself; the tester saves it,
   signed with their identity, and sends the file as they like. Fieldwork checks the signature when the file is opened.
5. **Later, sent to Supabase** with the project's key in Credentials, on the foundation experiment 233's game reuses.
   A collaborative mission requires the check first; with a mission, the check also tells the facilitator whose
   machine can run the scenario in time.

## Admission review, in brief

Not a new widget: an extension of the footer's Evaluate, a worked example, and a report format. The distinctions it
carries:

| Distinction | How it is held |
| --- | --- |
| A report on the standard check carries no one's data | **hard stop**: the report's fields are a closed list; nothing from a project (file names, column names, values, places) can enter it |
| A measure from one machine is not a figure for every machine | **limitation**, stated with each report: the machine it came from |
| A report is the tester's | **validation rule**: signed with their identity; a report whose signature fails is refused when opened |
| Joining a mission is not agreeing to send measures | **out-of-scope decision** until the practitioner chooses below; until then sending stays the tester's own act |
| Measures never score | **hard stop**: nothing in a mission's scoring reads them |
| Safari gives less than Chromium (no memory band, no per-tab memory) | **limitation**, said in the report as "not given by this browser" |

## Validation it would commit to

The report format checked by a schema and its signature by `verifyStatement`; a test that no project field can reach a
report; the check run on the practitioner's laptop as its first report, beside the 0.213 baseline it shares timing
code with; the same check giving the same results on a second run on one machine, within stated time variation.

## For the practitioner to decide

1. Who owns the Supabase project, when reports go there: the practitioner's, or self-hosted as 233's spike 3 tried.
2. How a report names its tester: by ORCID, or by a tester identifier tied to them only within the project.
3. Who reads the reports: the team only, or a public summary with the raw rows kept private.
4. Before a mission: the check required and sending the tester's choice, or sending required too, stated at enrolment.

Also proposed: the footer's **Lab evaluation** renamed for field testers, through the name review.

**The practitioner observation, written before any result:** do field testers run the check without help, and does a
tester who sees their own report understand what each measure says about their machine?

## What this does not establish

That the standard check's workload stands for the analyses testers do in their own projects; that browsers report
memory alike; that testers will send reports; anything about Supabase's terms, which are read before any report goes
there.
