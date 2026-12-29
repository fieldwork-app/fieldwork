//! THE UNION OF MANY POLYGONS (gis-kernel-8, 2026-12-11), by i_overlay 9.3.0, which snaps every coordinate to an integer
//! grid over the input's extent before it computes, so the answer does not depend on the order the parts arrive in.
//!
//! Input: rings, each marked as the outer ring of a new polygon (0) or a hole in the last one (1), or the same in a second
//! set (2, 3) that `intersect_run` meets the first with, and their points as
//! x, y pairs; a ring may repeat its first point at its end or not. Each polygon's outer ring is turned anticlockwise and
//! its holes clockwise, so that under the non-zero rule a point is inside the union where any polygon covers it.
//! Output: the same layout, outer rings anticlockwise and holes clockwise, each ring closed.

extern crate alloc;
use alloc::vec::Vec;
use crate::overlap::bump;
use crate::region::Region;
use i_overlay::core::fill_rule::FillRule;
use i_overlay::core::overlay_rule::OverlayRule;
use i_overlay::float::overlay::{FloatOverlay, OverlayOptions};

static mut INPUT: Region = Region::new();
static mut OUTPUT: Region = Region::new();
static mut RINGS: usize = 0;
static mut POINTS: usize = 0;

fn input_bytes(rings: usize, points: usize) -> u128 { (rings as u128) * 8 + (points as u128) * 16 }

#[unsafe(no_mangle)]
pub extern "C" fn union_prepare(rings: u32, points: u32) -> u32 {
    let (rings, points) = (rings as usize, points as usize);
    unsafe {
        let region = &mut *core::ptr::addr_of_mut!(INPUT);
        if region.at_least(input_bytes(rings, points)).is_none() { return 0; }
        RINGS = rings; POINTS = points;
    }
    1
}

/// 0: each ring's point count (u32); 1: each ring's kind, 0 outer or 1 hole, 2 and 3 in the second set (u32); 2: the points.
#[unsafe(no_mangle)]
pub extern "C" fn union_ptr(which: u32) -> usize {
    unsafe {
        let base = (*core::ptr::addr_of!(INPUT)).base();
        match which { 0 => base, 1 => base + RINGS * 4, _ => base + RINGS * 8 }
    }
}

fn signed_area(ring: &[[f64; 2]]) -> f64 {
    let mut s = 0.0;
    for i in 0..ring.len() { let (a, b) = (ring[i], ring[(i + 1) % ring.len()]); s += a[0] * b[1] - b[0] * a[1]; }
    s
}

pub fn union_shapes(shapes: &Vec<Vec<Vec<[f64; 2]>>>) -> Vec<Vec<Vec<[f64; 2]>>> {
    let mut options = OverlayOptions::<f64, i64>::default();
    options.ogc = true;
    FloatOverlay::<[f64; 2], i64>::from_subj_custom(shapes, options, Default::default())
        .overlay(OverlayRule::Subject, FillRule::NonZero)
}

/// Where both sets cover: the union of the first set's polygons with the union of the second's (gis-kernel-8).
pub fn intersect_shapes(subject: &Vec<Vec<Vec<[f64; 2]>>>, clip: &Vec<Vec<Vec<[f64; 2]>>>) -> Vec<Vec<Vec<[f64; 2]>>> {
    let mut options = OverlayOptions::<f64, i64>::default();
    options.ogc = true;
    FloatOverlay::<[f64; 2], i64>::from_subj_and_clip_custom(subject, clip, options, Default::default())
        .overlay(OverlayRule::Intersect, FillRule::NonZero)
}

/// Where the first set covers and the second does not: an area narrowed by the union of its boundary's buffers
/// (earth-10, 0.228, 2026-12-12).
pub fn difference_shapes(subject: &Vec<Vec<Vec<[f64; 2]>>>, clip: &Vec<Vec<Vec<[f64; 2]>>>) -> Vec<Vec<Vec<[f64; 2]>>> {
    let mut options = OverlayOptions::<f64, i64>::default();
    options.ogc = true;
    FloatOverlay::<[f64; 2], i64>::from_subj_and_clip_custom(subject, clip, options, Default::default())
        .overlay(OverlayRule::Difference, FillRule::NonZero)
}

type Shapes = Vec<Vec<Vec<[f64; 2]>>>;

