//! PAIRWISE GENETIC DISTANCE KERNEL — TN93, SNP, P-DISTANCE (Experiment 259, Genomic Epidemiology Phase B).
//!
//! Computes all N*(N-1)/2 pairwise distances over an aligned nucleotide SequenceSet with:
//! - Tamura-Nei 1993 (`metric = 0`), SNP count (`metric = 1`), and p-distance (`metric = 2`).
//! - HIV-TRACE IUPAC ambiguity modes: `resolve` (0), `average` (1), and `skip` (2, matching R `ape::dist.dna`).
//! - Column site masking (e.g., WHO 2009 43-codon / 129-nt SDRM mask) compacted out before the O(N^2 * U) loop.
//! - Exact rational-scaled 16x16 IUPAC pair tables (all weights are exact multiples of 1/144).
//! - Three mathematically identical inner loops selected per pair:
//!   1. `u64` 8-byte XOR fast-path for ungapped canonical pairs (precomputed base counts, skips identical 8-bp chunks).
//!   2. Branchless 25-cell histogram for gapped canonical pairs.
//!   3. Branchless 256-cell histogram for IUPAC-ambiguous pairs, clamped to each pair's non-gap overlap span.

use crate::region::Region;

pub const METRIC_TN93: u32 = 0;
pub const METRIC_SNP: u32 = 1;
pub const METRIC_P_DISTANCE: u32 = 2;

pub const AMBIG_RESOLVE: u32 = 0;
pub const AMBIG_AVERAGE: u32 = 1;
pub const AMBIG_SKIP: u32 = 2;

const SCALE: f64 = 144.0;

#[inline]
const fn align8(n: usize) -> usize {
    (n + 7) & !7
}

#[inline]
const fn align8_u128(n: u128) -> u128 {
    (n + 7) & !7
}

/// Compact nucleotide code: 0 = gap/unknown, 1=A, 2=C, 3=G, 4=T/U, 5..=15 = IUPAC ambiguities.
#[inline]
fn encode_base(b: u8) -> u8 {
    match b {
        b'A' | b'a' => 1,
        b'C' | b'c' => 2,
        b'G' | b'g' => 3,
        b'T' | b't' | b'U' | b'u' => 4,
        b'R' | b'r' => 5,
        b'Y' | b'y' => 6,
        b'M' | b'm' => 7,
        b'K' | b'k' => 8,
        b'S' | b's' => 9,
        b'W' | b'w' => 10,
        b'B' | b'b' => 11,
        b'D' | b'd' => 12,
        b'H' | b'h' => 13,
        b'V' | b'v' => 14,
        b'N' | b'n' => 15,
        _ => 0,
    }
}

/// 4-bit mask (bit 0=A, bit 1=C, bit 2=G, bit 3=T) for compact codes 0..=15.
const CODE_MASK: [u8; 16] = [
    0,             // 0: gap
    1,             // 1: A
    2,             // 2: C
    4,             // 3: G
    8,             // 4: T
    1 | 4,         // 5: R (A,G)
    2 | 8,         // 6: Y (C,T)
    1 | 2,         // 7: M (A,C)
    4 | 8,         // 8: K (G,T)
    2 | 4,         // 9: S (C,G)
    1 | 8,         // 10: W (A,T)
    2 | 4 | 8,     // 11: B (C,G,T)
    1 | 4 | 8,     // 12: D (A,G,T)
    1 | 2 | 8,     // 13: H (A,C,T)
    1 | 2 | 4,     // 14: V (A,C,G)
    1 | 2 | 4 | 8, // 15: N (A,C,G,T)
];

struct PairTables {
    comp: [u8; 256],
    p1: [u16; 256],
    p2: [u16; 256],
    q: [u16; 256],
    ca: [u16; 256],
    cc: [u16; 256],
    cg: [u16; 256],
    ct: [u16; 256],
}

