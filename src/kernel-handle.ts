/** THE KERNEL FOR CODE THAT ALSO RUNS IN A WORKER (2026-12-02). `kernel.ts` loads the kernel with a top-level await, which
 *  a worker bundled as a script cannot hold; the page's main thread, for its part, may not compile a module this large
 *  synchronously. So: on the page, the instance `kernel.ts` loaded, handed here as it loads; in a worker, or a test, one
 *  compiled here synchronously on first use, as space-time-scan.ts does. Each holds its own memory. */
import {KERNEL_BASE64} from './kernel-bytes.js';
import type {Kernel} from './kernel.js';

let current:Kernel|null=null;
export function setKernel(k:Kernel){current??=k;}
export function kernelHere():Kernel{
  return current??=new WebAssembly.Instance(new WebAssembly.Module(
    Uint8Array.from(atob(KERNEL_BASE64),character=>character.charCodeAt(0))),{}).exports as unknown as Kernel;
}
