//! BANDED GOTOH SEMI-GLOBAL PAIRWISE NUCLEOTIDE ALIGNER (Experiment 259, Genomic Epidemiology Phase B).
//!
//! Aligns raw unaligned amplicons or viral genomes (e.g., HIV-1 pol Sanger reads against HXB2, or full Ebola
//! genomes against Makona) with free leading and trailing gaps on the reference, IUPAC-aware scoring,
//! 9-mer seed diagonal estimation, and automatic reverse-complement strand detection.
//!
//! Memory layout uses three independent `Region` arenas so resizing the DP traceback buffer for an unseeded
//! fallback never invalidates the reference index or input query bytes:
//! - `REF_REGION`: normalized reference bytes, 4-bit IUPAC masks, and a CSR 9-mer seed index (4^9 = 262,144 buckets).
//! - `IO_REGION`: raw query bytes in; cleaned/oriented query scratch, header `i32[12]`, `ref_aligned` bytes,
//!   insertion metadata `u32[3 * ins]`, and insertion bytes out.
//! - `DP_REGION`: 9-mer diagonal vote bins + rolling 2-row Gotoh DP (`M`, `Ix`, `Iy`, L1-resident) + `TB` byte table
//!   + traceback op buffer.

use crate::region::Region;

const K: usize = 9;
const KMER_SPACE: usize = 1 << (2 * K); // 4^9 = 262,144
const KMER_MASK: usize = KMER_SPACE - 1;
const MAX_KMER_HITS: u32 = 8;
const NEG: i32 = -1_000_000_000;
const NEG_HALF: i32 = NEG / 2;

/// Align `offset` up to an 8-byte boundary.
#[inline]
const fn align8(n: usize) -> usize {
    (n + 7) & !7
}

#[inline]
const fn align8_u128(n: u128) -> u128 {
    (n + 7) & !7
}

/// 4-bit IUPAC mask: A=1, C=2, G=4, T/U=8. Unknown/gap = 0.
#[inline]
fn iupac_mask(b: u8) -> u8 {
    match b {
        b'A' => 1,
        b'C' => 2,
        b'G' => 4,
        b'T' | b'U' => 8,
        b'R' => 1 | 4,
        b'Y' => 2 | 8,
        b'M' => 1 | 2,
        b'K' => 4 | 8,
        b'S' => 2 | 4,
        b'W' => 1 | 8,
        b'B' => 2 | 4 | 8,
        b'D' => 1 | 4 | 8,
        b'H' => 1 | 2 | 8,
        b'V' => 1 | 2 | 4,
        b'N' => 1 | 2 | 4 | 8,
        _ => 0,
    }
}

/// 2-bit canonical nucleotide code for 9-mer seeding; 255 for non-ACGT.
#[inline]
fn canon2(b: u8) -> u8 {
    match b {
        b'A' => 0,
        b'C' => 1,
        b'G' => 2,
        b'T' => 3,
        _ => 255,
    }
}

/// IUPAC nucleotide complement (expects uppercase with U already normalized to T).
#[inline]
fn complement_byte(b: u8) -> u8 {
    match b {
        b'A' => b'T',
        b'T' | b'U' => b'A',
        b'C' => b'G',
        b'G' => b'C',
        b'R' => b'Y',
        b'Y' => b'R',
        b'M' => b'K',
        b'K' => b'M',
        b'S' => b'S',
        b'W' => b'W',
        b'B' => b'V',
        b'V' => b'B',
        b'D' => b'H',
        b'H' => b'D',
        b'-' => b'-',
        _ => b'N',
    }
}

/// Matches JS `Math.round(d / 4) * 4`, where `.5` rounds toward `+infinity`.
#[inline]
fn quantize_diag_4(d: i32) -> i32 {
    (d + 2).div_euclid(4) * 4
}

// ── REFERENCE REGION ─────────────────────────────────────────────────────────────────────────────────────────────────
// Layout inside REF_REGION (all offsets 8-byte aligned):
//   0: ref_bytes  [u8; ref_len]
//   1: ref_masks  [u8; ref_len]
//   2: kmer_head  [u32; KMER_SPACE + 1]
//   3: kmer_pos   [u32; ref_len]
//   4: kmer_fill  [u32; KMER_SPACE]  (scratch cursor used during indexing)

static mut REF_REGION: Region = Region::new();
static mut REF_LEN: usize = 0;
static mut REF_INDEXED: bool = false;

fn ref_offsets(ref_len: usize) -> (usize, usize, usize, usize, usize) {
    let o_bytes = 0;
    let o_masks = align8(o_bytes + ref_len);
    let o_head = align8(o_masks + ref_len);
    let o_pos = align8(o_head + (KMER_SPACE + 1) * 4);
    let o_fill = align8(o_pos + ref_len * 4);
    (o_bytes, o_masks, o_head, o_pos, o_fill)
}