fn build_pair_tables(mode: u32) -> PairTables {
    let mut t = PairTables {
        comp: [0; 256],
        p1: [0; 256],
        p2: [0; 256],
        q: [0; 256],
        ca: [0; 256],
        cc: [0; 256],
        cg: [0; 256],
        ct: [0; 256],
    };

    for a in 1usize..16 {
        for b in 1usize..16 {
            let idx = (a << 4) | b;
            if mode == AMBIG_SKIP && (a > 4 || b > 4) {
                continue;
            }
            t.comp[idx] = 1;
            let ma = CODE_MASK[a];
            let mb = CODE_MASK[b];

            if mode == AMBIG_RESOLVE {
                let shared = ma & mb;
                if shared != 0 {
                    let k = shared.count_ones() as u16;
                    let w = 288u16 / k; // (2 / k) * 144, exact for k in {1,2,3,4}
                    if (shared & 1) != 0 {
                        t.ca[idx] += w;
                    }
                    if (shared & 2) != 0 {
                        t.cc[idx] += w;
                    }
                    if (shared & 4) != 0 {
                        t.cg[idx] += w;
                    }
                    if (shared & 8) != 0 {
                        t.ct[idx] += w;
                    }
                    continue;
                }
            }

            let denom = (ma.count_ones() * mb.count_ones()) as u16;
            let w = 144u16 / denom; // exact for all denom in {1,2,3,4,6,8,9,12,16}
            for x in 0u8..4 {
                if (ma & (1 << x)) == 0 {
                    continue;
                }
                for y in 0u8..4 {
                    if (mb & (1 << y)) == 0 {
                        continue;
                    }
                    match x {
                        0 => t.ca[idx] += w,
                        1 => t.cc[idx] += w,
                        2 => t.cg[idx] += w,
                        _ => t.ct[idx] += w,
                    }
                    match y {
                        0 => t.ca[idx] += w,
                        1 => t.cc[idx] += w,
                        2 => t.cg[idx] += w,
                        _ => t.ct[idx] += w,
                    }
                    if x == y {
                        continue;
                    }
                    if (x == 0 && y == 2) || (x == 2 && y == 0) {
                        t.p1[idx] += w;
                    } else if (x == 1 && y == 3) || (x == 3 && y == 1) {
                        t.p2[idx] += w;
                    } else {
                        t.q[idx] += w;
                    }
                }
            }
        }
    }
    t
}

/// Exact Tamura-Nei 1993 pairwise evolutionary distance. Returns None when saturated or degenerate.
#[inline]
fn tn93_from_stats(
    n_comp: u32,
    s_p1: f64,
    s_p2: f64,
    s_q: f64,
    n_a: f64,
    n_c: f64,
    n_g: f64,
    n_t: f64,
) -> Option<f64> {
    if n_comp == 0 {
        return None;
    }
    if s_p1 == 0.0 && s_p2 == 0.0 && s_q == 0.0 {
        return Some(0.0);
    }
    let inv_n = 1.0 / (n_comp as f64);
    let inv_2n = 0.5 * inv_n;
    let p1 = s_p1 * inv_n;
    let p2 = s_p2 * inv_n;
    let q = s_q * inv_n;
    let g_a = n_a * inv_2n;
    let g_c = n_c * inv_2n;
    let g_g = n_g * inv_2n;
    let g_t = n_t * inv_2n;
    let g_r = g_a + g_g;
    let g_y = g_c + g_t;
    if g_r <= 0.0 || g_y <= 0.0 {
        return None;
    }
    let k1 = (2.0 * g_a * g_g) / g_r;
    let k2 = (2.0 * g_c * g_t) / g_y;
    if k1 <= 0.0 || k2 <= 0.0 {
        return None;
    }
    let k3 = 2.0 * (g_r * g_y - (g_a * g_g * g_y) / g_r - (g_c * g_t * g_r) / g_y);
    let w1 = 1.0 - p1 / k1 - q / (2.0 * g_r);
    let w2 = 1.0 - p2 / k2 - q / (2.0 * g_y);
    let w3 = 1.0 - q / (2.0 * g_r * g_y);
    if w1 <= 0.0 || w2 <= 0.0 || w3 <= 0.0 {
        return None;
    }
    let d = -k1 * libm::log(w1) - k2 * libm::log(w2) - k3 * libm::log(w3);
    if d.is_finite() {
        Some(if d > 0.0 { d } else { 0.0 })
    } else {
        None
    }
}

// ── MEMORY REGIONS ───────────────────────────────────────────────────────────────────────────────────────────────────
// DIST_IN layout (all offsets 8-byte aligned):
//   0: raw_seqs     [u8; N * L]      (caller writes ASCII sequences, row-major)
//   1: site_mask    [u8; L]          (caller writes 0 = include, 1 = mask; zeroed by prepare)
//   2: stats        [f64; 6]         (output summary: total_pairs, comparable_pairs, skipped_low_overlap,
//                                     saturated_pairs, masked_sites, link_count)
//   3: compact      [u8; N * stride] (internal unmasked compact codes 0..=15, stride = align8(L) for u64 loads)
//   4: unmasked_idx [u32; L]         (internal unmasked column indices)
//   5: flags        [u8; 2 * N]      (internal: has_gap[N], has_ambig[N])
//   6: spans        [u32; 2 * N]     (internal: first_nz[N], last_nz[N])
//   7: base_counts  [u32; 4 * N]     (internal: per-sequence counts of A, C, G, T in unmasked sites)
//   8: present_mask [u16; N]         (internal: bitmask of codes 1..=15 present in each sequence)
//
// DIST_OUT layout:
//   links [f64; 5 * cap]: (i, j, distance, overlap_bp, differences) per passing pair, dynamically grown if needed.

