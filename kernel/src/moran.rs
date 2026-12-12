//! CLUSTERED BEYOND CHANCE, OVER AREAS (experiment 247). Moran's I over a whole layer and Anselin's local Moran for each
//! area, with row-standardised neighbours given as lists, and their significance by shuffling the values.
//!
//! AS PYSAL'S ESDA 2.10.0 DEFINES THEM, term for term, so the lab can hold one against the other:
//! - global: z = y - mean; I = n / S0 * sum(z * Wz) / sum(z^2); E[I] = -1/(n-1). Every row has at least one neighbour
//!   (an island is given its nearest before this is called), so with rows standardised S0 = n.
//! - local: z = (y - mean) / sd, the sd of the population (numpy's default); I_i = (n-1) * z_i * (Wz)_i / sum(z^2).
//!   Quadrant 1 high among high, 2 low among high, 3 low among low, 4 high among low (esda's, not GeoDa's).
//! - significance: esda's "directed" pseudo p-value, (the smaller of the two tails' counts + 1) / (shuffles + 1), a tie
//!   counted in either tail. The global value shuffles every z; each area's keeps its own value and draws its neighbours' from the other n-1
//!   without replacement (conditional randomisation).
//! - rates (the practitioner, 2026-12-08: "Rate-adjusted Moran's I"): Assunção and Reis's standardised rates, esda's
//!   `assuncao_rate`: each rate less the overall rate, over the square root of its empirical Bayes variance.
//!
//! The shuffles come from mulberry32, the stream Space-time scan draws, so a seed repeats a run. They are not numpy's,
//! so the p-values agree with esda's within what 999 shuffles allow, not to the digit.

use libm::sqrt;

/// The layer's figures at `moran_ptr(4)`: I, E[I], the shuffles' p-value, their mean, their standard deviation, the
/// shuffles' z, then V[I] under randomization and the z from it, as ArcGIS states them.
pub const GLOBAL: usize = 8;
/// Each area's figures after them: local I, its quadrant (1 to 4), its p-value, the lag of its standardised value.
pub const PER_AREA: usize = 4;

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_TOO_FEW: i32 = -2;
pub const ERR_NEIGHBOURS: i32 = -3;
pub const ERR_RATE: i32 = -4;
pub const ERR_CONSTANT: i32 = -5;

static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut AREAS: usize = 0;
static mut LINKS: usize = 0;
static mut RNG: u32 = 0;
const PAGE: usize = 65_536;

#[cfg(test)]
pub static MORAN_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

#[cfg(target_arch = "wasm32")]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let Some(pages) = bytes.checked_add(PAGE - 1).map(|b| b / PAGE) else { return false };
        let old = core::arch::wasm32::memory_grow(0, pages);
        if old == usize::MAX {
            return false;
        }
        BASE = old * PAGE;
        CAPACITY = pages * PAGE;
        true
    }
}
#[cfg(not(target_arch = "wasm32"))]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        BASE = buffer.as_mut_ptr() as usize;
        CAPACITY = bytes;
        true
    }
}

/// The regions, in eight-byte slots: values (n), populations (n), where each area's list starts (n + 1), the lists (m),
/// the result (GLOBAL + PER_AREA n), then working room: z (n), a shuffle (n), indices (n).
fn offset(which: usize) -> usize {
    let (n, m) = unsafe { (AREAS, LINKS) };
    let sizes = [n, n, n + 1, m, GLOBAL + PER_AREA * n, n, n, n];
    sizes[..which].iter().sum::<usize>() * 8
}

/// Room for `areas` areas with `links` neighbour entries in all. 1, or 0 where there are none or memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn moran_prepare(areas: u32, links: u32) -> u32 {
    let (n, m) = (areas as u128, links as u128);
    if areas == 0 || !crate::fits((n * 7 + 1 + m + GLOBAL as u128 + PER_AREA as u128 * n) * 8) {
        return 0;
    }
    unsafe {
        AREAS = areas as usize;
        LINKS = links as usize;
    }
    if !grow(offset(8)) {
        unsafe { AREAS = 0 };
        return 0;
    }
    1
}

