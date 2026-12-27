# Find satellite products

_Created 2026-11-05 · Updated 2026-12-25_

**Which satellites and products measure a variable, and what each one measures.** It chooses where satellite data
will come from. It downloads nothing.

## What it does

Type a research topic or a measurement, such as *NO2 air pollution in New York City*, or pick a topic. The dialog
shows the chain from the question to a provider's collection, a caution about what a satellite measures, and one
card per product:

| On each card | Why it is there |
| --- | --- |
| **Sign-in** | No sign-in, no account (an anonymous token), or needs an account. Products needing none come first |
| **Measures** | A column through the atmosphere, an optical depth, an index, or a near-surface value |
| **Unit** | As read from the product's own file, or "read from the file when it is opened" |
| **Licence** | As read from the licence itself, with the date it was read; or "not yet read" |
| **Citation** | The dataset citation the producer asks for, with its DOI, the files it covers and the date it was read; or "not yet read" |
| **In a browser** | Whether a browser has been shown to read it, and how that was checked |
| **Quality** | The product's own quality rule, where it has been read |

Choose a product and the Inspector summarises it. Its output is a satellite product, which only a catalog search
can take.

## How to use it

1. Add **Find satellite products** from Sources. It needs no input.
2. In the Inspector, press **Configure…**.
3. Type a topic or a measurement, or press a topic. Read the caution, then the cards: open products are first.
4. Press **Choose this product** on the one you want, then **Apply**. The Inspector says your choice in one sentence, with its card under Result.
5. Run the workflow: the run records which product was chosen and what was and was not read about it, in the N3 &
   evidence view.

## Why it matters which quantity a product measures

A ground monitor measures air at the surface. A satellite NO₂ product measures the NO₂ in a column of air from the
ground to the top of the troposphere; an aerosol optical depth measures how much the whole column dims light; most
ozone products measure the whole atmosphere, mostly the stratosphere. They can move together with the monitors over
time. They do not agree in value, and a card never lets them look as if they should.

## Where the products come from

The topics and most routes are JLT's, from the [EO Satellite
Guide](https://github.com/jltobias/JupyterLite-EO-Satellite-Guide) (MIT), vendored unchanged at commit `684833c`.
Fieldwork adds the routes that need no sign-in, an ozone topic, and the facts on each card, read in [experiment
179](../experiments/179-eo-and-stac-for-the-nyc-monitors.md).

## What it will not do

- **It will not download anything**, or say that a product has data for your place and dates. That is the catalog
  search's question.
- **It will not cite a product nobody has read a citation for.** The three Sentinel-5P products on Planetary Computer
  carry ESA's citations, read from the TROPOMI product pages on 2026-11-06. ESA gives one DOI per processor version,
  and these are Version 02, for the processor 2.x files Planetary Computer serves for June 2023. Every other card says
  "not yet read".
- **It will not choose for you.** The order puts open products first; which one suits a study is yours to decide.
- **It covers what has been curated.** A topic with no curated product says so rather than guessing one.

## Where it is used

The NYC example, *Did the satellite see the city's NO₂?* (1 to 14 June 2023).

## History

### 2026-12-27 · The standard step dialog (0.7.0)

**Changed:** Configure… opens the standard step dialog: its heading, ×, **Cancel** and **Apply**. A product chosen
reaches the step on **Apply**; **Cancel**, × and Escape ask before they discard it. It had a dialog of its own, closed
by a **Done** at the top, that wrote the product to the step as soon as it was chosen.

### 2026-12-25 · Sentinel-2 L2A band 11 can be read (0.6.0)

**Added:** Sentinel-2 L2A surface reflectance, under *Flooding and surface water*, can now be read: Raster input reads
its band 11 (shortwave infrared, 20 m cells) in its own UTM zone. No quality layer is read, so every cell with a value
counts, clouds and their shadows included.

### 2026-12-04 · No empty Inputs heading (0.5.1)

A step that takes no input shows no Inputs heading.

### 2026-12-01 · Elevation (0.5.0)

A new topic, elevation, with one product: Copernicus DEM GLO-90 on Planetary Computer, the surface's height above the
EGM2008 geoid at 90 m, with no account. It is a surface model, roofs and treetops included, and its caution says so. Its
facts were read from its files on 2026-12-01, and its licence and citation from its producer the same day: full, free
and open, with a notice to give where its heights are used (experiment 235).

### 2026-11-22 · On the standard Inspector (0.4.0)

It had its own label field and a **Find satellite products…** button. It now has the standard Inspector: its name, one
sentence saying the product chosen, **Configure…**, which opens the same chooser, and the product's card under Result.
Its code moved out of the application's main file.