/// Reserve memory for a reference sequence of `ref_len` ASCII bases. Returns 1 on success, 0 on OOM/empty.
#[unsafe(no_mangle)]
pub extern "C" fn seq_align_prepare_ref(ref_len: u32) -> u32 {
    if ref_len == 0 {
        return 0;
    }
    let n = ref_len as u128;
    let total = align8_u128(n)
        + align8_u128(n)
        + align8_u128((KMER_SPACE as u128 + 1) * 4)
        + align8_u128(n * 4)
        + align8_u128((KMER_SPACE as u128) * 4);
    let region = unsafe { &mut *core::ptr::addr_of_mut!(REF_REGION) };
    if region.at_least(total).is_none() {
        return 0;
    }
    unsafe {
        REF_LEN = ref_len as usize;
        REF_INDEXED = false;
    }
    1
}

/// Pointer where the caller writes the raw reference ASCII bytes (`ref_len` bytes).
#[unsafe(no_mangle)]
pub extern "C" fn seq_align_ref_ptr() -> usize {
    unsafe { (*core::ptr::addr_of!(REF_REGION)).base() }
}

/// Normalize the reference (uppercase, U->T), compute IUPAC masks, and build the 9-mer CSR seed index.
/// Returns the number of indexed canonical 9-mers (0 if no reference is prepared).
#[unsafe(no_mangle)]
pub extern "C" fn seq_align_index_ref() -> u32 {
    let ref_len = unsafe { REF_LEN };
    let base = unsafe { (*core::ptr::addr_of!(REF_REGION)).base() };
    if ref_len == 0 || base == 0 {
        return 0;
    }
    let (o_bytes, o_masks, o_head, o_pos, o_fill) = ref_offsets(ref_len);
    let ref_bytes = unsafe { core::slice::from_raw_parts_mut((base + o_bytes) as *mut u8, ref_len) };
    let ref_masks = unsafe { core::slice::from_raw_parts_mut((base + o_masks) as *mut u8, ref_len) };
    let head = unsafe { core::slice::from_raw_parts_mut((base + o_head) as *mut u32, KMER_SPACE + 1) };
    let pos = unsafe { core::slice::from_raw_parts_mut((base + o_pos) as *mut u32, ref_len) };
    let fill = unsafe { core::slice::from_raw_parts_mut((base + o_fill) as *mut u32, KMER_SPACE) };

    for i in 0..ref_len {
        let mut b = ref_bytes[i];
        if b.is_ascii_lowercase() {
            b -= 32;
        }
        if b == b'U' {
            b = b'T';
        }
        ref_bytes[i] = b;
        ref_masks[i] = iupac_mask(b);
    }

    head.fill(0);
    if ref_len >= K {
        // Pass 1: count each canonical 9-mer using a rolling 18-bit code.
        let mut code: usize = 0;
        let mut valid: usize = 0;
        for i in 0..ref_len {
            let c = canon2(ref_bytes[i]);
            if c < 4 {
                code = ((code << 2) | (c as usize)) & KMER_MASK;
                valid += 1;
                if valid >= K {
                    head[code + 1] += 1;
                }
            } else {
                valid = 0;
                code = 0;
            }
        }
    }

    // Prefix sum into CSR `head` and initialize `fill` cursors.
    let mut acc: u32 = 0;
    for b in 0..KMER_SPACE {
        let count = head[b + 1];
        head[b] = acc;
        fill[b] = acc;
        acc += count;
    }
    head[KMER_SPACE] = acc;

    if ref_len >= K {
        // Pass 2: scatter 0-based start positions into `pos`.
        let mut code: usize = 0;
        let mut valid: usize = 0;
        for i in 0..ref_len {
            let c = canon2(ref_bytes[i]);
            if c < 4 {
                code = ((code << 2) | (c as usize)) & KMER_MASK;
                valid += 1;
                if valid >= K {
                    let slot = fill[code] as usize;
                    pos[slot] = (i + 1 - K) as u32;
                    fill[code] = (slot + 1) as u32;
                }
            } else {
                valid = 0;
                code = 0;
            }
        }
    }

    unsafe {
        REF_INDEXED = true;
    }
    acc
}

// ── IO & DP REGIONS ──────────────────────────────────────────────────────────────────────────────────────────────────
// IO_REGION layout (8-byte aligned):
//   0: raw_query    [u8; max_q]             (caller writes query ASCII here)
//   1: header       [i32; 12]               (output metadata)
//   2: ref_aligned  [u8; ref_len]           (output aligned query base per ref position in [ref_start1..ref_end1])
//   3: ins_meta     [u32; 3 * max_q]        (output insertion triples: after_ref_pos1, byte_offset, byte_len)
//   4: ins_bytes    [u8; max_q]             (output concatenated insertion bases)
//   5: q_clean      [u8; max_q]             (internal cleaned forward query)
//   6: q_rc         [u8; max_q]             (internal reverse-complement query)
//   7: q_masks      [u8; max_q]             (internal query IUPAC masks)
//
// Header fields (`i32[12]` at `seq_align_ptr(1)`):
//   [0] strand (0 = '+', 1 = '-')
//   [1] ref_start1 (1-based inclusive)
//   [2] ref_end1 (1-based inclusive)
//   [3] query_len_clean
//   [4] score
//   [5] matches
//   [6] compared
//   [7] gap_opens
//   [8] gap_bases
//   [9] span (= ref_end1 - ref_start1 + 1, length of ref_aligned)
//   [10] ins_count (number of triples in ins_meta)
//   [11] ins_total_bytes (total bytes in ins_bytes)