static mut DIST_IN: Region = Region::new();
static mut DIST_N: usize = 0;
static mut DIST_L: usize = 0;

static mut DIST_OUT: Region = Region::new();
static mut DIST_CAP: usize = 0;

fn in_offsets(n: usize, l: usize) -> [usize; 9] {
    let nl = n * l;
    let stride = align8(l);
    let o0 = 0;
    let o1 = align8(o0 + nl);
    let o2 = align8(o1 + l);
    let o3 = align8(o2 + 6 * 8);
    let o4 = align8(o3 + n * stride);
    let o5 = align8(o4 + l * 4);
    let o6 = align8(o5 + 2 * n);
    let o7 = align8(o6 + 2 * n * 4);
    let o8 = align8(o7 + 4 * n * 4);
    [o0, o1, o2, o3, o4, o5, o6, o7, o8]
}

/// Reserve memory for `n` aligned sequences of length `len`. Zeroes `site_mask` so callers only write masked sites.
/// Returns 1 on success, 0 on invalid arguments or OOM.
#[unsafe(no_mangle)]
pub extern "C" fn gen_dist_prepare(n: u32, len: u32) -> u32 {
    if n < 2 || len == 0 {
        return 0;
    }
    let nu = n as u128;
    let lu = len as u128;
    let nl = nu * lu;
    let stride = align8_u128(lu);
    let total = align8_u128(nl)
        + align8_u128(lu)
        + align8_u128(6 * 8)
        + align8_u128(nu * stride)
        + align8_u128(lu * 4)
        + align8_u128(2 * nu)
        + align8_u128(2 * nu * 4)
        + align8_u128(4 * nu * 4)
        + align8_u128(nu * 2);
    let in_region = unsafe { &mut *core::ptr::addr_of_mut!(DIST_IN) };
    let Some(base) = in_region.at_least(total) else {
        return 0;
    };
    unsafe {
        DIST_N = n as usize;
        DIST_L = len as usize;
    }
    let offs = in_offsets(n as usize, len as usize);
    let mask = unsafe { core::slice::from_raw_parts_mut((base + offs[1]) as *mut u8, len as usize) };
    mask.fill(0);

    // Pre-allocate initial output capacity (at least 4096 links).
    let init_cap = (n as usize * 4).max(4096);
    if ensure_out_cap(init_cap).is_none() {
        return 0;
    }
    1
}

fn ensure_out_cap(needed: usize) -> Option<usize> {
    let out_region = unsafe { &mut *core::ptr::addr_of_mut!(DIST_OUT) };
    let cur_cap = unsafe { DIST_CAP };
    if needed <= cur_cap && out_region.base() != 0 {
        return Some(out_region.base());
    }
    let new_cap = needed.max(cur_cap.saturating_mul(2)).max(4096);
    let old_base = out_region.base();
    let base = out_region.at_least((new_cap as u128) * 5 * 8)?;
    if base != old_base && old_base != 0 && cur_cap > 0 {
        unsafe {
            core::ptr::copy_nonoverlapping(old_base as *const f64, base as *mut f64, cur_cap * 5);
        }
    }
    unsafe {
        DIST_CAP = new_cap;
    }
    Some(base)
}

/// Pointer to distance kernel buffers:
/// 0 = raw sequences `[u8; N * L]` (input),
/// 1 = site mask `[u8; L]` (input: 0 keep, nonzero mask),
/// 2 = summary stats `[f64; 6]` (output),
/// 3 = links `[f64; 5 * link_count]` (output; read AFTER `gen_dist_run` because output buffer may grow).
#[unsafe(no_mangle)]
pub extern "C" fn gen_dist_ptr(which: u32) -> usize {
    if which == 3 {
        return unsafe { (*core::ptr::addr_of!(DIST_OUT)).base() };
    }
    let base = unsafe { (*core::ptr::addr_of!(DIST_IN)).base() };
    let offs = in_offsets(unsafe { DIST_N }, unsafe { DIST_L });
    match which {
        0 => base + offs[0],
        1 => base + offs[1],
        2 => base + offs[2],
        _ => 0,
    }
}