/// What was written, as two sets: rings of kind 0 and 1 (an outer ring, a hole) are the first, 2 and 3 the second.
unsafe fn read_input() -> (Shapes, Shapes) {
    unsafe {
        let (rings, points) = (RINGS, POINTS);
        let base = (*core::ptr::addr_of!(INPUT)).base();
        let counts = core::slice::from_raw_parts(base as *const u32, rings);
        let kinds = core::slice::from_raw_parts((base + rings * 4) as *const u32, rings);
        let xy = core::slice::from_raw_parts((base + rings * 8) as *const f64, points * 2);
        let (mut first, mut second): (Shapes, Shapes) = (Vec::new(), Vec::new());
        // Whether each set's last outer ring was dropped, so its holes go with it rather than onto the polygon before
        // (Gemini's review of PR #44, 2026-12-11).
        let mut dropped = [false, false];
        let mut at = 0usize;
        for r in 0..rings {
            let n = counts[r] as usize;
            let mut ring: Vec<[f64; 2]> = (0..n).map(|i| [xy[2 * (at + i)], xy[2 * (at + i) + 1]]).collect();
            at += n;
            if ring.len() > 1 && ring[0] == ring[ring.len() - 1] { ring.pop(); }
            let which = if kinds[r] >= 2 { 1 } else { 0 };
            let hole = kinds[r] % 2 == 1;
            // A ring too small to bound anything, or with a coordinate that is not a number (which i_overlay traps on),
            // is left out; an outer ring left out takes its holes with it.
            if ring.len() < 3 || ring.iter().any(|p| !p[0].is_finite() || !p[1].is_finite()) {
                if !hole { dropped[which] = true; }
                continue;
            }
            if !hole { dropped[which] = false; } else if dropped[which] { continue; }
            let set = if which == 1 { &mut second } else { &mut first };
            if (signed_area(&ring) > 0.0) == hole { ring.reverse(); }
            if hole { if let Some(last) = set.last_mut() { last.push(ring); } } else { set.push(alloc::vec![ring]); }
        }
        (first, second)
    }
}

/// The result into its own region: rings (u32), points (u32), each ring's count, each ring's kind, the points.
unsafe fn write_output(out: &Shapes) -> u32 {
    unsafe {
        let (mut rings_out, mut points_out) = (0usize, 0usize);
        for shape in out { for ring in shape { rings_out += 1; points_out += ring.len() + 1; } }
        let region = &mut *core::ptr::addr_of_mut!(OUTPUT);
        let Some(o) = region.at_least(8 + input_bytes(rings_out, points_out)) else { return u32::MAX };
        *(o as *mut u32) = rings_out as u32;
        *((o + 4) as *mut u32) = points_out as u32;
        let (mut r, mut p) = (0usize, 0usize);
        let (oc, ok, op) = (o + 8, o + 8 + rings_out * 4, o + 8 + rings_out * 8);
        for shape in out {
            for (k, ring) in shape.iter().enumerate() {
                *((oc + r * 4) as *mut u32) = (ring.len() + 1) as u32;
                *((ok + r * 4) as *mut u32) = if k == 0 { 0 } else { 1 };
                for pt in ring.iter().chain(core::iter::once(&ring[0])) {
                    *((op + p * 16) as *mut f64) = pt[0];
                    *((op + p * 16 + 8) as *mut f64) = pt[1];
                    p += 1;
                }
                r += 1;
            }
        }
        rings_out as u32
    }
}

/// Unions everything written, both sets together, and returns the number of rings out, or u32::MAX where there was no
/// memory for the result. Memory that i_overlay itself cannot have stops the kernel with a trap, which the caller sees
/// as an error (Gemini's review of PR #44, 2026-12-11). The result is at `union_result()`.
#[unsafe(no_mangle)]
pub extern "C" fn union_run() -> u32 {
    unsafe {
        bump::reset();
        let (mut first, second) = read_input();
        first.extend(second);
        write_output(&union_shapes(&first))
    }
}

/// Where the first set (kinds 0 and 1) and the second (kinds 2 and 3) both cover; as `union_run` otherwise.
#[unsafe(no_mangle)]
pub extern "C" fn intersect_run() -> u32 {
    unsafe {
        bump::reset();
        let (first, second) = read_input();
        if first.is_empty() || second.is_empty() { return write_output(&Vec::new()); }
        write_output(&intersect_shapes(&first, &second))
    }
}