static mut IO_REGION: Region = Region::new();
static mut IO_MAX_Q: usize = 0;
static mut IO_REF_LEN: usize = 0;

static mut DP_REGION: Region = Region::new();

fn io_offsets(max_q: usize, ref_len: usize) -> [usize; 8] {
    let o0 = 0;
    let o1 = align8(o0 + max_q);
    let o2 = align8(o1 + 12 * 4);
    let o3 = align8(o2 + ref_len);
    let o4 = align8(o3 + 3 * max_q * 4);
    let o5 = align8(o4 + max_q);
    let o6 = align8(o5 + max_q);
    let o7 = align8(o6 + max_q);
    [o0, o1, o2, o3, o4, o5, o6, o7]
}

/// Reserve I/O and DP buffers for queries up to `max_query_len` with band half-width `band`.
/// Call after `seq_align_prepare_ref`. Returns 1 on success, 0 on OOM/invalid.
#[unsafe(no_mangle)]
pub extern "C" fn seq_align_prepare_query(max_query_len: u32, band: u32) -> u32 {
    let ref_len = unsafe { REF_LEN };
    if ref_len == 0 || max_query_len == 0 {
        return 0;
    }
    let mq = max_query_len as u128;
    let rl = ref_len as u128;
    let io_total = align8_u128(mq)
        + align8_u128(12 * 4)
        + align8_u128(rl)
        + align8_u128(3 * mq * 4)
        + align8_u128(mq)
        + align8_u128(mq)
        + align8_u128(mq)
        + align8_u128(mq);
    let io_region = unsafe { &mut *core::ptr::addr_of_mut!(IO_REGION) };
    if io_region.at_least(io_total).is_none() {
        return 0;
    }
    unsafe {
        IO_MAX_Q = max_query_len as usize;
        IO_REF_LEN = ref_len;
    }
    // Pre-warm DP_REGION for the requested band so steady-state calls never grow memory.
    if ensure_dp_region(max_query_len as usize, ref_len, band as usize).is_none() {
        return 0;
    }
    1
}

/// Pointer to I/O buffers:
/// 0 = raw query input `[u8; max_query_len]`,
/// 1 = result header `[i32; 12]`,
/// 2 = `ref_aligned` `[u8; span]`,
/// 3 = insertion triples `[u32; 3 * ins_count]` (`after_ref_pos1, offset, len`),
/// 4 = insertion bytes `[u8; ins_total_bytes]`.
#[unsafe(no_mangle)]
pub extern "C" fn seq_align_ptr(which: u32) -> usize {
    let base = unsafe { (*core::ptr::addr_of!(IO_REGION)).base() };
    let offs = io_offsets(unsafe { IO_MAX_Q }, unsafe { IO_REF_LEN });
    match which {
        0 => base + offs[0],
        1 => base + offs[1],
        2 => base + offs[2],
        3 => base + offs[3],
        4 => base + offs[4],
        _ => 0,
    }
}

struct DpLayout {
    o_bins: usize,
    o_touched: usize,
    o_m: usize,
    o_ix: usize,
    o_iy: usize,
    o_tb: usize,
    o_ops_op: usize,
    o_ops_rpos: usize,
    o_ops_qch: usize,
    num_bins: usize,
    max_touched: usize,
    width: usize,
    max_ops: usize,
}

fn ensure_dp_region(m: usize, ref_len: usize, half_band: usize) -> Option<(usize, DpLayout)> {
    let num_bins = (ref_len + m) / 4 + 8;
    let max_touched = (m + 1) * (MAX_KMER_HITS as usize);
    let width = 2 * half_band + 1;
    let rows = m + 1;
    let max_ops = m + ref_len + 4;

    let o_bins = 0u128;
    let o_touched = align8_u128(o_bins + (num_bins as u128) * 4);
    let o_m = align8_u128(o_touched + (max_touched as u128) * 4);
    let o_ix = align8_u128(o_m + 2 * (width as u128) * 4);
    let o_iy = align8_u128(o_ix + 2 * (width as u128) * 4);
    let o_tb = align8_u128(o_iy + 2 * (width as u128) * 4);
    let o_ops_op = align8_u128(o_tb + (rows as u128) * (width as u128));
    let o_ops_rpos = align8_u128(o_ops_op + (max_ops as u128));
    let o_ops_qch = align8_u128(o_ops_rpos + (max_ops as u128) * 4);
    let total = align8_u128(o_ops_qch + (max_ops as u128));

    let dp_region = unsafe { &mut *core::ptr::addr_of_mut!(DP_REGION) };
    let base = dp_region.at_least(total)?;
    Some((
        base,
        DpLayout {
            o_bins: o_bins as usize,
            o_touched: o_touched as usize,
            o_m: o_m as usize,
            o_ix: o_ix as usize,
            o_iy: o_iy as usize,
            o_tb: o_tb as usize,
            o_ops_op: o_ops_op as usize,
            o_ops_rpos: o_ops_rpos as usize,
            o_ops_qch: o_ops_qch as usize,
            num_bins,
            max_touched,
            width,
            max_ops,
        },
    ))
}

