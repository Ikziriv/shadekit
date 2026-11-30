# Security Policy

shadekit is a client-side GPU shader library: it compiles and runs WGSL
and GLSL in the browser, drives a `GPUDevice`/WebGL2 context from
user-supplied uniform values, and renders untrusted content parameters
(attributes, props, shader options) into a canvas. Treat shader sources,
uniform inputs, and element attributes crossing a trust boundary as
potentially hostile.

## Reporting a vulnerability

**Do not open a public issue for a security vulnerability.**

Report privately through [GitHub Security Advisories](../../security/advisories/new)
("Report a vulnerability" on the Security tab). If private reporting is
not enabled or you cannot reach it, contact the maintainer through the
channels listed on the repository owner profile and ask for a private
transfer method before sharing details.

Give the maintainer a reasonable opportunity to investigate and ship a
fix before publishing exploitable details or proof-of-concept inputs.

## What to include

- affected package and version (`@ikziriv/core`, `@ikziriv/shaders`,
  `@ikziriv/element`, `@ikziriv/react`), or commit;
- browser + version, GPU backend in play (WebGPU or WebGL2), OS;
- the affected component (device pool, shader compilation, uniform
  packing/upload, interaction observers, wrapper bindings);
- security impact and what an attacker controls (uniform values,
  element attributes, page content);
- exact reproduction steps — a minimal HTML/JS snippet is ideal;
- expected vs actual behavior;
- console errors, `GPUValidationError`s, or crash output when
  applicable;
- any known workaround.

Remove credentials, internal URLs, and unrelated system information
from logs and snippets before attaching them.

## Scope

Security reports may cover:

- shader compilation paths — a malformed `ShaderDefinition`, WGSL/GLSL
  source, or uniform schema that escapes the canvas, corrupts the shared
  `GPUDevice`, or crashes the page's WebGL context;
- uniform handling — values or schema that cause out-of-bounds buffer
  writes, oversized allocations, or injection into shared resources;
- cross-instance interference — one `ShaderInstance` affecting another
  instance's device, buffers, or frame loop;
- the `<sk-shader>` element's attribute parsing and the React wrapper's
  prop handling where they process untrusted input;
- XSS or script injection reachable through shader attributes, style
  presets, or error messages rendered into the DOM;
- dependency, CI, packaging, and release-artifact integrity.

Out of scope: intentional heavy GPU usage by a shader an author chose
to render (shaders are code — review third-party `ShaderDefinition`s
before shipping them), browser-driver-level GPU bugs with no
shadekit-specific trigger, and general bugs with no security impact —
those use the normal issue tracker.

## Current limitations

- Shaders execute as GPU programs with no sandboxing beyond what the
  browser's WebGPU/WebGL implementation provides — a deliberately
  expensive or malicious shader can hang or reset the GPU device.
  Only render shader sources you trust.
- `@ikziriv/shaders` builtins are reviewed; third-party
  `ShaderDefinition` objects passed to `ShaderInstance` are not — the
  engine does not validate or sanitize WGSL/GLSL source.
- There is no Content-Security-Policy story enforced by the library;
  hosts embedding `<sk-shader>` are responsible for their own CSP and
  for not interpolating untrusted text into shader options.