/// Where the first set (kinds 0 and 1) covers and the second (kinds 2 and 3) does not; as `union_run` otherwise.
#[unsafe(no_mangle)]
pub extern "C" fn difference_run() -> u32 {
    unsafe {
        bump::reset();
        let (first, second) = read_input();
        if first.is_empty() { return write_output(&Vec::new()); }
        if second.is_empty() { return write_output(&union_shapes(&first)); }
        write_output(&difference_shapes(&first, &second))
    }
}

/// LINES WIDENED (0.238 item 13, 2026-12-29, in place of JSTS's BufferOp for every line): every ring written is
/// read as an open path, kinds ignored, and widened by `half_width` on each side with round joins and round ends, each
/// arc cut into segments of at most `arc_angle` radians; the widened paths come back as one union. As `union_run`
/// otherwise.
#[unsafe(no_mangle)]
pub extern "C" fn stroke_run(half_width: f64, arc_angle: f64) -> u32 {
    use i_overlay::mesh::float::stroke::offset::StrokeOffset;
    use i_overlay::mesh::float::style::{LineCap, LineJoin, StrokeStyle};
    unsafe {
        bump::reset();
        let (rings, points) = (RINGS, POINTS);
        let base = (*core::ptr::addr_of!(INPUT)).base();
        let counts = core::slice::from_raw_parts(base as *const u32, rings);
        let xy = core::slice::from_raw_parts((base + rings * 8) as *const f64, points * 2);
        let mut paths: Vec<Vec<[f64; 2]>> = Vec::with_capacity(rings);
        let mut at = 0usize;
        for r in 0..rings {
            let n = counts[r] as usize;
            let path: Vec<[f64; 2]> = (0..n).map(|i| [xy[2 * (at + i)], xy[2 * (at + i) + 1]]).collect();
            at += n;
            if path.len() >= 2 && path.iter().all(|p| p[0].is_finite() && p[1].is_finite()) { paths.push(path); }
        }
        if paths.is_empty() || !(half_width > 0.0) { return write_output(&Vec::new()); }
        let style = StrokeStyle::new(2.0 * half_width)
            .line_join(LineJoin::Round(arc_angle))
            .start_cap(LineCap::Round(arc_angle))
            .end_cap(LineCap::Round(arc_angle));
        write_output(&paths.stroke(style, false))
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn union_result() -> usize { unsafe { (*core::ptr::addr_of!(OUTPUT)).base() } }

#[cfg(test)]
mod tests {
    use super::*;
    use alloc::vec;
    fn square(x: f64, y: f64, side: f64) -> Vec<[f64; 2]> { vec![[x, y], [x + side, y], [x + side, y + side], [x, y + side]] }
    fn area(shapes: &[Vec<Vec<[f64; 2]>>]) -> f64 {
        shapes.iter().flat_map(|s| s.iter()).map(|r| signed_area(r) / 2.0).sum()
    }
    #[test]
    fn a_line_widened_is_a_stadium() {
        // 10 long, 1 either side, round ends: 20 plus a circle of radius 1, less what the arcs' chords cut off.
        let path = vec![[0.0, 0.0], [10.0, 0.0]];
        assert_eq!(union_prepare(1, 2), 1);
        unsafe {
            *(union_ptr(0) as *mut u32) = 2;
            *(union_ptr(1) as *mut u32) = 0;
            let xy = core::slice::from_raw_parts_mut(union_ptr(2) as *mut f64, 4);
            for (i, p) in path.iter().enumerate() { xy[2 * i] = p[0]; xy[2 * i + 1] = p[1]; }
        }
        let rings = stroke_run(1.0, core::f64::consts::PI / 16.0);
        assert_eq!(rings, 1);
        unsafe {
            let o = union_result();
            let n = *((o + 8) as *const u32) as usize;
            let pts = core::slice::from_raw_parts((o + 16) as *const f64, 2 * n);
            let ring: Vec<[f64; 2]> = (0..n).map(|i| [pts[2 * i], pts[2 * i + 1]]).collect();
            let a = signed_area(&ring).abs() / 2.0;
            assert!((a - (20.0 + core::f64::consts::PI)).abs() < 0.05, "area {a}");
        }
    }
    fn run(rings: &[(u32, Vec<[f64; 2]>)]) -> u32 {
        let points: usize = rings.iter().map(|r| r.1.len()).sum();
        assert_eq!(union_prepare(rings.len() as u32, points as u32), 1);
        unsafe {
            let counts = core::slice::from_raw_parts_mut(union_ptr(0) as *mut u32, rings.len());
            let kinds = core::slice::from_raw_parts_mut(union_ptr(1) as *mut u32, rings.len());
            let xy = core::slice::from_raw_parts_mut(union_ptr(2) as *mut f64, 2 * points);
            let mut q = 0;
            for (i, (kind, ring)) in rings.iter().enumerate() {
                counts[i] = ring.len() as u32;
                kinds[i] = *kind;
                for p in ring { xy[q] = p[0]; xy[q + 1] = p[1]; q += 2; }
            }
        }
        union_run()
    }
    #[test]
    fn a_ring_with_a_coordinate_that_is_not_a_number_is_left_out_and_takes_its_holes() {
        // Gemini's review of PR #44 (2026-12-11): a NaN trapped i_overlay; a dropped outer ring's hole went to the polygon before.
        let mut hole = square(2., 2., 2.);
        hole.reverse();
        let bad = vec![[20.0, 20.0], [21.0, 20.0], [f64::NAN, 21.0]];
        assert_eq!(run(&[(0, square(0., 0., 10.)), (0, bad), (1, hole)]), 1);
        assert_eq!(run(&[(0, square(0., 0., 10.)), (0, vec![[20.0, 20.0], [21.0, 21.0]]), (1, square(2., 2., 2.))]), 1);
    }
    #[test]
    fn a_square_less_a_square_over_its_corner_is_three_quarters() {
        // earth-10 (0.228, 2026-12-12): an area narrowed by its boundary's buffers.
        let out = difference_shapes(&vec![vec![square(0., 0., 2.)]], &vec![vec![square(1., 1., 2.)]]);
        assert!((area(&out) - 3.0).abs() < 1e-9, "{}", area(&out));
        assert!(difference_shapes(&vec![vec![square(0., 0., 2.)]], &vec![vec![square(-1., -1., 4.)]]).is_empty());
    }
    #[test]
    fn two_overlapping_squares_are_one_of_seven() {
        let out = union_shapes(&vec![vec![square(0., 0., 2.)], vec![square(1., 1., 2.)]]);
        assert_eq!(out.len(), 1);
        assert!((area(&out) - 7.0).abs() < 1e-9, "{}", area(&out));
    }
    #[test]
    fn a_hole_another_polygon_covers_is_filled_and_one_it_does_not_is_kept() {
        let ring = square(0., 0., 10.);
        let mut hole = square(2., 2., 2.);
        hole.reverse();
        let covered = union_shapes(&vec![vec![ring.clone(), hole.clone()], vec![square(1., 1., 4.)]]);
        assert!((area(&covered) - 100.0).abs() < 1e-9);
        let kept = union_shapes(&vec![vec![ring, hole], vec![square(20., 20., 1.)]]);
        assert_eq!(kept.len(), 2);
        assert!((area(&kept) - (100.0 - 4.0 + 1.0)).abs() < 1e-9);
        assert_eq!(kept.iter().map(|s| s.len()).sum::<usize>(), 3);
    }
    #[test]
    fn two_overlapping_squares_meet_in_one_of_one() {
        let out = intersect_shapes(&vec![vec![square(0., 0., 2.)]], &vec![vec![square(1., 1., 2.)]]);
        assert_eq!(out.len(), 1);
        assert!((area(&out) - 1.0).abs() < 1e-9, "{}", area(&out));
        assert!(intersect_shapes(&vec![vec![square(0., 0., 1.)]], &vec![vec![square(5., 5., 1.)]]).is_empty());
    }
    #[test]
    fn outer_rings_come_out_anticlockwise_and_holes_clockwise() {
        let mut hole = square(2., 2., 2.);
        hole.reverse();
        let out = union_shapes(&vec![vec![square(0., 0., 10.), hole]]);
        assert!(signed_area(&out[0][0]) > 0.0);
        assert!(signed_area(&out[0][1]) < 0.0);
    }
    #[test]
    fn the_order_the_parts_arrive_in_does_not_change_the_answer() {
        let parts: Vec<Vec<Vec<[f64; 2]>>> = (0..12).map(|i| vec![square(i as f64 * 0.7, (i % 3) as f64 * 0.5, 1.0)]).collect();
        let mut reversed = parts.clone();
        reversed.reverse();
        assert_eq!(union_shapes(&parts).len(), union_shapes(&reversed).len());
        assert_eq!(area(&union_shapes(&parts)), area(&union_shapes(&reversed)));
    }
}