/// Compute all pairwise distances for the prepared alignment.
/// - `metric`: 0 = TN93, 1 = SNP, 2 = p-distance
/// - `ambiguity_mode`: 0 = resolve, 1 = average, 2 = skip
/// - `max_distance`: emit links with `distance <= max_distance` (pass `+Infinity` for all pairs)
/// - `min_overlap`: minimum comparable overlapping sites required
/// Returns the number of emitted links, or `u32::MAX` on invalid parameters / OOM.
#[unsafe(no_mangle)]
pub extern "C" fn gen_dist_run(
    metric: u32,
    ambiguity_mode: u32,
    max_distance: f64,
    min_overlap: u32,
) -> u32 {
    let n = unsafe { DIST_N };
    let l = unsafe { DIST_L };
    if n < 2 || l == 0 || metric > METRIC_P_DISTANCE || ambiguity_mode > AMBIG_SKIP || max_distance.is_nan() {
        return u32::MAX;
    }

    let in_base = unsafe { (*core::ptr::addr_of!(DIST_IN)).base() };
    let offs = in_offsets(n, l);
    let raw_seqs = unsafe { core::slice::from_raw_parts((in_base + offs[0]) as *const u8, n * l) };
    let site_mask = unsafe { core::slice::from_raw_parts((in_base + offs[1]) as *const u8, l) };
    let stats = unsafe { core::slice::from_raw_parts_mut((in_base + offs[2]) as *mut f64, 6) };
    let max_stride = align8(l);
    let compact = unsafe { core::slice::from_raw_parts_mut((in_base + offs[3]) as *mut u8, n * max_stride) };
    let unmasked_idx = unsafe { core::slice::from_raw_parts_mut((in_base + offs[4]) as *mut u32, l) };
    let flags = unsafe { core::slice::from_raw_parts_mut((in_base + offs[5]) as *mut u8, 2 * n) };
    let spans = unsafe { core::slice::from_raw_parts_mut((in_base + offs[6]) as *mut u32, 2 * n) };
    let base_counts = unsafe { core::slice::from_raw_parts_mut((in_base + offs[7]) as *mut u32, 4 * n) };
    let present_mask = unsafe { core::slice::from_raw_parts_mut((in_base + offs[8]) as *mut u16, n) };

    // 1. Compact unmasked column indices.
    let mut u_len: usize = 0;
    for k in 0..l {
        if site_mask[k] == 0 {
            unmasked_idx[u_len] = k as u32;
            u_len += 1;
        }
    }
    let masked_sites = l - u_len;
    let u_stride = align8(u_len);
    let u_words = u_stride >> 3;

    // 2. Encode sequences into 8-byte-aligned rows compact[i*u_stride .. i*u_stride+u_stride] with zero-padded tail.
    let (has_gap, has_ambig) = flags.split_at_mut(n);
    let (first_nz, last_nz) = spans.split_at_mut(n);
    for i in 0..n {
        let src = &raw_seqs[i * l..(i + 1) * l];
        let dst = &mut compact[i * u_stride..(i + 1) * u_stride];
        let mut g = 0u8;
        let mut amb = 0u8;
        let mut f_nz = u_len as u32;
        let mut l_nz = 0u32;
        let mut ca = 0u32;
        let mut cc = 0u32;
        let mut cg = 0u32;
        let mut ct = 0u32;
        let mut pmask = 0u16;
        for u in 0..u_len {
            let code = encode_base(src[unmasked_idx[u] as usize]);
            dst[u] = code;
            if code == 0 {
                g = 1;
            } else {
                pmask |= 1u16 << code;
                if f_nz == u_len as u32 {
                    f_nz = u as u32;
                }
                l_nz = (u + 1) as u32;
                match code {
                    1 => ca += 1,
                    2 => cc += 1,
                    3 => cg += 1,
                    4 => ct += 1,
                    _ => amb = 1,
                }
            }
        }
        // Zero-pad tail bytes [u_len..u_stride) so aligned u64 reads never see stale data.
        for u in u_len..u_stride {
            dst[u] = 0;
        }
        has_gap[i] = g;
        has_ambig[i] = amb;
        first_nz[i] = f_nz;
        last_nz[i] = l_nz;
        base_counts[4 * i] = ca;
        base_counts[4 * i + 1] = cc;
        base_counts[4 * i + 2] = cg;
        base_counts[4 * i + 3] = ct;
        present_mask[i] = pmask;
    }

    let tables = build_pair_tables(ambiguity_mode);

    let mut total_pairs: u64 = 0;
    let mut comparable_pairs: u64 = 0;
    let mut skipped_low_overlap: u64 = 0;
    let mut saturated_pairs: u64 = 0;
    let mut link_count: usize = 0;

    let mut out_base = unsafe { (*core::ptr::addr_of!(DIST_OUT)).base() };
    let mut out_cap = unsafe { DIST_CAP };
    if out_base == 0 {
        let Some(b) = ensure_out_cap(4096) else {
            return u32::MAX;
        };
        out_base = b;
        out_cap = unsafe { DIST_CAP };
    }

    // Persistent 256-cell histogram for the general IUPAC path; each visited (a, b) cell is zeroed on read
    // so there is zero memset overhead between pairs.
    let mut hist256 = [0u32; 256];
    let compact_base = compact.as_ptr();

    for i in 0..n {
        let si_ptr = unsafe { compact_base.add(i * u_stride) };
        let gi = has_gap[i];
        let ai = has_ambig[i];
        let fi = first_nz[i];
        let li = last_nz[i];
        let bc_i = &base_counts[4 * i..4 * i + 4];
        let pmask_i = present_mask[i];

        for j in (i + 1)..n {
            total_pairs += 1;
            let sj_ptr = unsafe { compact_base.add(j * u_stride) };

            let (n_comp, s_p1, s_p2, s_q, n_a, n_c, n_g, n_t): (u32, f64, f64, f64, f64, f64, f64, f64);

            if (gi | has_gap[j] | ai | has_ambig[j]) == 0 {
                // Fast path 1: ungapped canonical sequences — direct 8-byte aligned u64 XOR without bounds checks.
                if (u_len as u32) < min_overlap {
                    skipped_low_overlap += 1;
                    continue;
                }
                let mut p1_u = 0u32;
                let mut p2_u = 0u32;
                let mut q_u = 0u32;
                let wi_ptr = si_ptr as *const u64;
                let wj_ptr = sj_ptr as *const u64;
                for w in 0..u_words {
                    let wa = unsafe { (*wi_ptr.add(w)).to_le() };
                    let wb = unsafe { (*wj_ptr.add(w)).to_le() };
                    let mut diff = wa ^ wb;
                    while diff != 0 {
                        let shift = diff.trailing_zeros() & !7;
                        let a = ((wa >> shift) & 0xff) as u32;
                        let b = ((wb >> shift) & 0xff) as u32;
                        let s = a + b;
                        if s == 4 {
                            p1_u += 1;
                        } else if s == 6 {
                            p2_u += 1;
                        } else {
                            q_u += 1;
                        }
                        diff &= !(0xffu64 << shift);
                    }
                }
                let bc_j = &base_counts[4 * j..4 * j + 4];
                n_comp = u_len as u32;
                s_p1 = p1_u as f64;
                s_p2 = p2_u as f64;
                s_q = q_u as f64;
                n_a = (bc_i[0] + bc_j[0]) as f64;
                n_c = (bc_i[1] + bc_j[1]) as f64;
                n_g = (bc_i[2] + bc_j[2]) as f64;
                n_t = (bc_i[3] + bc_j[3]) as f64;
            } else {
                // Clamp to overlapping non-gap span [u_start..u_end).
                let u_start = fi.max(first_nz[j]) as usize;
                let u_end = li.min(last_nz[j]) as usize;
                if u_end <= u_start || ((u_end - u_start) as u32) < min_overlap {
                    skipped_low_overlap += 1;
                    continue;
                }

                if (ai | has_ambig[j]) == 0 {
                    // Fast path 2: gapped canonical sequences — unchecked 25-cell branchless histogram.
                    let mut hist = [0u32; 25];
                    let mut u = u_start;
                    let end4 = u_start + ((u_end - u_start) & !3);
                    unsafe {
                        while u < end4 {
                            let h0 = (*si_ptr.add(u) as usize) * 5 + (*sj_ptr.add(u) as usize);
                            *hist.get_unchecked_mut(h0) += 1;
                            let h1 = (*si_ptr.add(u + 1) as usize) * 5 + (*sj_ptr.add(u + 1) as usize);
                            *hist.get_unchecked_mut(h1) += 1;
                            let h2 = (*si_ptr.add(u + 2) as usize) * 5 + (*sj_ptr.add(u + 2) as usize);
                            *hist.get_unchecked_mut(h2) += 1;
                            let h3 = (*si_ptr.add(u + 3) as usize) * 5 + (*sj_ptr.add(u + 3) as usize);
                            *hist.get_unchecked_mut(h3) += 1;
                            u += 4;
                        }
                        while u < u_end {
                            let h = (*si_ptr.add(u) as usize) * 5 + (*sj_ptr.add(u) as usize);
                            *hist.get_unchecked_mut(h) += 1;
                            u += 1;
                        }
                    }
                    let c11 = hist[6];
                    let c12 = hist[7];
                    let c13 = hist[8];
                    let c14 = hist[9];
                    let c21 = hist[11];
                    let c22 = hist[12];
                    let c23 = hist[13];
                    let c24 = hist[14];
                    let c31 = hist[16];
                    let c32 = hist[17];
                    let c33 = hist[18];
                    let c34 = hist[19];
                    let c41 = hist[21];
                    let c42 = hist[22];
                    let c43 = hist[23];
                    let c44 = hist[24];
                    let row1 = c11 + c12 + c13 + c14;
                    let row2 = c21 + c22 + c23 + c24;
                    let row3 = c31 + c32 + c33 + c34;
                    let row4 = c41 + c42 + c43 + c44;
                    let col1 = c11 + c21 + c31 + c41;
                    let col2 = c12 + c22 + c32 + c42;
                    let col3 = c13 + c23 + c33 + c43;
                    let col4 = c14 + c24 + c34 + c44;
                    n_comp = row1 + row2 + row3 + row4;
                    s_p1 = (c13 + c31) as f64;
                    s_p2 = (c24 + c42) as f64;
                    s_q = (c12 + c21 + c14 + c41 + c23 + c32 + c34 + c43) as f64;
                    n_a = (row1 + col1) as f64;
                    n_c = (row2 + col2) as f64;
                    n_g = (row3 + col3) as f64;
                    n_t = (row4 + col4) as f64;
                } else {
                    // General path: IUPAC ambiguities present — unrolled unchecked histogram + sparse present-mask fold.
                    let mut u = u_start;
                    let end4 = u_start + ((u_end - u_start) & !3);
                    unsafe {
                        while u < end4 {
                            let idx0 = ((*si_ptr.add(u) as usize) << 4) | (*sj_ptr.add(u) as usize);
                            *hist256.get_unchecked_mut(idx0) += 1;
                            let idx1 = ((*si_ptr.add(u + 1) as usize) << 4) | (*sj_ptr.add(u + 1) as usize);
                            *hist256.get_unchecked_mut(idx1) += 1;
                            let idx2 = ((*si_ptr.add(u + 2) as usize) << 4) | (*sj_ptr.add(u + 2) as usize);
                            *hist256.get_unchecked_mut(idx2) += 1;
                            let idx3 = ((*si_ptr.add(u + 3) as usize) << 4) | (*sj_ptr.add(u + 3) as usize);
                            *hist256.get_unchecked_mut(idx3) += 1;
                            u += 4;
                        }
                        while u < u_end {
                            let idx = ((*si_ptr.add(u) as usize) << 4) | (*sj_ptr.add(u) as usize);
                            *hist256.get_unchecked_mut(idx) += 1;
                            u += 1;
                        }
                    }
                    let mut nc = 0u32;
                    let mut p1_s = 0u64;
                    let mut p2_s = 0u64;
                    let mut q_s = 0u64;
                    let mut na_s = 0u64;
                    let mut nc_s = 0u64;
                    let mut ng_s = 0u64;
                    let mut nt_s = 0u64;
                    let pmask_j = present_mask[j];
                    let mut ma = pmask_i;
                    while ma != 0 {
                        let a = ma.trailing_zeros() as usize;
                        ma &= ma - 1;
                        let base_idx = a << 4;
                        let mut mb = pmask_j;
                        while mb != 0 {
                            let b = mb.trailing_zeros() as usize;
                            mb &= mb - 1;
                            let idx = base_idx | b;
                            let cnt = unsafe { *hist256.get_unchecked(idx) };
                            if cnt == 0 {
                                continue;
                            }
                            unsafe { *hist256.get_unchecked_mut(idx) = 0 };
                            if unsafe { *tables.comp.get_unchecked(idx) } == 0 {
                                continue;
                            }
                            let c64 = cnt as u64;
                            nc += cnt;
                            p1_s += c64 * (unsafe { *tables.p1.get_unchecked(idx) } as u64);
                            p2_s += c64 * (unsafe { *tables.p2.get_unchecked(idx) } as u64);
                            q_s += c64 * (unsafe { *tables.q.get_unchecked(idx) } as u64);
                            na_s += c64 * (unsafe { *tables.ca.get_unchecked(idx) } as u64);
                            nc_s += c64 * (unsafe { *tables.cc.get_unchecked(idx) } as u64);
                            ng_s += c64 * (unsafe { *tables.cg.get_unchecked(idx) } as u64);
                            nt_s += c64 * (unsafe { *tables.ct.get_unchecked(idx) } as u64);
                        }
                    }
                    n_comp = nc;
                    s_p1 = (p1_s as f64) / SCALE;
                    s_p2 = (p2_s as f64) / SCALE;
                    s_q = (q_s as f64) / SCALE;
                    n_a = (na_s as f64) / SCALE;
                    n_c = (nc_s as f64) / SCALE;
                    n_g = (ng_s as f64) / SCALE;
                    n_t = (nt_s as f64) / SCALE;
                }
            }

            if n_comp < min_overlap {
                skipped_low_overlap += 1;
                continue;
            }
            comparable_pairs += 1;

            let diffs = s_p1 + s_p2 + s_q;
            let dist = match metric {
                METRIC_SNP => Some(diffs),
                METRIC_P_DISTANCE => {
                    if n_comp > 0 {
                        Some(diffs / (n_comp as f64))
                    } else {
                        None
                    }
                }
                _ => tn93_from_stats(n_comp, s_p1, s_p2, s_q, n_a, n_c, n_g, n_t),
            };

            let Some(d) = dist else {
                saturated_pairs += 1;
                continue;
            };

            if d <= max_distance {
                if link_count == out_cap {
                    let Some(new_base) = ensure_out_cap(out_cap + 1) else {
                        return u32::MAX;
                    };
                    out_base = new_base;
                    out_cap = unsafe { DIST_CAP };
                }
                let out = unsafe { core::slice::from_raw_parts_mut(out_base as *mut f64, out_cap * 5) };
                let k = link_count * 5;
                out[k] = i as f64;
                out[k + 1] = j as f64;
                out[k + 2] = d;
                out[k + 3] = n_comp as f64;
                out[k + 4] = diffs;
                link_count += 1;
            }
        }
    }

    stats[0] = total_pairs as f64;
    stats[1] = comparable_pairs as f64;
    stats[2] = skipped_low_overlap as f64;
    stats[3] = saturated_pairs as f64;
    stats[4] = masked_sites as f64;
    stats[5] = link_count as f64;
    link_count as u32
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run_seqs(
        seqs: &[&[u8]],
        mask: Option<&[u8]>,
        metric: u32,
        mode: u32,
        max_dist: f64,
        min_overlap: u32,
    ) -> ([f64; 6], Vec<(usize, usize, f64, u32, f64)>) {
        let n = seqs.len();
        let l = seqs[0].len();
        assert_eq!(gen_dist_prepare(n as u32, l as u32), 1);
        unsafe {
            let dst = core::slice::from_raw_parts_mut(gen_dist_ptr(0) as *mut u8, n * l);
            for (i, s) in seqs.iter().enumerate() {
                dst[i * l..(i + 1) * l].copy_from_slice(s);
            }
            if let Some(m) = mask {
                let mdst = core::slice::from_raw_parts_mut(gen_dist_ptr(1) as *mut u8, l);
                mdst.copy_from_slice(m);
            }
        }
        let count = gen_dist_run(metric, mode, max_dist, min_overlap);
        assert_ne!(count, u32::MAX);
        let mut st = [0.0f64; 6];
        unsafe {
            st.copy_from_slice(core::slice::from_raw_parts(gen_dist_ptr(2) as *const f64, 6));
        }
        let out = unsafe { core::slice::from_raw_parts(gen_dist_ptr(3) as *const f64, (count as usize) * 5) };
        let mut links = Vec::with_capacity(count as usize);
        for k in 0..(count as usize) {
            links.push((
                out[5 * k] as usize,
                out[5 * k + 1] as usize,
                out[5 * k + 2],
                out[5 * k + 3] as u32,
                out[5 * k + 4],
            ));
        }
        (st, links)
    }

    #[test]
    fn equal_base_frequencies_tn93_matches_analytical_formula() {
        // 100 sites: 25 each of A, C, G, T in seq1; seq2 flips 2 A->G (P1=0.02), 1 C->T (P2=0.01), 1 A->C (Q=0.01).
        let mut s1 = Vec::new();
        for _ in 0..25 {
            s1.extend_from_slice(b"ACGT");
        }
        let mut s2 = s1.clone();
        s2[0] = b'G'; // A->G
        s2[4] = b'G'; // A->G
        s2[1] = b'T'; // C->T
        s2[8] = b'C'; // A->C (transversion)

        let (_, links) = run_seqs(&[&s1, &s2], None, METRIC_TN93, AMBIG_RESOLVE, f64::INFINITY, 10);
        assert_eq!(links.len(), 1);
        let (i, j, d, ov, diffs) = links[0];
        assert_eq!((i, j, ov), (0, 1, 100));
        assert_eq!(diffs, 4.0);

        // Compute expected analytical TN93 directly:
        let n_a = 47.0;
        let n_c = 50.0;
        let n_g = 52.0;
        let n_t = 51.0;
        let expected = tn93_from_stats(100, 2.0, 1.0, 1.0, n_a, n_c, n_g, n_t).unwrap();
        assert!((d - expected).abs() < 1e-12, "got {d}, expected {expected}");
        assert!(d > 0.04 && d < 0.045);
    }

    #[test]
    fn iupac_ambiguity_modes_resolve_average_skip() {
        // 40-bp balanced template with site 0 = A vs R (A/G)
        let mut s1 = Vec::new();
        for _ in 0..10 {
            s1.extend_from_slice(b"ACGT");
        }
        let mut s2 = s1.clone();
        s2[0] = b'R'; // A or G

        let (_, res) = run_seqs(&[&s1, &s2], None, METRIC_TN93, AMBIG_RESOLVE, f64::INFINITY, 10);
        assert_eq!(res[0].2, 0.0);
        assert_eq!(res[0].3, 40);
        assert_eq!(res[0].4, 0.0);

        let (_, avg) = run_seqs(&[&s1, &s2], None, METRIC_TN93, AMBIG_AVERAGE, f64::INFINITY, 10);
        assert_eq!(avg[0].3, 40);
        assert!((avg[0].4 - 0.5).abs() < 1e-12);
        assert!(avg[0].2 > 0.012 && avg[0].2 < 0.014);

        let (_, skp) = run_seqs(&[&s1, &s2], None, METRIC_TN93, AMBIG_SKIP, f64::INFINITY, 10);
        assert_eq!(skp[0].3, 39);
        assert_eq!(skp[0].2, 0.0);
    }

    #[test]
    fn site_masking_and_gapped_path_match_canonical_path() {
        let mut s1 = Vec::new();
        for _ in 0..10 {
            s1.extend_from_slice(b"ACGT");
        }
        let mut s2 = s1.clone();
        s2[0] = b'G'; // diff at site 0 (will be masked)
        s2[4] = b'G'; // diff at site 4 (unmasked)

        let mut mask = vec![0u8; 40];
        mask[0] = 1;
        let (st, links) = run_seqs(&[&s1, &s2], Some(&mask), METRIC_SNP, AMBIG_RESOLVE, f64::INFINITY, 10);
        assert_eq!(st[4], 1.0); // 1 masked site
        assert_eq!(links[0].3, 39); // 39 comparable
        assert_eq!(links[0].2, 1.0); // only site 4 difference remains

        // Add leading gap to force gapped canonical fast-path 2; distance on remaining 38 sites must agree.
        let mut g1 = b"--".to_vec();
        g1.extend_from_slice(&s1[2..]);
        let mut g2 = b"--".to_vec();
        g2.extend_from_slice(&s2[2..]);
        let (_, g_tn93) = run_seqs(&[&g1, &g2], None, METRIC_TN93, AMBIG_RESOLVE, f64::INFINITY, 10);
        let (_, u_tn93) = run_seqs(&[&s1[2..], &s2[2..]], None, METRIC_TN93, AMBIG_RESOLVE, f64::INFINITY, 10);
        assert!((g_tn93[0].2 - u_tn93[0].2).abs() < 1e-12);
        assert_eq!(g_tn93[0].3, u_tn93[0].3);
    }

    #[test]
    fn saturated_pair_is_counted_and_excluded() {
        // Completely opposite purine/pyrimidine bases -> Q = 1.0 -> w3 <= 0 -> saturated
        let s1 = b"ACGTACGTACGTACGT";
        let s2 = b"CATGCATGCATGCATG";
        let (st, links) = run_seqs(&[s1, s2], None, METRIC_TN93, AMBIG_RESOLVE, f64::INFINITY, 10);
        assert_eq!(st[1], 1.0); // comparable
        assert_eq!(st[3], 1.0); // saturated
        assert!(links.is_empty());
    }
}
