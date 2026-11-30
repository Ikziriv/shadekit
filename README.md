# <img src="./apps/site/public/logo.svg" alt="" width="26" height="26" valign="middle" /> shadekit

Composable GPU shader animations for every framework. WebGPU-first with a
WebGL2 fallback, one framework-agnostic engine, thin wrappers everywhere.

```
packages/
  core      @ikziriv/core     — device pool, ticker, ShaderInstance, uniform schema
  shaders   @ikziriv/shaders  — one file per effect (WGSL + GLSL), tree-shakable
  element   @ikziriv/element  — <sk-shader> custom element (Astro, plain HTML, any fw)
  react     @ikziriv/react    — <Shader> component
apps/
  site                       — Astro showcase (Cloudflare Workers)
```

## Develop

```sh
pnpm install
pnpm build        # build all packages (site dev needs dist/)
pnpm dev          # astro dev server
pnpm test         # unit tests
pnpm typecheck
```

## Engine guarantees

- One `GPUDevice` and one `requestAnimationFrame` loop per page.
- Absolute `performance.now()` seconds to the shader; clamped `dt` for
  pointer damping (`1 - exp(-10·dt)`) — identical speed at 60/120/144Hz.
- DPR capped (default 2) with automatic step-down when frames miss budget.
- Shared `IntersectionObserver` pauses off-screen canvases;
  `prefers-reduced-motion` renders one static frame; static shaders draw once.
- Interaction builtins beyond `mouse`: `pointer` (velocity, hover,
  pressed), `pulse` (press position + decaying ring), and `scroll`
  (viewport progress + velocity, opt-in per shader).
- Uniforms are one vec4 slot per field — identical packing on WebGPU and
  WebGL2, single `writeBuffer`/`uniform4fv` upload per frame.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or
[MIT License](LICENSE-MIT) at your option.

Unless you explicitly state otherwise, any contribution intentionally
submitted for inclusion in this work by you, as defined in the Apache-2.0
license, shall be dual licensed as above, without any additional terms or
conditions.
