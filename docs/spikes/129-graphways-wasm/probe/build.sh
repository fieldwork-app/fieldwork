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
RUSTFLAGS="--remap-path-prefix=$fork=/graphways --remap-path-prefix=$registry=/crates --remap-path-prefix=$toolchain=/rust --remap-path-prefix=$PWD=/probe" \
  cargo build --release --target wasm32-unknown-unknown
