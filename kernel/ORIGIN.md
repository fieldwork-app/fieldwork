# Origin

_Created 2026-11-02 · Updated 2026-11-11_

Derived from an earlier Rust engine by the same author, at commit `20b625170fc783f84413555df6e48dad0f534143`,
copied 2026-11-02. Apache-2.0: see `LICENSE`.

**Changes since:** the crate was renamed `fieldwork-kernel` and renumbered 0.1.0, and the rate ratio added.

**Polygon union (gis-kernel-8, 2026-12-11):** `src/union.rs` calls i_overlay 9.3.0 from crates.io, with its dependencies
i_float 5.0.0, i_shape 5.0.0, i_tree 0.20.0 and i_key_sort 0.12.0, all by iShape-Rust, built without the standard
library and without the optional `rayon` feature. Their licence texts are in `licenses/`.
