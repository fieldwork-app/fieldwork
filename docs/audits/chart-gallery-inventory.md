# Chart against the Vega-Lite example gallery

_Created 2026-12-06 · Updated 2026-12-06_

The practitioner, 2026-12-04: *"a worked example just for visualizations, e.g., vega-lite examples ... This will also
help improve and expand the repertoire of our chart widget."* [Vega-Lite's example gallery](https://vega.github.io/vega-lite/examples/)
is the inventory: each kind of chart it shows, set against what **Chart** draws from a table today. Read from the
gallery page on 2026-12-06; Chart as of 0.218.0.

A kind Chart cannot draw is a gap. A gap closed is recorded in Chart's manual page History, not here. The worked example
rebuilds the kinds Chart draws, from tables, through workflows.

## How each is marked

| Mark | Meaning |
| --- | --- |
| **Draws** | Chart draws this kind from a table now, under the form named |
| **After a step** | Chart draws it once another widget has shaped the table (a total, a count by period) |
| **To check** | Chart may draw it; an option was not confirmed from the manual and must be tried |
| **Gap** | Chart does not draw this kind |
| **Elsewhere** | Another widget answers it (Map for places, Point table for rows) |
| **Interaction** | The example shows an interaction (a brush, a hover, a linked view), not a kind of chart |

The datasets behind the examples (vega-datasets) gather sources under different terms. None is downloaded until its
licence is read and the download is asked for.

## The data of the 46 examples Chart may draw

