/** COLORBREWER'S SCHEMES AT EACH NUMBER OF CLASSES (2026-12-15), for a map classed in other than five: the practitioner,
 *  of JLT's palette links, "For class colors we can perhaps also use color brewer (Cynthia Brewer) palettes", and "Yes
 *  to all" to taking Brewer's own colours at three to nine classes. Brewer chose each scheme's colours for its number
 *  of classes, so three classes are Brewer's three, not three of the five. Only the schemes Fieldwork offers, copied as
 *  the file gives them, rgb() written as hex; at five each is the five Fieldwork drew before.
 *
 *  Source: https://colorbrewer2.org/export/colorbrewer.json, fetched 2026-12-15.
 *  Brewer C A, Harrower M and The Pennsylvania State University, ColorBrewer 2.0, https://colorbrewer2.org/.
 *  Apache License 2.0: copyright (c) 2002 Cynthia Brewer, Mark Harrower, and The Pennsylvania State University;
 *  https://raw.githubusercontent.com/axismaps/colorbrewer/master/LICENCE.txt. */
export const COLORBREWER={
  YlGnBu:{
    3:['#edf8b1','#7fcdbb','#2c7fb8'],
    4:['#ffffcc','#a1dab4','#41b6c4','#225ea8'],
    5:['#ffffcc','#a1dab4','#41b6c4','#2c7fb8','#253494'],
    6:['#ffffcc','#c7e9b4','#7fcdbb','#41b6c4','#2c7fb8','#253494'],
    7:['#ffffcc','#c7e9b4','#7fcdbb','#41b6c4','#1d91c0','#225ea8','#0c2c84'],
    8:['#ffffd9','#edf8b1','#c7e9b4','#7fcdbb','#41b6c4','#1d91c0','#225ea8','#0c2c84'],
    9:['#ffffd9','#edf8b1','#c7e9b4','#7fcdbb','#41b6c4','#1d91c0','#225ea8','#253494','#081d58']},
  YlOrRd:{
    3:['#ffeda0','#feb24c','#f03b20'],
    4:['#ffffb2','#fecc5c','#fd8d3c','#e31a1c'],
    5:['#ffffb2','#fecc5c','#fd8d3c','#f03b20','#bd0026'],
    6:['#ffffb2','#fed976','#feb24c','#fd8d3c','#f03b20','#bd0026'],
    7:['#ffffb2','#fed976','#feb24c','#fd8d3c','#fc4e2a','#e31a1c','#b10026'],
    8:['#ffffcc','#ffeda0','#fed976','#feb24c','#fd8d3c','#fc4e2a','#e31a1c','#b10026']},
  Blues:{
    3:['#deebf7','#9ecae1','#3182bd'],
    4:['#eff3ff','#bdd7e7','#6baed6','#2171b5'],
    5:['#eff3ff','#bdd7e7','#6baed6','#3182bd','#08519c'],
    6:['#eff3ff','#c6dbef','#9ecae1','#6baed6','#3182bd','#08519c'],
    7:['#eff3ff','#c6dbef','#9ecae1','#6baed6','#4292c6','#2171b5','#084594'],
    8:['#f7fbff','#deebf7','#c6dbef','#9ecae1','#6baed6','#4292c6','#2171b5','#084594'],
    9:['#f7fbff','#deebf7','#c6dbef','#9ecae1','#6baed6','#4292c6','#2171b5','#08519c','#08306b']}} as const satisfies Record<string,Record<number,readonly string[]>>;