/// Where the values (0), populations (1), list starts (2, as f64), lists (3, as f64) and result (4) are.
#[unsafe(no_mangle)]
pub extern "C" fn moran_ptr(which: u32) -> usize {
    unsafe { BASE + offset(which.min(7) as usize) }
}

fn slice<'a>(which: usize, len: usize) -> &'a mut [f64] {
    unsafe { core::slice::from_raw_parts_mut((BASE + offset(which)) as *mut f64, len) }
}

/// mulberry32, as Space-time scan's.
fn next() -> f64 {
    unsafe {
        RNG = RNG.wrapping_add(0x6d2b_79f5);
        let mut v = RNG;
        v = (v ^ (v >> 15)).wrapping_mul(v | 1);
        v ^= v.wrapping_add((v ^ (v >> 7)).wrapping_mul(v | 61));
        ((v ^ (v >> 14)) as f64) / 4_294_967_296.0
    }
}
fn below(k: usize) -> usize {
    let i = (next() * k as f64) as usize;
    if i >= k { k - 1 } else { i }
}

/// esda's directed pseudo p-value from how many shuffles came out at or above the observed value.
/// AT LEAST AS LARGE, A TIE INCLUDED. A shuffle equal to the observed statistic in exact arithmetic can come out a rounding
/// error either side, because the two are summed in different orders; so a difference within 1e-9 of their size is a tie,
/// and a tie counts as at or above, as esda counts it. Found by lab check 63 (2026-12-08): on whole-number values, area
/// 0's 18 ties in 560 draws were counted below, giving p 0.008 for 0.039.
fn reaches(s: f64, observed: f64) -> bool {
    s >= observed - 1e-9 * observed.abs().max(s.abs())
}

/// THE SMALLER TAIL, A TIE IN EITHER (2026-12-09). esda folds to the smaller of at-or-above and all-less-at-or-above,
/// which counts a tie on the upper tail only: on the lower tail ties were left out, and the p came out too small. Lab
/// check 63's exact p found it on nine areas of three layers (0.026 for 0.076 on one, labelled); and where an area's
/// value is the mean every draw ties, and its p was the smallest there is. With no ties this is esda's p.
fn directed(at_or_above: usize, at_or_below: usize, shuffles: usize) -> f64 {
    (at_or_above.min(at_or_below) as f64 + 1.0) / (shuffles as f64 + 1.0)
}

/// Assunção and Reis's standardised rates, as esda's `assuncao_rate`: events over populations, less the overall rate,
/// over the square root of each area's empirical Bayes variance (its own sampling variance where that comes out below 0).
pub fn assuncao_rate(events: &[f64], populations: &[f64], out: &mut [f64]) -> bool {
    let n = events.len();
    let (e_sum, b_sum): (f64, f64) = (events.iter().sum(), populations.iter().sum());
    if !(b_sum > 0.0) || populations.iter().any(|b| !(*b > 0.0)) || events.iter().any(|e| !(*e >= 0.0)) {
        return false;
    }
    let b = e_sum / b_sum;
    let mut s2 = 0.0;
    for i in 0..n {
        let y = events[i] / populations[i];
        s2 += populations[i] * (y - b) * (y - b);
    }
    s2 /= b_sum;
    let a = s2 - b / (b_sum / n as f64);
    for i in 0..n {
        let raw = a + b / populations[i];
        let v = if raw < 0.0 { b / populations[i] } else { raw };
        if !(v > 0.0) {
            return false;
        }
        out[i] = (events[i] / populations[i] - b) / sqrt(v);
    }
    true
}

fn global_i(z: &[f64], starts: &[f64], lists: &[f64], ss: f64) -> f64 {
    let n = z.len();
    let mut sum = 0.0;
    for i in 0..n {
        let (from, to) = (starts[i] as usize, starts[i + 1] as usize);
        let w = 1.0 / (to - from) as f64;
        let mut lag = 0.0;
        for j in &lists[from..to] {
            lag += w * z[*j as usize];
        }
        sum += z[i] * lag;
    }
    // S0 = n with rows standardised, so n / S0 is 1.
    sum / ss
}