/// 9-mer seed diagonal estimator matching TypeScript `estimateDiagonal` including bin quantization & tie order.
fn estimate_diagonal(
    query: &[u8],
    head: &[u32],
    pos: &[u32],
    bins: &mut [u32],
    touched: &mut [u32],
) -> (i32, u32) {
    let m = query.len();
    if m < K {
        return (0, 0);
    }
    let step = if m > 400 { 2 } else { 1 };
    let bin_origin = quantize_diag_4(-(m as i32));
    let mut n_touched: usize = 0;

    let mut q = 0usize;
    while q + K <= m {
        let mut code: usize = 0;
        let mut ok = true;
        for j in 0..K {
            let c = canon2(query[q + j]);
            if c >= 4 {
                ok = false;
                break;
            }
            code = (code << 2) | (c as usize);
        }
        if ok {
            let start = head[code] as usize;
            let end = head[code + 1] as usize;
            let count = (end - start) as u32;
            if count > 0 && count <= MAX_KMER_HITS {
                for h in start..end {
                    let r_pos = pos[h] as i32;
                    let bin = quantize_diag_4(r_pos - q as i32);
                    let idx = ((bin - bin_origin) >> 2) as usize;
                    if idx < bins.len() {
                        if bins[idx] == 0 && n_touched < touched.len() {
                            touched[n_touched] = idx as u32;
                            n_touched += 1;
                        }
                        bins[idx] += 1;
                    }
                }
            }
        }
        q += step;
    }

    let mut best_diag: i32 = 0;
    let mut best_hits: u32 = 0;
    for t in 0..n_touched {
        let idx = touched[t] as usize;
        let c = bins[idx];
        if c > best_hits {
            best_hits = c;
            best_diag = bin_origin + ((idx as i32) << 2);
        }
        bins[idx] = 0;
    }
    (best_diag, best_hits)
}

