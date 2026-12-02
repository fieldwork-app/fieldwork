# R surveillance 1.25.0 reference for tests/farrington.test.mjs: run from the repository root with
#   Rscript scripts/farrington-reference.R
# Needs the R packages surveillance and jsonlite. Simulated counts from a fixed seed, so the data are no one's.
.libPaths(c(Sys.getenv("R_LIBS_USER"),.libPaths())); suppressMessages(library(surveillance))
set.seed(20261202)
n <- 52*7; t <- 1:n
mu <- exp(2.2 + 0.0008*t + 0.5*sin(2*pi*t/52) + 0.25*cos(2*pi*t/52))
y <- rnbinom(n, mu=mu, size=6)
y[300:303] <- y[300:303] + c(9, 16, 12, 6)       # a seeded outbreak
y[100] <- y[100] + 25                             # and a lone spike
s <- new("sts", observed=matrix(y), freq=52, start=c(2019,1))
out <- function(r){ list(upper=as.numeric(upperbound(r)), alarm=as.integer(alarms(r)), expected=as.numeric(r@control$expected),
  score=as.numeric(r@control$score), phi=as.numeric(r@control$phiVector), trend=as.numeric(r@control$trend)) }
range <- (52*5+8):n
d <- farringtonFlexible(s, control=list(range=range, b=5, w=3, alpha=0.05, thresholdMethod="delta"))
nf <- farringtonFlexible(s, control=list(range=range, b=5, w=3, alpha=0.05, noPeriods=10, pastWeeksNotIncluded=26, thresholdMethod="nbPlugin"))
dp <- sts2disProg(s); cdc <- algo.cdc(dp, control=list(range=range, b=5, m=1, alpha=0.025))
res <- list(source="R surveillance 1.25.0, simulated weekly counts (set.seed(20261202), rnbinom mean exp(2.2+0.0008t+0.5sin+0.25cos), size 6, outbreak at weeks 300-303, a spike at 100)",
  observed=y, range=range, delta=out(d), noufaily=out(nf),
  cdc=list(upper=as.numeric(cdc$upperbound), alarm=as.integer(cdc$alarm), aggr=as.numeric(cdc$aggr)))
writeLines(jsonlite::toJSON(res, digits=I(17), na="null", auto_unbox=TRUE), "tests/fixtures/farrington-reference.json")
cat("alarms delta", sum(res$delta$alarm,na.rm=TRUE), "noufaily", sum(res$noufaily$alarm,na.rm=TRUE), "cdc", sum(res$cdc$alarm), "\n")