/// Runs both statistics. `rate` 1 reads events at 0 and populations at 1 and standardises them first; 0 reads values at
/// 0. Returns the number of areas, or a negative code.
#[unsafe(no_mangle)]
pub extern "C" fn moran_run(rate: u32, shuffles: u32, seed: u32) -> i32 {
    let (n, m) = unsafe { (AREAS, LINKS) };
    if n == 0 {
        return ERR_NOT_PREPARED;
    }
    if n < 3 {
        return ERR_TOO_FEW;
    }
    let starts = slice(2, n + 1);
    let lists = slice(3, m);
    if starts[0] != 0.0 || starts[n] as usize != m {
        return ERR_NEIGHBOURS;
    }
    for i in 0..n {
        let (from, to) = (starts[i] as usize, starts[i + 1] as usize);
        if to <= from || to > m {
            return ERR_NEIGHBOURS;
        }
        for j in &lists[from..to] {
            let j = *j as usize;
            if j >= n || j == i {
                return ERR_NEIGHBOURS;
            }
        }
    }
    if rate == 1 {
        let standardised = slice(5, n);
        if !assuncao_rate(slice(0, n), slice(1, n), standardised) {
            return ERR_RATE;
        }
        slice(0, n).copy_from_slice(standardised);
    }
    let y = slice(0, n);
    let mean = y.iter().sum::<f64>() / n as f64;
    let z = slice(5, n);
    for i in 0..n {
        z[i] = y[i] - mean;
    }
    let ss: f64 = z.iter().map(|v| v * v).sum();
    if !(ss > 0.0) {
        return ERR_CONSTANT;
    }
    let out = slice(4, GLOBAL + PER_AREA * n);
    let shuffles = shuffles as usize;
    unsafe { RNG = seed };

    // THE LAYER: every value shuffled across the areas.
    let observed = global_i(z, starts, lists, ss);
    out[0] = observed;
    out[1] = -1.0 / (n as f64 - 1.0);
    // THE LAYER'S z BY FORMULA, AS ARCGIS STATES IT (the practitioner, 2026-12-11: "Follow ArcGIS convention"):
    // z = (I - E[I]) / sqrt(V[I]), V[I] under randomization (Cliff and Ord; esda's VI_rand), on the values the shuffles
    // use. The rows are standardised, so S0 = n. Read before z is rescaled for the local statistic below.
    {
        let colsum = slice(7, n);
        colsum.fill(0.0);
        let mut s1 = 0.0;
        for i in 0..n {
            let (from, to) = (starts[i] as usize, starts[i + 1] as usize);
            let a = 1.0 / (to - from) as f64;
            for j in &lists[from..to] {
                let j = *j as usize;
                colsum[j] += a;
                let (jf, jt) = (starts[j] as usize, starts[j + 1] as usize);
                if lists[jf..jt].iter().any(|k| *k as usize == i) {
                    let b = 1.0 / (jt - jf) as f64;
                    s1 += 0.5 * (a + b) * (a + b);
                } else {
                    s1 += a * a;
                }
            }
        }
        let s2: f64 = colsum.iter().map(|c| (1.0 + c) * (1.0 + c)).sum();
        let nf = n as f64;
        let s0 = nf;
        // Each term as (z² / ss)², so a fourth power is never formed on its own: v⁴ / ss² overflowed past |z| near 1e77
        // and underflowed below 1e-81 (Gemini's review of PR #43, 2026-12-11).
        let k = nf * z.iter().map(|v| { let u = v * v / ss; u * u }).sum::<f64>();
        let a = nf * ((nf * nf - 3.0 * nf + 3.0) * s1 - nf * s2 + 3.0 * s0 * s0);
        let b = k * ((nf * nf - nf) * s1 - 2.0 * nf * s2 + 6.0 * s0 * s0);
        let v = if n > 3 { (a - b) / ((nf - 1.0) * (nf - 2.0) * (nf - 3.0) * s0 * s0) - out[1] * out[1] } else { f64::NAN };
        // A VARIANCE THAT IS ZERO IN EXACT ARITHMETIC comes out as a residual near 1e-16 (a 2 by 2 grid of values 1 to 4,
        // where every area borders every other); a z from it is a number about nothing. V[I] is held to be zero below a
        // trillionth of E[I]², the scale of the terms it is the difference of (Gemini's review of PR #43, 2026-12-11).
        out[6] = if v > 1e-12 * out[1] * out[1] { v } else { f64::NAN };
        out[7] = (observed - out[1]) / sqrt(out[6]);
    }
    let shuffle = slice(6, n);
    shuffle.copy_from_slice(z);
    let (mut above, mut under, mut mean_s, mut m2) = (0usize, 0usize, 0.0, 0.0);
    let mut taken = 0usize;
    for _ in 0..shuffles {
        for i in (1..n).rev() {
            let j = below(i + 1);
            shuffle.swap(i, j);
        }
        let s = global_i(shuffle, starts, lists, ss);
        if reaches(s, observed) {
            above += 1;
        }
        if reaches(observed, s) {
            under += 1;
        }
        // THE SHUFFLES' MEAN AND SPREAD BY WELFORD'S UPDATE: the mean of squares less the squared mean lost half the
        // digits, and left a spread of 5e-9 where every shuffle gave the same I (the review of PR #39).
        let delta = s - mean_s;
        mean_s += delta / (taken + 1) as f64;
        m2 += delta * (s - mean_s);
        taken += 1;
    }
    if shuffles > 0 {
        let sd = sqrt((m2 / shuffles as f64).max(0.0));
        out[2] = directed(above, under, shuffles);
        out[3] = mean_s;
        out[4] = sd;
        // NO SPREAD, NO z: where every shuffle gives the same I (three areas each the other's neighbour), the spread
        // is 0 or a rounding error of it, and z was -inf (the review of PR #39).
        out[5] = if sd > 1e-12 * (observed.abs() + mean_s.abs()) { (observed - mean_s) / sd } else { f64::NAN };
    } else {
        out[2..6].fill(f64::NAN);
    }

    // EACH AREA: its value held, its neighbours drawn from the other n - 1.
    let sd = sqrt(ss / n as f64);
    for v in z.iter_mut() {
        *v /= sd;
    }
    let ss_std: f64 = z.iter().map(|v| v * v).sum();
    let scaling = (n as f64 - 1.0) / ss_std;
    let others = slice(7, n);
    for i in 0..n {
        let (from, to) = (starts[i] as usize, starts[i + 1] as usize);
        let k = to - from;
        let w = 1.0 / k as f64;
        let mut lag = 0.0;
        for j in &lists[from..to] {
            lag += w * z[*j as usize];
        }
        let local = scaling * z[i] * lag;
        let row = &mut out[GLOBAL + PER_AREA * i..GLOBAL + PER_AREA * (i + 1)];
        row[0] = local;
        row[1] = match (z[i] > 0.0, lag > 0.0) {
            (true, true) => 1.0,
            (false, true) => 2.0,
            (false, false) => 3.0,
            (true, false) => 4.0,
        };
        row[3] = lag;
        if shuffles == 0 {
            row[2] = f64::NAN;
            continue;
        }
        // The other areas' indices, for a partial Fisher-Yates draw of k without replacement each shuffle.
        let mut c = 0;
        for j in 0..n {
            if j != i {
                others[c] = j as f64;
                c += 1;
            }
        }
        let (mut at_or_above, mut at_or_below) = (0usize, 0usize);
        for _ in 0..shuffles {
            let mut drawn = 0.0;
            for t in 0..k {
                let pick = t + below(n - 1 - t);
                others.swap(t, pick);
                drawn += z[others[t] as usize];
            }
            let s = scaling * z[i] * w * drawn;
            if reaches(s, local) {
                at_or_above += 1;
            }
            if reaches(local, s) {
                at_or_below += 1;
            }
        }
        row[2] = directed(at_or_above, at_or_below, shuffles);
    }
    n as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Six areas in a row, each touching the next: a chain.
    fn chain(values: &[f64]) -> (Vec<f64>, Vec<f64>) {
        let n = values.len();
        let (mut starts, mut lists) = (vec![0.0], vec![]);
        for i in 0..n {
            if i > 0 {
                lists.push((i - 1) as f64);
            }
            if i + 1 < n {
                lists.push((i + 1) as f64);
            }
            starts.push(lists.len() as f64);
        }
        (starts, lists)
    }

    fn run(values: &[f64], rate: Option<&[f64]>, shuffles: u32, seed: u32) -> (i32, Vec<f64>) {
        let (starts, lists) = chain(values);
        assert_eq!(moran_prepare(values.len() as u32, lists.len() as u32), 1);
        slice(0, values.len()).copy_from_slice(values);
        if let Some(p) = rate {
            slice(1, values.len()).copy_from_slice(p);
        }
        slice(2, starts.len()).copy_from_slice(&starts);
        slice(3, lists.len()).copy_from_slice(&lists);
        let code = moran_run(rate.is_some() as u32, shuffles, seed);
        (code, slice(4, GLOBAL + PER_AREA * values.len()).to_vec())
    }

    #[test]
    fn a_gradient_along_a_chain_is_clustered() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        // By hand: z = -2.5 to 2.5 by 1, sum of z^2 = 17.5; the ends' neighbour is their one neighbour.
        let (code, out) = run(&[1.0, 2.0, 3.0, 4.0, 5.0, 6.0], None, 0, 1);
        assert_eq!(code, 6);
        let z = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
        let lag = [-1.5, -1.5, -0.5, 0.5, 1.5, 1.5];
        let expect: f64 = z.iter().zip(lag).map(|(a, b)| a * b).sum::<f64>() / 17.5;
        assert!((out[0] - expect).abs() < 1e-15, "{} {}", out[0], expect);
        assert!((out[1] + 0.2).abs() < 1e-15);
        assert_eq!(out[GLOBAL + 1], 3.0);
        assert_eq!(out[GLOBAL + PER_AREA * 5 + 1], 1.0);
    }

    #[test]
    fn the_same_seed_gives_the_same_p_values_and_a_strong_pattern_is_rare_under_shuffling() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        let values: Vec<f64> = (0..30).map(|i| i as f64).collect();
        let (_, a) = run(&values, None, 999, 7);
        let (_, b) = run(&values, None, 999, 7);
        assert_eq!(a, b);
        assert!(a[2] < 0.01, "p {}", a[2]);
    }

    #[test]
    fn rates_are_standardised_as_esda_does() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        // esda's own docstring example for assuncao_rate.
        let e = [30.0, 25.0, 25.0, 15.0, 33.0, 21.0, 30.0, 20.0];
        let b = [100.0, 100.0, 110.0, 90.0, 100.0, 90.0, 110.0, 90.0];
        let mut out = [0.0; 8];
        assert!(assuncao_rate(&e, &b, &mut out));
        for (got, want) in out.iter().zip([1.03843594, -0.04099089, -0.56250375, -1.73061861]) {
            assert!((got - want).abs() < 1e-8, "{got} {want}");
        }
    }

    #[test]
    fn a_chain_agrees_with_esda_2_10_0() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        // esda 2.10.0 on the same chain, rows standardised: Moran, Moran_Local and Moran_Rate with no shuffles.
        let (code, out) = run(&[3.0, 7.0, 1.0, 8.0, 2.0, 9.0, 4.0], None, 0, 1);
        assert_eq!(code, 7);
        assert!((out[0] - -0.8919902912621358).abs() < 1e-14, "{}", out[0]);
        let local = [-0.4056865464632455, -0.624133148404993, -1.0391816920943138, -1.075589459084605,
            -1.0610263522884884, -0.7843273231622746, -0.3619972260748959];
        let quadrant = [2.0, 4.0, 2.0, 4.0, 2.0, 4.0, 2.0];
        for i in 0..7 {
            assert!((out[GLOBAL + PER_AREA * i] - local[i]).abs() < 1e-14, "{i}");
            assert_eq!(out[GLOBAL + PER_AREA * i + 1], quadrant[i]);
        }
        let e = [30.0, 25.0, 25.0, 15.0, 33.0, 21.0, 30.0];
        let b = [100.0, 100.0, 110.0, 90.0, 100.0, 90.0, 110.0];
        let (_, rated) = run(&e, Some(&b), 0, 1);
        assert!((rated[0] - -0.3756498664757932).abs() < 1e-14, "{}", rated[0]);
    }

    #[test]
    fn the_layers_z_is_arcgis_by_formula_under_randomization_and_agrees_with_esda() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        // esda 2.10.0, rows standardised, no shuffles: VI_rand and z_rand. The chain's z, -1.82, is in the band ArcGIS
        // pairs with p < 0.10, and its two-tailed p is 0.069 (the practitioner, 2026-12-11: "Follow ArcGIS convention").
        let (_, out) = run(&[3.0, 7.0, 1.0, 8.0, 2.0, 9.0, 4.0], None, 0, 1);
        assert!((out[6] - 0.15916045189244832).abs() < 1e-14, "V[I] {}", out[6]);
        assert!((out[7] - -1.8180852414173285).abs() < 1e-13, "z {}", out[7]);
        let e = [30.0, 25.0, 25.0, 15.0, 33.0, 21.0, 30.0];
        let b = [100.0, 100.0, 110.0, 90.0, 100.0, 90.0, 110.0];
        let (_, rated) = run(&e, Some(&b), 0, 1);
        assert!((rated[6] - 0.12520125017977524).abs() < 1e-14, "rate V[I] {}", rated[6]);
        assert!((rated[7] - -0.590618493858336).abs() < 1e-13, "rate z {}", rated[7]);
        // Three areas: the variance divides by n - 3, so there is none, as esda gives nan.
        let (code, three) = run(&[1.0, 5.0, 2.0], None, 0, 1);
        assert_eq!(code, 3);
        assert!(three[6].is_nan() && three[7].is_nan(), "{} {}", three[6], three[7]);
    }

    #[test]
    fn a_layer_whose_every_shuffle_gives_the_same_i_has_no_z() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        // Three areas each the neighbour of both others: every shuffle gives I = -0.5, so the shuffles' spread is 0 and
        // z is not a number, never a division by a rounding error (the review of PR #39).
        for values in [[1.0, 2.0, 4.0], [0.1, 0.7, 0.3], [3.0, 1e6, -7.5]] {
            assert_eq!(moran_prepare(3, 6), 1);
            slice(0, 3).copy_from_slice(&values);
            slice(2, 4).copy_from_slice(&[0.0, 2.0, 4.0, 6.0]);
            slice(3, 6).copy_from_slice(&[1.0, 2.0, 0.0, 2.0, 0.0, 1.0]);
            assert_eq!(moran_run(0, 999, 5), 3);
            let out = slice(4, GLOBAL).to_vec();
            assert!((out[0] + 0.5).abs() < 1e-12, "{}", out[0]);
            assert!(out[5].is_nan(), "z {} from sd {} for {values:?}", out[5], out[4]);
        }
    }

    #[test]
    fn an_area_at_the_mean_is_evidence_of_nothing() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        // The middle of 1 to 5 is the mean: its local I is 0 in every draw, each draw a tie, and a tie counts as at
        // least as extreme on either tail. Folded as esda folds, every tie counted above and none below, its p was
        // 1 / (shuffles + 1), the smallest there is (the review of lab PR #10, 2026-12-09).
        let (_, out) = run(&[1.0, 2.0, 3.0, 4.0, 5.0], None, 999, 3);
        assert_eq!(out[GLOBAL + PER_AREA * 2], 0.0);
        assert_eq!(out[GLOBAL + PER_AREA * 2 + 2], 1.0, "p {}", out[GLOBAL + PER_AREA * 2 + 2]);
    }

    #[test]
    fn an_area_without_neighbours_or_a_constant_layer_is_refused_by_code() {
        let _g = MORAN_TEST_LOCK.lock().unwrap();
        assert_eq!(run(&[2.0, 2.0, 2.0, 2.0], None, 0, 1).0, ERR_CONSTANT);
        assert_eq!(moran_prepare(3, 2), 1);
        slice(0, 3).copy_from_slice(&[1.0, 2.0, 3.0]);
        slice(2, 4).copy_from_slice(&[0.0, 1.0, 2.0, 2.0]);
        slice(3, 2).copy_from_slice(&[1.0, 0.0]);
        assert_eq!(moran_run(0, 0, 1), ERR_NEIGHBOURS);
    }
}