/// Align the query written at `seq_align_ptr(0)` (length `raw_query_len`) against the indexed reference.
/// Returns 1 on success (results written to `seq_align_ptr(1..=4)`), or 0 on invalid state / OOM / empty query.
#[unsafe(no_mangle)]
pub extern "C" fn seq_align_run(
    raw_query_len: u32,
    band: u32,
    match_score: i32,
    ambig_match_score: i32,
    mismatch_score: i32,
    gap_open: i32,
    gap_extend: i32,
) -> u32 {
    let ref_len = unsafe { REF_LEN };
    let indexed = unsafe { REF_INDEXED };
    let max_q = unsafe { IO_MAX_Q };
    if !indexed || ref_len == 0 || raw_query_len == 0 || (raw_query_len as usize) > max_q {
        return 0;
    }

    let ref_base = unsafe { (*core::ptr::addr_of!(REF_REGION)).base() };
    let ( _, ro_masks, ro_head, ro_pos, _) = ref_offsets(ref_len);
    let ref_masks = unsafe { core::slice::from_raw_parts((ref_base + ro_masks) as *const u8, ref_len) };
    let head = unsafe { core::slice::from_raw_parts((ref_base + ro_head) as *const u32, KMER_SPACE + 1) };
    let pos = unsafe { core::slice::from_raw_parts((ref_base + ro_pos) as *const u32, ref_len) };

    let io_base = unsafe { (*core::ptr::addr_of!(IO_REGION)).base() };
    let offs = io_offsets(max_q, unsafe { IO_REF_LEN });
    let raw_query = unsafe { core::slice::from_raw_parts((io_base + offs[0]) as *const u8, raw_query_len as usize) };
    let q_clean = unsafe { core::slice::from_raw_parts_mut((io_base + offs[5]) as *mut u8, max_q) };
    let q_rc = unsafe { core::slice::from_raw_parts_mut((io_base + offs[6]) as *mut u8, max_q) };

    // Clean query: uppercase, U->T, strip '-'.
    let mut m: usize = 0;
    for &raw_b in raw_query {
        if raw_b == b'-' {
            continue;
        }
        let mut b = raw_b;
        if b.is_ascii_lowercase() {
            b -= 32;
        }
        if b == b'U' {
            b = b'T';
        }
        q_clean[m] = b;
        m += 1;
    }
    if m == 0 {
        return 0;
    }
    for i in 0..m {
        q_rc[m - 1 - i] = complement_byte(q_clean[i]);
    }

    // Ensure DP region is large enough for diagonal voting first.
    let initial_band = band as usize;
    let Some((dp_base, layout0)) = ensure_dp_region(m, ref_len, initial_band) else {
        return 0;
    };
    let bins = unsafe { core::slice::from_raw_parts_mut((dp_base + layout0.o_bins) as *mut u32, layout0.num_bins) };
    let touched = unsafe { core::slice::from_raw_parts_mut((dp_base + layout0.o_touched) as *mut u32, layout0.max_touched) };
    bins.fill(0);

    let (fwd_diag, fwd_hits) = estimate_diagonal(&q_clean[..m], head, pos, bins, touched);
    let (rev_diag, rev_hits) = estimate_diagonal(&q_rc[..m], head, pos, bins, touched);

    let is_rev = (rev_hits as f64) > (fwd_hits as f64) * 1.2;
    let query: &[u8] = if is_rev { &q_rc[..m] } else { &q_clean[..m] };
    let (est_diag, est_hits) = if is_rev { (rev_diag, rev_hits) } else { (fwd_diag, fwd_hits) };

    let pad = (band as i32) + 48;
    let (win_start, win_end) = if est_hits > 0 {
        let ws = (est_diag - pad).max(0) as usize;
        let we = (est_diag + (m as i32) + pad).min(ref_len as i32).max(0) as usize;
        (ws, we.max(ws))
    } else {
        (0usize, ref_len)
    };
    let n = win_end - win_start;
    let center_offset: i32 = if est_hits > 0 {
        est_diag - (win_start as i32)
    } else {
        0
    };
    let half_band: usize = if est_hits > 0 {
        band as usize
    } else {
        m.max(n)
    };

    // Grow DP_REGION if fallback needed a wider band than prepared.
    let Some((dp_base, layout)) = ensure_dp_region(m, ref_len, half_band) else {
        return 0;
    };
    let width = layout.width;
    let hb = half_band as i32;

    let m_buf = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_m) as *mut i32, 2 * width) };
    let ix_buf = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_ix) as *mut i32, 2 * width) };
    let iy_buf = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_iy) as *mut i32, 2 * width) };
    let tb = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_tb) as *mut u8, (m + 1) * width) };

    // Initialize row 0: free leading gaps on the reference window.
    m_buf[..width].fill(NEG);
    ix_buf[..width].fill(NEG);
    iy_buf[..width].fill(NEG);
    for d in -hb..=hb {
        let j = center_offset + d;
        if j >= 0 && j <= n as i32 {
            m_buf[(d + hb) as usize] = 0;
        }
    }

    let q_masks = unsafe { core::slice::from_raw_parts_mut((io_base + offs[7]) as *mut u8, m) };
    for i in 0..m {
        q_masks[i] = iupac_mask(query[i]);
    }
    let r_masks = &ref_masks[win_start..win_end];

    // Banded Gotoh DP with rolling 2-row M/Ix/Iy buffers and unchecked inner indexing (all indices provably in bounds).
    let m_ptr = m_buf.as_mut_ptr();
    let ix_ptr = ix_buf.as_mut_ptr();
    let iy_ptr = iy_buf.as_mut_ptr();
    let tb_ptr = tb.as_mut_ptr();
    let rm_ptr = r_masks.as_ptr();
    let gap_open_ext = gap_open + gap_extend;

    for i in 1..=m {
        let prev_row = ((i - 1) & 1) * width;
        let curr_row = (i & 1) * width;
        let tb_row = i * width;

        m_buf[curr_row..curr_row + width].fill(NEG);
        ix_buf[curr_row..curr_row + width].fill(NEG);
        iy_buf[curr_row..curr_row + width].fill(NEG);

        let qm = q_masks[i - 1];
        let q_canon = qm != 0 && (qm & (qm - 1)) == 0;
        let base_j = (i as i32) + center_offset;

        // Clamp d to valid j in [0..=n] so inner loop has no bounds branches.
        let d_min = (-hb).max(-base_j);
        let d_max = hb.min((n as i32) - base_j);

        unsafe {
            let mp_prev = m_ptr.add(prev_row);
            let mp_curr = m_ptr.add(curr_row);
            let ixp_prev = ix_ptr.add(prev_row);
            let ixp_curr = ix_ptr.add(curr_row);
            let iyp_prev = iy_ptr.add(prev_row);
            let iyp_curr = iy_ptr.add(curr_row);
            let tbp_curr = tb_ptr.add(tb_row);

            for d in d_min..=d_max {
                let j = base_j + d;
                let col = (d + hb) as usize;
                let mut cell_tb: u8 = 0;

                // 1. Ix(i, j): insertion in query -> from (i-1, j), delta' = d + 1.
                if d + 1 <= hb {
                    let from_m = *mp_prev.add(col + 1) + gap_open_ext;
                    let from_ix = *ixp_prev.add(col + 1) + gap_extend;
                    if from_m >= from_ix {
                        *ixp_curr.add(col) = from_m;
                    } else {
                        *ixp_curr.add(col) = from_ix;
                        cell_tb |= 1 << 2;
                    }
                }

                // 2. Iy(i, j): deletion in query -> from (i, j-1), delta' = d - 1.
                if j > 0 && d - 1 >= -hb {
                    let from_m = *mp_curr.add(col - 1) + gap_open_ext;
                    let from_iy = *iyp_curr.add(col - 1) + gap_extend;
                    if from_m >= from_iy {
                        *iyp_curr.add(col) = from_m;
                    } else {
                        *iyp_curr.add(col) = from_iy;
                        cell_tb |= 2 << 4;
                    }
                }

                // 3. M(i, j): align query[i-1] with R[j-1] -> from (i-1, j-1), delta' = d.
                if j > 0 {
                    let rm = *rm_ptr.add((j - 1) as usize);
                    let sub = if (qm & rm) != 0 {
                        if q_canon && qm == rm {
                            match_score
                        } else {
                            ambig_match_score
                        }
                    } else {
                        mismatch_score
                    };
                    let mut best = *mp_prev.add(col);
                    let ix_prev = *ixp_prev.add(col);
                    let iy_prev = *iyp_prev.add(col);
                    let mut src: u8 = 0;
                    if ix_prev > best {
                        best = ix_prev;
                        src = 1;
                    }
                    if iy_prev > best {
                        best = iy_prev;
                        src = 2;
                    }
                    if best > NEG_HALF {
                        *mp_curr.add(col) = best + sub;
                        cell_tb |= src;
                    }
                }

                *tbp_curr.add(col) = cell_tb;
            }
        }
    }

    // Free trailing gaps on reference: pick best score across row m.
    let last_row = (m & 1) * width;
    let mut best_score = NEG;
    let mut best_d: i32 = 0;
    let mut best_state: u8 = 0;
    for d in -hb..=hb {
        let j = (m as i32) + center_offset + d;
        if j < 0 || j > n as i32 {
            continue;
        }
        let idx = last_row + (d + hb) as usize;
        if m_buf[idx] > best_score {
            best_score = m_buf[idx];
            best_d = d;
            best_state = 0;
        }
        if ix_buf[idx] > best_score {
            best_score = ix_buf[idx];
            best_d = d;
            best_state = 1;
        }
        if iy_buf[idx] > best_score {
            best_score = iy_buf[idx];
            best_d = d;
            best_state = 2;
        }
    }

    // Traceback from (m, best_d) back to row 0.
    // Op codes: 0 = M, 1 = I, 2 = D.
    let ops_op = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_ops_op) as *mut u8, layout.max_ops) };
    let ops_rpos = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_ops_rpos) as *mut i32, layout.max_ops) };
    let ops_qch = unsafe { core::slice::from_raw_parts_mut((dp_base + layout.o_ops_qch) as *mut u8, layout.max_ops) };

    let mut op_count: usize = 0;
    let mut i = m;
    let mut d = best_d;
    let mut state = best_state;
    while i > 0 {
        if op_count >= layout.max_ops {
            return 0;
        }
        let idx = i * width + (d + hb) as usize;
        let cell_tb = tb[idx];
        let j = (i as i32) + center_offset + d;
        let r_pos0 = (win_start as i32) + j - 1;
        if state == 0 {
            ops_op[op_count] = 0;
            ops_rpos[op_count] = r_pos0;
            ops_qch[op_count] = query[i - 1];
            state = cell_tb & 3;
            i -= 1;
        } else if state == 1 {
            ops_op[op_count] = 1;
            ops_rpos[op_count] = r_pos0;
            ops_qch[op_count] = query[i - 1];
            state = (cell_tb >> 2) & 3;
            i -= 1;
            d += 1;
        } else {
            ops_op[op_count] = 2;
            ops_rpos[op_count] = r_pos0;
            ops_qch[op_count] = b'-';
            state = (cell_tb >> 4) & 3;
            d -= 1;
        }
        op_count += 1;
    }

    // Project forward ops (reverse iteration of ops_*) onto reference span [ref_start0..=ref_end0].
    let mut ref_start0: i32 = i32::MAX;
    let mut ref_end0: i32 = -1;
    for k in 0..op_count {
        if ops_op[k] != 1 {
            let rp = ops_rpos[k];
            if rp < ref_start0 {
                ref_start0 = rp;
            }
            if rp > ref_end0 {
                ref_end0 = rp;
            }
        }
    }

    let header = unsafe { core::slice::from_raw_parts_mut((io_base + offs[1]) as *mut i32, 12) };
    let ref_aligned = unsafe { core::slice::from_raw_parts_mut((io_base + offs[2]) as *mut u8, ref_len) };
    let ins_meta = unsafe { core::slice::from_raw_parts_mut((io_base + offs[3]) as *mut u32, 3 * max_q) };
    let ins_bytes = unsafe { core::slice::from_raw_parts_mut((io_base + offs[4]) as *mut u8, max_q) };

    let span = if ref_end0 >= ref_start0 && ref_start0 >= 0 {
        (ref_end0 - ref_start0 + 1) as usize
    } else {
        0
    };
    if span > ref_len {
        return 0;
    }
    ref_aligned[..span].fill(0);

    let mut matches: u32 = 0;
    let mut compared: u32 = 0;
    let mut gap_opens: u32 = 0;
    let mut gap_bases: u32 = 0;
    let mut prev_op: u8 = 255;
    let mut ins_count: usize = 0;
    let mut ins_byte_len: usize = 0;

    for rev_k in (0..op_count).rev() {
        let op = ops_op[rev_k];
        let rp = ops_rpos[rev_k];
        let qch = ops_qch[rev_k];
        if op == 0 {
            let dst = (rp - ref_start0) as usize;
            ref_aligned[dst] = qch;
            compared += 1;
            let qm = iupac_mask(qch);
            let rm = ref_masks[rp as usize];
            if (qm & rm) != 0 {
                matches += 1;
            }
        } else if op == 2 {
            let dst = (rp - ref_start0) as usize;
            ref_aligned[dst] = b'-';
            gap_bases += 1;
            if prev_op != 2 {
                gap_opens += 1;
            }
        } else {
            let after1 = (rp + 1) as u32;
            if ins_count > 0 && ins_meta[3 * (ins_count - 1)] == after1 {
                ins_meta[3 * (ins_count - 1) + 2] += 1;
            } else {
                ins_meta[3 * ins_count] = after1;
                ins_meta[3 * ins_count + 1] = ins_byte_len as u32;
                ins_meta[3 * ins_count + 2] = 1;
                ins_count += 1;
            }
            ins_bytes[ins_byte_len] = qch;
            ins_byte_len += 1;
            gap_bases += 1;
            if prev_op != 1 {
                gap_opens += 1;
            }
        }
        prev_op = op;
    }

    header[0] = if is_rev { 1 } else { 0 };
    header[1] = if span > 0 { ref_start0 + 1 } else { 0 };
    header[2] = if span > 0 { ref_end0 + 1 } else { 0 };
    header[3] = m as i32;
    header[4] = best_score;
    header[5] = matches as i32;
    header[6] = compared as i32;
    header[7] = gap_opens as i32;
    header[8] = gap_bases as i32;
    header[9] = span as i32;
    header[10] = ins_count as i32;
    header[11] = ins_byte_len as i32;
    1
}

