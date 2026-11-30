# Contributing

Participation in this project is covered by the
[Contributor Covenant 3.0](CODE_OF_CONDUCT.md) — read it before opening
issues or pull requests.

- **Language:** TypeScript only, strict mode. Shaders are WGSL + GLSL ES
  3.00 — every effect ships both, same math, same output.
- **License:** contributions are MIT OR Apache-2.0 (`LICENSE-MIT`,
  `LICENSE-APACHE`). Do not copy proprietary shader code or datasets in.
- **Local-first:** no telemetry, no accounts, no network calls. The
  engine runs entirely in the browser; nothing the user renders leaves
  the page.
- **Bounded everything:** one `GPUDevice` and one `requestAnimationFrame`
  per page, DPR capped with automatic step-down, off-screen canvases
  paused via a shared `IntersectionObserver`. No unbounded loops,
  buffers, or per-frame allocations on the hot path.
- **Degrade, don't crash:** WebGPU unavailable → WebGL2 fallback;
  `prefers-reduced-motion` → one static frame; a shader that fails to
  compile must not take down the page — report and skip it.
- **Uniforms are schema:** one vec4 slot per field, identical packing on
  WebGPU and WebGL2, single upload per frame. Declare uniforms in the
  `ShaderDefinition`, not ad-hoc in shader source.
- **Tests:** required for behavior changes — uniform packing and engine
  logic get unit tests, shaders get build/validation tests. Run
  `pnpm test` and `pnpm typecheck` before submitting.
- **Style:** match surrounding code. Comments explain *why*.
- **Commits:** small, focused, clear subject line.
- **Security:** report vulnerabilities privately per `SECURITY.md` —
  never in a public issue or PR description.

## Layout

```
packages/
  core      @ikziriv/core     — device pool, ticker, ShaderInstance, uniform schema
  shaders   @ikziriv/shaders  — one file per effect (WGSL + GLSL), tree-shakable
  element   @ikziriv/element  — <sk-shader> custom element
  react     @ikziriv/react    — <Shader> component
apps/
  site                       — Astro showcase (Cloudflare Workers)
```

`@ikziriv/core` owns the backends (`src/backends/`) and is
framework-agnostic; wrappers must stay thin — no rendering logic outside
core.

## Develop

```sh
pnpm install
pnpm build        # build all packages (site dev needs dist/)
pnpm dev          # astro dev server
pnpm test         # unit tests
pnpm typecheck
```

## Adding a shader

1. New file under `packages/shaders/src/` exporting a `ShaderDefinition`
   (see `aurora.ts`): `name`, `uniforms` schema, and both `wgsl` and
   `glsl` sources sharing `lib/` chunks (`WGSL_NOISE`/`GLSL_NOISE`,
   `WGSL_INTERACT`/`GLSL_INTERACT`).
2. One `export` line in `packages/shaders/src/index.ts` — keep it
   tree-shakable, no barrel-side effects.
3. Register it in `styles.ts` if it joins the named collection.
4. Use the interaction builtins (`uni.mouse`, `uni.pointer`,
   `uni.pulse`, `uni.scroll`) rather than new global inputs; mark
   scroll-driven effects opt-in like the existing ones.
5. Verify it renders on the showcase site (`pnpm dev`) at 60fps and
   respects `prefers-reduced-motion`.

## Adding a framework wrapper

A wrapper mounts a canvas, constructs a `ShaderInstance` from
`@ikziriv/core`, maps its props/attributes to uniforms, and disposes
cleanly. See `packages/element` for the reference implementation —
new wrappers should match its attribute/prop names so shaders are
portable across frameworks.
