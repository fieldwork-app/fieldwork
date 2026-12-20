# Draft: sources and step text for Hagelloch's secondary cases

_Created 2026-12-20 · Updated 2026-12-20_

**Drafted 2026-12-20, not yet reviewed.** Nothing here is in the example yet. The two steps it describes are:
"Secondary cases per child, if every child were alike" (Poisson) and "How unevenly the children infected others"
(negative binomial), in *Who infected whom* (Regression 0.17.0, 0.235).

Written for: the practitioner, deciding which sources the example cites and what each step's description says.

## What the example's numbers are

Fitted in the Fieldwork kernel, the same as statsmodels 0.15.0 on the same 188 children:

- The mean is 0.979 secondary cases per child: 184 infections credited to an infector, spread over 188 children.
  The other 4 children have no infector recorded.
- The Poisson fit's Pearson dispersion is 7.0. A Poisson model allows 1.
- The negative binomial fit gives alpha 3.93 (SE 0.77), so k = 1 / alpha = 0.255.

## Proposed sources

All of these are open to read. Their licences differ, as noted.

1. **Lloyd-Smith, Schreiber, Kopp & Getz 2005, Nature 438:355–359.** This paper defines k as the dispersion of the
   offspring distribution. Small k means a few cases cause most of the transmission.
   - Open copy: https://pmc.ncbi.nlm.nih.gov/articles/PMC7094981
   - It is free only under the COVID-19 permission, which may lapse.
   - Lasting alternative: the author's copy at UCLA, https://faculty.eeb.ucla.edu/lloydsmith/publications/publications_files/Nature_LloydSmith_2005_Superspreading%20and%20individual%20variation.pdf
   - The UCLA copy is a PDF and was not opened.
2. **Lloyd-Smith 2007, PLoS ONE 2:e180 (CC-BY).** This paper shows how k is estimated by maximum likelihood.
   - Open copy: https://pmc.ncbi.nlm.nih.gov/articles/PMC1791715/
   - In small samples the estimate of k tends to come out too high, which understates how uneven the counts are.
     It suggests at least 100 cases. Hagelloch has 188.
   - Uncounted infections bias k in a way more data does not fix. That matters here because of the 4 children with no
     infector.
3. **Blumberg & Lloyd-Smith 2013, Epidemics 5:131–145.** This paper gives measles values to compare against.
   - Open copy (author manuscript): https://pmc.ncbi.nlm.nih.gov/articles/PMC3821076
   - US chains 1997–1999 gave k = 0.32 (0.2 to 0.8). Canadian chains 1998–2001 gave about 0.2.
   - Those come from highly vaccinated populations, not a 19th-century village. No open paper gives a k for
     Hagelloch itself.
4. **Woolhouse et al. 1997, PNAS 94:338–342.** This is the "20/80" observation: about 20% of hosts account for about
   80% of transmission.
   - Open copy: https://pmc.ncbi.nlm.nih.gov/articles/PMC19338
   - Lloyd-Smith 2005 found the share varies by disease, so it is a rule of thumb.
5. **statsmodels NegativeBinomial and R's NegBinomial pages.** These state alpha and k = 1 / alpha.
   - statsmodels: https://www.statsmodels.org/stable/generated/statsmodels.discrete.discrete_model.NegativeBinomial.html
   - R: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/NegBinomial.html
   - In R's terms, `size` is k.

Left out:

- **Green 2021, a CC-BY tutorial.** It is about health behaviour, and one passage on theta may have the direction
  reversed; that needs checking before citing it.
- **Becker et al. 2016, PNAS.** Its dispersion parameter measures variation in reporting, not in transmission.

## Proposed step descriptions

- **Secondary cases per child, if every child were alike.** The mean number of children each child infected, as if
  every child were as likely to infect others. The Pearson dispersion says how far the counts are from that.
- **How unevenly the children infected others.** The same mean, with k: the smaller k is, the more the infections
  came from a few children. Measles chains elsewhere have given k about 0.2 to 0.3 (Blumberg & Lloyd-Smith 2013).

## Not done

- The supplementary table of Lloyd-Smith 2005 may give k for other diseases. It is a PDF and needs your permission to
  download.