#[cfg(test)]
mod tests {
    use super::*;

    fn load_ref(seq: &[u8]) {
        assert_eq!(seq_align_prepare_ref(seq.len() as u32), 1);
        unsafe {
            let dst = core::slice::from_raw_parts_mut(seq_align_ref_ptr() as *mut u8, seq.len());
            dst.copy_from_slice(seq);
        }
        assert!(seq_align_index_ref() > 0);
    }

    fn run_one(query: &[u8], band: u32) -> ([i32; 12], Vec<u8>, Vec<(u32, Vec<u8>)>) {
        assert_eq!(seq_align_prepare_query(query.len() as u32, band), 1);
        unsafe {
            let dst = core::slice::from_raw_parts_mut(seq_align_ptr(0) as *mut u8, query.len());
            dst.copy_from_slice(query);
        }
        assert_eq!(seq_align_run(query.len() as u32, band, 2, 1, -2, -6, -1), 1);
        let mut hdr = [0i32; 12];
        unsafe {
            let h = core::slice::from_raw_parts(seq_align_ptr(1) as *const i32, 12);
            hdr.copy_from_slice(h);
        }
        let span = hdr[9] as usize;
        let aligned = unsafe { core::slice::from_raw_parts(seq_align_ptr(2) as *const u8, span) }.to_vec();
        let ins_count = hdr[10] as usize;
        let ins_total = hdr[11] as usize;
        let meta = unsafe { core::slice::from_raw_parts(seq_align_ptr(3) as *const u32, 3 * ins_count) };
        let bytes = unsafe { core::slice::from_raw_parts(seq_align_ptr(4) as *const u8, ins_total) };
        let mut ins = Vec::new();
        for k in 0..ins_count {
            let after1 = meta[3 * k];
            let off = meta[3 * k + 1] as usize;
            let len = meta[3 * k + 2] as usize;
            ins.push((after1, bytes[off..off + len].to_vec()));
        }
        (hdr, aligned, ins)
    }