Read 2026-12-06 from each example's specification and from vega-datasets'
[datapackage.json](https://github.com/vega/vega-datasets/blob/main/datapackage.json). Its README calls that metadata *"a
starting point rather than definitive guidance"*. Its BSD-3-Clause covers the code and the generated tables, not the
third-party datasets.

| Data | Examples | Source | Terms | Used |
| --- | --- | --- | --- | --- |
| Values written in the specification | 9 | Vega-Lite | BSD-3-Clause | yes |
| `seattle-weather.csv` | 6 | NOAA; the `weather` column is synthesized | US Government work | yes |
| `penguins.json` | 1 | Palmer Station LTER, Kristen Gorman | CC0-1.0 | yes |
| `countries.json` | 1 | Gapminder | CC BY 4.0 | yes, credited |
| `lookup_groups.csv`, `lookup_people.csv` | 1 | generated | BSD-3-Clause | yes |
| `population.json` | 5 | IPUMS USA | IPUMS terms: no redistribution without permission | no; open data in its place |
| `movies.json` | 8 | not stated | not stated | no; open data in its place |
| `stocks.csv` | 7 | not stated | not stated | no; open data in its place |
| `cars.json` | 6 | StatLib, 1982 | not specified | no; open data in its place |
| `barley.json` | 2 | Minnesota Agricultural Experiment Station, 1940 | not specified | no; open data in its place |

The practitioner, 2026-12-06: the clearly licensed data, and for the rest the same kind of chart from open data
Fieldwork already holds. Then: *"And can we use our own data sets?"* Proposed: our worked examples' data first,
for every kind, the gallery's clearly licensed data only where none of ours fits. The pairing below is a proposal,
not yet tried.

## Our data, proposed for each kind

| Kind (gallery examples) | Our data | Its terms |
| --- | --- | --- |
| Bars (`bar`), labelled (`layer_bar_labels`, `layer_bar_labels_grey`) | South London: deaths per 1,000 by sub-district; Nigeria: zero-dose children by state | CC0; CC BY 4.0 |
| Bars after a total, sorted, top five (`bar_aggregate`, `bar_aggregate_sort_by_encoding`, `window_top_k`) | Salmonella Braenderup: cases by federal state | CC BY 4.0 |
| Share of the total (`bar_percent_of_total`) | Salmonella: cases by age group | CC BY 4.0 |
| Bars from bins already counted (`bar_binned_data`) | Hagelloch: cases by age band | built into Fieldwork |
| Bars below zero, difference from the mean (`bar_negative`, `bar_negative_horizontal_label`, `joinaggregate_mean_difference`, `joinaggregate_mean_difference_by_year`, `joinaggregate_residual_graph`) | South London: each sub-district's rate less the whole area's | CC0 |
| Stacked bars by period (`stacked_bar_weather`, `stacked_bar_count_corner_radius_mark`), months on the axis (`bar_month_temporal_initial`, `bar_month_temporal_band_center`) | Syndromic surveillance: visits by week, stacked by syndrome | CC BY 4.0, made up |
| A start and an end per row (`bar_gantt`, `layer_ranged_dot`) | Oswego: each case from the supper to onset | stated as unconfirmed public domain |
| Population pyramid (`bar_diverging_stack_population_pyramid`, `concat_population_pyramid`) | Botswana census: age by sex | free to use, acknowledged |
| Panels by a column (`trellis_bar`) | Syndromic surveillance: by district | CC BY 4.0, made up |
| Two numbers (`point_2d`, `circle`, `point_color_with_shape`, `point_invalid_color`), with a fitted line (`layer_point_line_regression`) | Nigeria: DTP coverage against zero-dose children by state, coloured by zone | CC BY 4.0 |
| Every value on one scale (`tick_dot`, `tick_strip`) | Syndromic surveillance: daily visits, by syndrome | CC BY 4.0, made up |
| A line, with markers (`line`, `line_overlay`, `line_overlay_stroked`), a gap where a value is missing (`line_skip_invalid_mid_overlay`) | Dengue, Rio de Janeiro state: cases by week | CC BY 4.0 |
| Series together (`line_color`, `repeat_layer`, `line_color_halo`, `line_strokedash`) | Dengue: by municipality | CC BY 4.0 |
| Heat map (`rect_heatmap`, `rect_heatmap_weather`, `layer_text_heatmap`, `rect_lasagna`) | Sierra Leone: measles by district and month | the Sierra Leone FETP's agreement; checked before use |
| Joined from a second table (`lookup`) | Salmonella cases related to census population by state | CC BY 4.0 and the census's terms |
| The largest in each group (`bar_argmax`) | MERS, South Korea: the hospital with the most cases | no licence stated; used for teaching |
| An estimate with its interval (`layer_point_errorbar_ci`, `layer_point_errorbar_stdev`, `layer_line_errorband_ci`) | Salmonella: odds ratios by food; dengue: lag-response | CC BY 4.0 |

None of the gallery's own data is needed for these. Penguins (CC0), Seattle weather (US Government work) and Gapminder
(CC BY 4.0) stay available where a kind has no fit in ours.

## Chart's forms today

Bars (drawn as bars, dots or a line; horizontal or upright; up to six category colours) · Epidemic curve · Stacked
epidemic curve · Series together · Transmission tree · Population pyramid · Every value through time · Range of each ·
Heat map · Two numbers against each other · An estimate with its interval (forest or lag-response).

## Bar charts

| Example | Mark | Note |
| --- | --- | --- |
| Simple Bar Chart (`bar`) | Draws | Bars |
| Responsive Bar Chart (`bar_size_responsive`) | Interaction | width follows the page |
| Aggregate Bar Chart (`bar_aggregate`) | After a step | Total within groups, then Bars |
| Aggregate Bar Chart, sorted (`bar_aggregate_sort_by_encoding`) | Draws | bars largest or smallest first; `tests/a-chart-orders-its-bars.test.mjs` |
| Grouped Bar Chart (`bar_grouped`) | Gap | bars side by side within each category |
| Grouped Bar Chart, repeat (`bar_grouped_repeated`) | Gap | several measures side by side |
| Stacked Bar Chart (`stacked_bar_weather`) | Draws | Stacked bars stack any categories, not only periods; the tooltip names the count as the axis does (Chart 0.28.2, `tests/a-series-line-breaks-at-a-gap.test.mjs`) |
| Stacked, rounded corners (`stacked_bar_count_corner_radius_mark`) | Gap | bar ends are square |
| Horizontal Stacked Bar Chart (`stacked_bar_h`) | Gap | stacked horizontal bars |
| Normalized Stacked Bar Chart (`stacked_bar_normalize`) | Gap | each bar as shares of 100% |
| Normalized, with labels (`stacked_bar_h_normalized_labeled`) | Gap | as above, labelled |
| Gantt Chart (`bar_gantt`) | Gap | Range of each draws a tick per value, not a bar from a start to an end |
| Colour names in the data (`bar_color_disabled_scale`) | Gap | colours read from a column; FW keeps its validated palette |
| Layered Bar Chart (`bar_layered_transparent`) | Gap | overlapping bars |
| Population Pyramid, diverging stack (`bar_diverging_stack_population_pyramid`) | Draws | Population pyramid |
| Diverging Stacked Bar, neutral parts (`bar_diverging_stack_transform`) | Gap | a Likert scale either side of neutral |
| Bar Chart with Labels (`layer_bar_labels`) | Gap | no value printed on a bar; the tooltip gives it |
| Bar Chart with Label Overlays (`layer_bar_labels_grey`) | Gap | as above |
| Month initials (`bar_month_temporal_initial`) | Gap | a period is labelled with its bin's own words, never shortened |
| Bars centred on time ticks (`bar_month_temporal_band_center`) | Draws | Epidemic curve places a bar on its period |
| Negative values (`bar_negative`) | Draws | bars below zero, inside the plot (Chart 0.28.2, `tests/a-bar-below-zero-is-drawn.test.mjs`); they had been drawn outside it |
| Negative values, horizontal, labelled (`bar_negative_horizontal_label`) | Gap | bars below zero draw (0.28.2); the value printed beside each does not |
| Space-saving axis (`bar_axis_space_saving`) | Gap | labels inside the axis |
| Heat Lane Chart (`bar_heatlane`) | Gap | |

## Histograms, density and dot plots

| Example | Mark | Note |
| --- | --- | --- |
| Histogram (`histogram`) | Gap | counting values into bins is not done; Cases by period bins dates only |
| From binned data (`bar_binned_data`) | After a step | bins already in the table draw as Bars |
| Log-scaled Histogram (`histogram_log`) | Gap | |
| Non-linear Histogram (`histogram_nonlinear`) | Gap | |
| Relative Frequency Histogram (`histogram_rel_freq`) | Gap | |
| Density Plot (`area_density`) | Gap | a smoothed distribution |
| Stacked Density (`area_density_stacked`) | Gap | |
| 2D Histogram Scatterplot (`circle_binned`) | Gap | |
| 2D Histogram Heatmap (`rect_binned_heatmap`) | Gap | |
| Cumulative Frequency (`area_cumulative_freq`) | Gap | |
| Histogram and cumulative (`layer_cumulative_histogram`) | Gap | |
| Wilkinson Dot Plot (`circle_wilkinson_dotplot`) | Gap | one dot per record, stacked; the classic epidemic curve of cases |
| Isotype Dot Plot (`isotype_bar_chart`) | Gap | pictograms |
| Isotype with Emoji (`isotype_bar_chart_emoji`) | Gap | |
| Percent of total (`bar_percent_of_total`) | After a step | a share computed upstream, then Bars |

## Scatter and strip plots

| Example | Mark | Note |
| --- | --- | --- |
| Scatterplot (`point_2d`) | Draws | Two numbers against each other |
| 1D Strip Plot (`tick_dot`) | Gap | every value on one scale needs a date (Every value through time) or a subject per row (Range of each) |
| Strip Plot (`tick_strip`) | Draws | Range of each, one row per subject; `tests/chart-points.test.mjs` |
| Coloured Scatterplot (`point_color_with_shape`) | Gap | Two numbers colours by a column; a shape per category is not drawn |
| Bubble Plot (`point_bubble`) | Gap | a third number as size |
| Null values in grey (`point_invalid_color`) | Draws | a mark with no number to shade by is grey, and counted; `tests/chart-points.test.mjs` |
| Filled Circles (`circle`) | Draws | Two numbers against each other |
| Bubble Plot, Gapminder (`circle_bubble_health_income`) | Gap | size and colour |
| Bubble Plot, natural disasters (`circle_natural_disasters`) | Gap | |
| Text marks (`text_scatterplot_colored`) | Gap | a label in place of the mark |
| Image-based Scatter (`scatter_image`) | Gap | |
| Custom tick labels (`circle_custom_tick_labels`) | Gap | |
| Jittered dot plot (`point_offset_random`) | Gap | |

## Line charts

| Example | Mark | Note |
| --- | --- | --- |
| Line Chart (`line`) | Draws | Bars drawn as a line, or Epidemic curve |
| With point markers (`line_overlay`) | Draws | Chart's line has a dot at each value |
| Stroked point markers (`line_overlay_stroked`) | Draws | as above |
| Multi Series Line Chart (`line_color`) | Draws | Series together |
| Multi series with repeat (`repeat_layer`) | Draws | Series together |
| Halo stroke (`line_color_halo`) | Draws | Series together |
| Slope Graph (`line_slope`) | Gap | two time points joined per category |
| Step Chart (`line_step`) | Gap | |
| Monotone interpolation (`line_monotone`) | Gap | a smoothed line between values |
| Conditional axis (`line_conditional_axis`) | Gap | |
| Connected Scatterplot (`connected_scatterplot`) | Gap | |
| Bump Chart (`line_bump`) | Gap | ranks over time |
| Varying size, trail (`trail_color`) | Gap | |
| Comet chart (`trail_comet`) | Gap | |
| Markers and invalid values (`line_skip_invalid_mid_overlay`) | Draws | a line breaks where a value is missing, in panels and, since Chart 0.28.2, in Series together, which had joined across it; `tests/a-series-line-breaks-at-a-gap.test.mjs` |
| CO2 in the atmosphere (`layer_line_co2_concentration`) | Gap | a trend and its annotation layered |
| Ranks over time (`window_rank`) | Gap | |
| Sine and cosine (`sequence_line_fold`) | Gap | generated data; not a table |
| Varying stroke dash (`line_strokedash`) | Draws | Series together draws a series as a dashed line; `tests/chart-series.browser.mjs` |
| A dashed part (`line_dashed_part`) | Gap | a projected part drawn dashed |

## Area charts

| Example | Mark | Note |
| --- | --- | --- |
| Area Chart (`area`) | Gap | |
| Gradient (`area_gradient`) | Gap | |
| With lines and markers (`area_overlay`) | Gap | |
| Stacked Area Chart (`stacked_area`) | Gap | |
| Normalized Stacked Area (`stacked_area_normalize`) | Gap | |
| Streamgraph (`stacked_area_stream`) | Gap | |
| Horizon Graph (`area_horizon`) | Gap | |

## Table-based plots

| Example | Mark | Note |
| --- | --- | --- |
| Table Heatmap (`rect_heatmap`) | Draws | Heat map |
| Annual Weather Heatmap (`rect_heatmap_weather`) | Draws | Heat map, by date |
| Punch card (`circle_github_punchcard`) | Gap | a bubble per cell |
| Heatmap with Labels (`layer_text_heatmap`) | Gap | no value printed in a cell; the tooltip gives it |
| Lasagna Plot (`rect_lasagna`) | Draws | Heat map, a row per series and a column per date |
| Mosaic Chart (`rect_mosaic_labelled_with_offset`) | Gap | |
| Wind Vector Map (`point_angle_windvector`) | Elsewhere | a map's marks |

## Circular plots

| Example | Mark | Note |
| --- | --- | --- |
| Pie Chart (`arc_pie`) | Gap | |
| Pie with percentage tooltip (`arc_pie_normalize_tooltip`) | Gap | |
| Donut Chart (`arc_donut`) | Gap | |
| Pie with Labels (`layer_arc_label`) | Gap | |
| Radial Plot (`arc_radial`) | Gap | |
| Pyramid Pie Chart (`arc_pie_pyramid`) | Gap | |

## Advanced calculations

| Example | Mark | Note |
| --- | --- | --- |
| Difference from average (`joinaggregate_mean_difference`) | Gap | no step puts a group's mean beside each of its rows; Relate refuses to match on the column it would compare (found 2026-12-06) |
| Difference from annual average (`joinaggregate_mean_difference_by_year`) | Gap | as above, within groups |
| Residuals (`joinaggregate_residual_graph`) | Gap | Regression does not give each row's residual (found 2026-12-06) |
| Waterfall Chart (`waterfall_chart`) | Gap | |
| Top-K items (`window_top_k`) | Gap | Select rows keeps rows by a condition, not the first *n* by a value (found 2026-12-06) |
| Top-K with "Others" (`window_top_k_others`) | Gap | the tail folded into one bar |
| Lookup to combine data (`lookup`) | After a step | Relate, then Bars |
| Parallel Coordinates (`parallel_coordinate`) | Gap | |
| Argmax bar (`bar_argmax`) | Gap | no step names the row with the largest value in each group (found 2026-12-06) |
| Averages over raw values (`layer_line_mean_point_raw`) | Gap | two layers on one chart |
| Rolling averages over raw values (`layer_line_rolling_mean_point_raw`) | Gap | a moving average over the counts, as an epidemic curve often carries |
| Benchmarking results (`layer_line_window`) | Gap | |
| QQ Plot (`point_quantile_quantile`) | Gap | |
| Linear Regression (`layer_point_line_regression`) | Gap | Two numbers draws a diagonal where asked, never a fitted line |
| Loess Regression (`layer_point_line_loess`) | Gap | |
| Imputing by window (`window_impute_null`) | Gap | |
| Ternary chart (`ternary`) | Gap | |

## Error bars and box plots

| Example | Mark | Note |
| --- | --- | --- |
| Error bars, confidence interval (`layer_point_errorbar_ci`) | Draws | An estimate with its interval |
| Error bars, standard deviation (`layer_point_errorbar_stdev`) | Gap | an interval is drawn with its level, as lower and upper n%; a standard deviation has none |
| Line with a confidence band (`layer_line_errorband_ci`) | Draws | An estimate with its interval, lag-response |
| Mean and standard deviation over a scatter (`layer_scatter_errorband_1D_stdev_global_mean`) | Gap | |
| Box Plot, min and max (`boxplot_minmax_2D_vertical`) | Gap | |
| Tukey Box Plot (`boxplot_2D_vertical`) | Gap | |
| Box Plot from summaries (`boxplot_preaggregated`) | Gap | |

## Labels and annotation

| Example | Mark | Note |
| --- | --- | --- |
| Bars with labels and emoji (`layer_bar_fruit`) | Gap | |
| Bars beyond a threshold (`layer_bar_annotations`) | Gap | a line at a threshold, the bars past it marked; an alert threshold on a curve |
| Mean over precipitation (`layer_precipitation_mean`) | Gap | a reference line at the mean |
| Histogram with a mean (`layer_histogram_global_mean`) | Gap | |
| Highlighted rectangles (`layer_falkensee`) | Gap | periods shaded behind a line, such as an intervention |
| Likert distributions (`layer_likert`) | Gap | |
| Comparative Likert (`concat_layer_voyager_result`) | Gap | |

## Other layered plots

| Example | Mark | Note |
| --- | --- | --- |
| Candlestick (`layer_candlestick`) | Gap | |
| Ranged Dot Plot (`layer_ranged_dot`) | Gap | Range of each draws each value as a tick, with no line joining a row's two ends |
| Bullet Chart (`facet_bullet`) | Gap | |
| Dual axis (`layer_dual_axis`) | Gap, by choice | Fieldwork's figures keep one axis; two measures are two charts |
| Weekly weather (`bar_layered_weather`) | Gap | |
| Wheat and wages (`wheat_wages`) | Gap | |

## Small multiples, repeat and concatenation

| Example | Mark | Note |
| --- | --- | --- |
| Trellis Bar Chart (`trellis_bar`) | Draws | panels by a column, one above another, each its own scale; `tests/chart-panels.test.mjs` |
| Trellis Stacked Bar (`trellis_stacked_bar`) | Gap | |
| Trellis Scatter (`trellis_scatter`) | Gap | |
| Trellis Histograms (`trellis_bar_histogram`) | Gap | |
| Anscombe's Quartet (`trellis_anscombe`) | Gap | four scatters side by side |
| Becker's Barley (`trellis_barley`) | Gap | |
| Trellis Area (`trellis_area`) | Gap | |
| Seattle temperatures, trellis (`trellis_area_seattle`) | Gap | |
| Faceted Density (`area_density_facet`) | Gap | |
| Compact grid of bars (`facet_grid_bar`) | Gap | |
| Vertical Concatenation (`vconcat_weather`) | Elsewhere | two Charts placed in a write-up |
| Repeated histograms (`repeat_histogram`) | Gap | |
| Marginal Histograms (`concat_marginal_histograms`) | Gap | |
| Discretizing scales (`concat_bar_scales_discretize`) | Gap | |
| Nested concatenation (`nested_concat_align`) | Elsewhere | a write-up's layout |
| Population Pyramid, concatenated (`concat_population_pyramid`) | Draws | Population pyramid |

## Maps

| Example | Mark | Note |
| --- | --- | --- |
| Choropleth (`geo_choropleth`) | Elsewhere | Map, polygons shaded by value |
| One dot per place (`geo_circle`) | Elsewhere | Map, point layers |
| Dots over a shape (`geo_layer`) | Elsewhere | Map |
| Rules from one airport (`geo_rule`) | Elsewhere | Map, line layers; Measure distance writes them |
| Three choropleths (`geo_repeat`) | Elsewhere | Map, panels |
| Capitals with labels (`geo_text`) | Elsewhere | Map |
| Line between airports (`geo_line`) | Elsewhere | Map, line layers |
| Faceted by income bracket (`geo_trellis`) | Elsewhere | Map, panels |
| London Tube lines (`geo_layer_line_london`) | Elsewhere | Map, line layers |
| Projection explorer (`geo_params_projections`) | Elsewhere | |
| Earthquakes (`interactive_geo_earthquakes`) | Elsewhere | |
| Species habitat, faceted (`interactive_geo_facet_species`) | Elsewhere | |

## Interactive

Every example under *Interactive Charts* and *Interactive Multi-View Displays* (32 in all) is marked **Interaction**:
a hover, a brush, a legend that filters, linked views, a search box. Chart's figures are made to be printed and cited;
which of these a practitioner needs while exploring is a question for the worked example, not a gap by itself.

## Count

One row per example; an example the gallery lists in two sections is counted once.

| Mark | Examples |
| --- | --- |
| Draws | 25 |
| After a step | 4 |
| To check | 0 |
| Gap | 112, one of them by choice (a second axis) |
| Elsewhere | 15 |
| Interaction | 33 |
| **All** | **189** |

The community examples the gallery links to are outside this inventory.

**The 20 rows marked To check were checked on 2026-12-06**, each by a test run through Vega or, for a feature Chart
lacks, by its code: 8 draw and 12 are gaps. Two of the eight drew wrongly until then, and were repaired from failing
tests (Chart 0.28.2):

- A bar below zero was drawn outside the plot, because the scale was held at zero.
- Series together joined a line across a missing value while its caption said it was left as a gap.

A stacked chart's tooltip also read *cases* whatever its axis said.

**The charts worked example reproduces the gallery** (the practitioner, 2026-12-06: *"We are supposed to reproduce as
much of the Vega-lite gallery and if we can use our worked example data well and good"*).
[example-charts](https://github.com/digital-twin-ph/example-charts) has one workflow for each gallery example, named after
it, built from a worked example's own steps. Five rows marked After a step were found to need a step Fieldwork does not
have, and are marked Gap above. Of the 29 left that Chart draws, or draws after a step, **27 are reproduced**. Two are not,
for want of data, not of Chart:

| Example | Why not yet |
| --- | --- |
| Line with a confidence band (`layer_line_errorband_ci`) | the one worked example that draws it, the dengue lag-response, needs satellite steps that do not run in the charts example's build |
| Null values in grey (`point_invalid_color`) | no worked example's table has two columns of numbers and a third with empty cells to shade by |

## What this does not establish

- **Draws** is read from Chart's manual and forms. The 27 reproduced were seen as figures, in Chromium; the two not
  reproduced were not.
- **To check** rows are open until tried in the worked example.
- No dataset's licence has been read; the worked example's data is chosen after that.
- Which gaps matter is the practitioner's call. Several are routine in surveillance and are noted where so (a moving
  average, a threshold line, a dot per case, shaded periods); the rest are recorded without a ranking.
