<div align="center">

<img src="./apps/site/public/logo.svg" alt="shadekit logo" width="52" height="52" />

# shadekit

**Composable GPU shader animations for every framework — WebGPU-first with WebGL2 fallback, plus a `#![no_std]` WGSL crate for Rust.**

111 shader engines · 892 named presets · Tree-shakable · 60–144Hz frame-rate independent

[Live Showcase & Docs](https://shade.ikziriv.com) · [npm `@ikziriv/shaders`](https://www.npmjs.com/package/@ikziriv/shaders) · [crates.io `shadekit`](https://crates.io/crates/shadekit)

[![CI](https://github.com/Ikziriv/shadekit/actions/workflows/ci.yml/badge.svg)](https://github.com/Ikziriv/shadekit/actions/workflows/ci.yml)
[![License: MIT OR Apache-2.0](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue.svg)](LICENSE-MIT)

</div>

---

<p align="center">
  <img src="./docs/assets/hero.png" alt="shadekit hero showcase" width="100%" />
</p>

## Why shadekit?

Most shader snippets either lock you into a single framework, leak WebGL contexts across a grid, or stutter on 120Hz displays. **shadekit** separates the GPU runtime from the effects and wraps it cleanly for every stack:

- **One `GPUDevice` and one `requestAnimationFrame` loop per page** — renders dozens of canvases without hitting browser WebGL context limits.
- **WebGPU-first with automatic WebGL2 fallback** — identical `vec4`-packed uniform layout and post-processing pipeline on both backends.
- **Frame-rate independent** — absolute `performance.now()` seconds and clamped `dt` pointer damping (`1 - exp(-10·dt)`), verified across 60–144Hz.
- **Battery & accessibility aware** — shared `IntersectionObserver` pauses off-screen canvases; `prefers-reduced-motion` renders one static frame; DPR automatically steps down if frames miss budget.
- **Built-in interaction** — `mouse`, `pointer` (velocity, hover, pressed), `pulse` (press position + decaying ring), and `scroll` (viewport progress + velocity).
- **Single source of truth for JS/TS & Rust** — all 111 WGSL shaders and 892 presets sync directly into the `shadekit` Rust crate.

---

## Gallery & Live Inspector

Browse 892 presets by mood (`mono`, `pearl`, `ember`, `abyss`, `neon`, `luxe`), tune uniforms and post-FX live, and copy ready-to-paste snippets for HTML, React, Svelte, or Rust.

<p align="center">
  <img src="./docs/assets/gallery.png" alt="shadekit shader library grid" width="49%" />
  <img src="./docs/assets/detail.png" alt="shadekit live detail inspector" width="49%" />
</p>

---

## Packages & Crates

| Package / Crate | Registry | What it is |
| --- | --- | --- |
| [`@ikziriv/core`](packages/core) | npm | Device pool, ticker, `ShaderInstance`, `vec4` uniform schema |
| [`@ikziriv/shaders`](packages/shaders) | npm | 111 effect engines (WGSL + GLSL) and 892 presets — `sideEffects: false` |
| [`@ikziriv/element`](packages/element) | npm | `<sk-shader>` custom element for Astro, Svelte, Vue, Solid, Qwik, HTML |
| [`@ikziriv/react`](packages/react) | npm | `<Shader>` component with `'use client'` & reactive uniform props |
| [`shadekit`](crates/shadekit) | crates.io | Zero-dep `#![no_std]` + `alloc` WGSL pack & `UniformBuffer` for Rust |

```text
shadekit/
├── packages/
│   ├── core/       # @ikziriv/core
│   ├── shaders/    # @ikziriv/shaders (WGSL + GLSL + styles.ts)
│   ├── element/    # @ikziriv/element (<sk-shader>)
│   └── react/      # @ikziriv/react (<Shader>)
├── crates/
│   └── shadekit/   # Rust crate (WGSL + UniformBuffer)
├── scripts/
│   └── sync-crates.mjs  # Syncs @ikziriv/shaders -> crates/shadekit
└── apps/
    └── site/       # Astro + Starlight showcase (Cloudflare Workers)
```

---

## Quick Start

### React / Next.js

```sh
pnpm add @ikziriv/react @ikziriv/shaders
```

```tsx
import { Shader } from '@ikziriv/react';
import { ferro } from '@ikziriv/shaders/ferro';

export function Hero() {
  return <Shader shader={ferro} uniforms={{ speed: 0.14, flake: 0.85 }} pointer />;
}
```

### Astro / Svelte / Vue / Solid / Plain HTML

```sh
pnpm add @ikziriv/element @ikziriv/shaders
```

```html
<script type="module">
  import { defineShaderElement } from '@ikziriv/element';
  import { ferro } from '@ikziriv/shaders/ferro';
  import { styles } from '@ikziriv/shaders/styles';

  defineShaderElement({ ferro }, { styles });
</script>

<sk-shader style="ferro-cobalt" class="shader-block"></sk-shader>
```

> **Note:** Under SSR frameworks (SvelteKit, Nuxt, SolidStart, Qwik), call `defineShaderElement` inside the client-only lifecycle hook (`onMount`, `useVisibleTask$`).

### Raw Engine (`@ikziriv/core`)

```ts
import { ShaderInstance } from '@ikziriv/core';
import { aurora } from '@ikziriv/shaders/aurora';

const instance = new ShaderInstance(aurora, { pointer: true });
await instance.mount(document.querySelector('canvas')!);
instance.updateUniforms({ speed: 0.4 });
```

### Rust (`wgpu` / `iced` / `egui` / `bevy` / WASM)

```sh
cargo add shadekit
```

```rust
use shadekit::{find_shader, find_style, UniformBuffer, WGSL_VERTEX};

let style = find_style("ferro-cobalt").unwrap();
let shader = find_shader(style.shader).unwrap();

let mut uniforms = UniformBuffer::from_style(shader, style);
uniforms.set_resolution(1280.0, 720.0, 2.0);
uniforms.set_time(elapsed_secs, dt_secs);

// Compile WGSL_VERTEX + shader.wgsl in wgpu, then upload:
// queue.write_buffer(&uniform_buffer, 0, uniforms.as_bytes());
```

---

## Local Development & Verification

### JS / TS Workspace

```sh
pnpm install
pnpm build          # build all packages (required before site dev / tests)
pnpm dev            # start Astro showcase + docs at localhost:4321
pnpm test           # run vitest (uniforms + WGSL/GLSL parser validation)
pnpm typecheck      # tsc + astro check across all workspace projects
pnpm lint:pkg       # publint on all npm packages
pnpm check:types    # attw --pack --profile esm-only
```

### Rust Crate Sync & Verification

```sh
pnpm build
node scripts/sync-crates.mjs
cd crates/shadekit
cargo test
cargo clippy --all-targets -- -D warnings
```

---

## CI/CD & Publishing

- **CI + Cloudflare Workers ([ci.yml](.github/workflows/ci.yml))**: Runs `build`, `typecheck`, `test`, `lint:pkg`, and `check:types` on every PR and push, then deploys `apps/site` via `cf deploy dist` to `shade.ikziriv.com` on `main`.
- **npm Publishing ([publish.yml](.github/workflows/publish.yml))**: Publishes `@ikziriv/*` with `--provenance` on `v*` tags (supports `NPM_TOKEN` or OIDC Trusted Publishing).
- **crates.io Publishing ([crates.yml](.github/workflows/crates.yml))**: Runs `cargo test` + `cargo clippy`, then publishes `shadekit` on `crate-v*` / `v*` tags using `CARGO_REGISTRY_TOKEN`.

---

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT License](LICENSE-MIT) at your option.

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in this work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions.