    const SYNTH_REF: &[u8] =
        b"ACGTACGTACGTTTGGCCAACCTCAGATCACTCTTTGGCAACGACCCCTCGTCACAATAAAGATAGGGGGGCAACTAAAGGAAGCTCTATTAGATACAGGAGCAGATGATACAGTATTAGAAGAAATGAGTTTGCCAGGAAGATGGAAACCAAAAATGATAGGGGGAATTGGAGGTTTTATCAAAGTAAGACAGTATGATCAGATACTCATAGAAATCTGTGGACATAAAGCTATAGGTACAGTATTAGTAGGACCTACACCTGTCAACATAATTGGAAGAAATCTGTTGACTCAGATTGGTTGCACTTTAAATTTT";

    #[test]
    fn wild_type_subsequence_aligns_exact_semi_global() {
        load_ref(SYNTH_REF);
        let slice = &SYNTH_REF[20..140];
        let (hdr, aligned, ins) = run_one(slice, 64);
        assert_eq!(hdr[0], 0); // '+' strand
        assert_eq!(hdr[1], 21); // 1-based ref_start1
        assert_eq!(hdr[2], 140); // 1-based ref_end1
        assert_eq!(hdr[4], 240); // 120 * 2
        assert_eq!(hdr[5], 120); // matches
        assert_eq!(hdr[6], 120); // compared
        assert_eq!(hdr[7], 0); // gap_opens
        assert_eq!(aligned.as_slice(), slice);
        assert!(ins.is_empty());
    }

