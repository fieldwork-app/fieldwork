#!/bin/sh
# THE STREET ENGINE, BUILT THE SAME WAY ANYWHERE (0.229). A panic message names its source file, so a plain build puts
# the absolute paths of the machine it was built on -- a home folder among them -- into the engine, and two machines
# build different bytes from the same source. Each prefix is mapped to a fixed name. Then: cp the .wasm to
# vendor/street-engine.wasm.
set -e
cd "$(dirname "$0")"
fork=$(cd ../../../../../graphways-fork && pwd)
registry=${CARGO_HOME:-$HOME/.cargo}/registry/src
toolchain=$(rustc --print sysroot)
# The flags are passed one by one (separated by the unit separator, as Cargo reads CARGO_ENCODED_RUSTFLAGS), so a path
# with a space in it stays one flag; and the dependencies are the ones Cargo.lock names (review of PR #50).
us=$(printf '\037')
CARGO_ENCODED_RUSTFLAGS="--remap-path-prefix=$fork=/graphways$us--remap-path-prefix=$registry=/crates$us--remap-path-prefix=$toolchain=/rust$us--remap-path-prefix=$PWD=/probe" \
  cargo build --locked --release --target wasm32-unknown-unknown