    #[test]
    fn reverse_complement_is_detected_and_aligned() {
        load_ref(SYNTH_REF);
        let slice = &SYNTH_REF[30..150];
        let rc: Vec<u8> = slice.iter().rev().map(|&b| complement_byte(b)).collect();
        let (hdr, aligned, _) = run_one(&rc, 64);
        assert_eq!(hdr[0], 1); // '-' strand
        assert_eq!(hdr[1], 31);
        assert_eq!(hdr[2], 150);
        assert_eq!(hdr[5], 120);
        assert_eq!(aligned.as_slice(), slice);
    }

    #[test]
    fn iupac_mixture_scores_overlap_without_gap() {
        load_ref(SYNTH_REF);
        let mut q = SYNTH_REF[20..120].to_vec();
        // Position 10 is 'T' in slice (SYNTH_REF[30]) -> replace with 'Y' (C/T)
        let orig = q[10];
        q[10] = match orig {
            b'A' | b'G' => b'R',
            _ => b'Y',
        };
        let (hdr, aligned, _) = run_one(&q, 64);
        assert_eq!(hdr[1], 21);
        assert_eq!(hdr[2], 120);
        assert_eq!(hdr[4], 99 * 2 + 1); // 99 exact + 1 IUPAC overlap
        assert_eq!(hdr[5], 100); // IUPAC overlap counts as match for identity
        assert_eq!(aligned[10], q[10]);
    }

    #[test]
    fn three_bp_deletion_and_insertion_project_cleanly() {
        load_ref(SYNTH_REF);
        // 3-bp deletion of slice[40..43]
        let mut del_q = Vec::new();
        del_q.extend_from_slice(&SYNTH_REF[20..60]);
        del_q.extend_from_slice(&SYNTH_REF[63..140]);
        let (hdr_d, aligned_d, ins_d) = run_one(&del_q, 64);
        assert_eq!(hdr_d[1], 21);
        assert_eq!(hdr_d[2], 140);
        assert_eq!(hdr_d[7], 1); // 1 gap open
        assert_eq!(hdr_d[8], 3); // 3 gap bases
        assert_eq!(aligned_d.iter().filter(|&&b| b == b'-').count(), 3);
        assert!(ins_d.is_empty());

        // 3-bp insertion after slice[40]
        let mut ins_q = Vec::new();
        ins_q.extend_from_slice(&SYNTH_REF[20..60]);
        ins_q.extend_from_slice(b"GGG");
        ins_q.extend_from_slice(&SYNTH_REF[60..140]);
        let (hdr_i, aligned_i, ins_i) = run_one(&ins_q, 64);
        assert_eq!(hdr_i[1], 21);
        assert_eq!(hdr_i[2], 140);
        assert_eq!(hdr_i[7], 1);
        assert_eq!(hdr_i[8], 3);
        assert_eq!(aligned_i.len(), 120);
        assert_eq!(ins_i.len(), 1);
        assert_eq!(ins_i[0].1.len(), 3);
    }

    #[test]
    fn quantize_matches_js_math_round() {
        assert_eq!(quantize_diag_4(-3), -4);
        assert_eq!(quantize_diag_4(-2), 0);
        assert_eq!(quantize_diag_4(-1), 0);
        assert_eq!(quantize_diag_4(0), 0);
        assert_eq!(quantize_diag_4(1), 0);
        assert_eq!(quantize_diag_4(2), 4);
        assert_eq!(quantize_diag_4(3), 4);
    }
}
