//! Composable GPU shader animations (WGSL) with `vec4f`-aligned uniform packing.
//!
//! Zero-dependency and `#![no_std]`-friendly (`alloc` required for [`UniformBuffer`]).
//! Every shader in [`SHADERS`] includes:
//! - [`WGSL_VERTEX`]: full-screen triangle vertex shader (`vs_main`)
//! - `wgsl`: complete fragment shader (`fs_main`) with `@group(0) @binding(0) var<uniform> uni: Params`
//! - `uniforms`: custom uniform metadata (each field occupies one `[f32; 4]` slot)
//!
//! # Quick start (`wgpu`)
//! ```rust
//! use shadekit::{find_shader, find_style, UniformBuffer, WGSL_VERTEX};
//!
//! let style = find_style("ferro-cobalt").unwrap();
//! let shader = find_shader(style.shader).unwrap();
//! let mut uniforms = UniformBuffer::from_style(shader, style);
//! uniforms.set_resolution(1280.0, 720.0, 2.0);
//! uniforms.set_time(1.5, 0.016);
//! let bytes: &[u8] = uniforms.as_bytes();
//! assert!(!WGSL_VERTEX.is_empty());
//! assert!(!shader.wgsl.is_empty());
//! assert_eq!(bytes.len() % 16, 0);
//! ```

#![no_std]

extern crate alloc;

use alloc::vec;
use alloc::vec::Vec;

#[allow(clippy::approx_constant)]
mod generated;

pub use generated::{SHADERS, STYLES, WGSL_VERTEX};

/// Number of built-in `vec4f` slots before custom shader uniforms:
/// `time`, `resolution`, `mouse`, `pointer`, `pulse`, `scroll`.
pub const BUILTIN_HEAD_SLOTS: usize = 6;

/// Number of built-in `vec4f` slots after custom shader uniforms:
/// `postfx`, `postfx2`.
pub const BUILTIN_TAIL_SLOTS: usize = 2;

/// Uniform field metadata for a shader.
#[derive(Debug, Clone, Copy)]
pub struct UniformSpec {
    pub name: &'static str,
    pub size: u8,
    pub default: [f32; 4],
}

/// A compiled shader definition with complete WGSL source and uniform schema.
#[derive(Debug, Clone, Copy)]
pub struct ShaderDef {
    pub name: &'static str,
    pub wgsl: &'static str,
    pub uniforms: &'static [UniformSpec],
}

/// A named style preset (`<engine>-<name>`) binding a shader to uniform overrides.
#[derive(Debug, Clone, Copy)]
pub struct StylePreset {
    pub name: &'static str,
    pub shader: &'static str,
    pub uniforms: &'static [(&'static str, [f32; 4])],
}

/// Look up a shader definition by name (e.g. `"aurora"`, `"ferro"`, `"mica"`).
pub fn find_shader(name: &str) -> Option<&'static ShaderDef> {
    SHADERS.iter().find(|s| s.name == name)
}

/// Look up a named style preset (e.g. `"ferro-cobalt"`, `"aurora-mono"`).
pub fn find_style(name: &str) -> Option<&'static StylePreset> {
    STYLES.iter().find(|s| s.name == name)
}

/// Packed `vec4f`-aligned uniform buffer matching `@group(0) @binding(0) var<uniform> uni: Params`.
#[derive(Debug, Clone)]
pub struct UniformBuffer {
    slots: Vec<[f32; 4]>,
    shader: &'static ShaderDef,
}

impl UniformBuffer {
    /// Create a uniform buffer initialized with `shader`'s default values.
    pub fn new(shader: &'static ShaderDef) -> Self {
        let total = BUILTIN_HEAD_SLOTS + shader.uniforms.len() + BUILTIN_TAIL_SLOTS;
        let mut slots = vec![[0.0; 4]; total];
        // resolution default
        slots[1] = [1.0, 1.0, 1.0, 1.0];
        // mouse default (center)
        slots[2] = [0.5, 0.5, 0.0, 0.0];
        // custom uniforms
        for (i, spec) in shader.uniforms.iter().enumerate() {
            slots[BUILTIN_HEAD_SLOTS + i] = spec.default;
        }
        Self { slots, shader }
    }

    /// Create a uniform buffer initialized from a [`StylePreset`].
    pub fn from_style(shader: &'static ShaderDef, style: &StylePreset) -> Self {
        let mut buf = Self::new(shader);
        for &(key, val) in style.uniforms {
            buf.set_uniform(key, val);
        }
        buf
    }

    /// Set `uni.time = vec4f(elapsed_secs, delta_secs, 0.0, 0.0)`.
    pub fn set_time(&mut self, elapsed_secs: f32, dt_secs: f32) {
        self.slots[0] = [elapsed_secs, dt_secs, 0.0, 0.0];
    }

    /// Set `uni.resolution = vec4f(width, height, dpr, aspect)`.
    pub fn set_resolution(&mut self, width: f32, height: f32, dpr: f32) {
        let aspect = if height > 0.0 { width / height } else { 1.0 };
        self.slots[1] = [width, height, dpr, aspect];
    }

    /// Set `uni.mouse = vec4f(x, y, down_x, down_y)` in normalized `[0, 1]` UV coordinates.
    pub fn set_mouse(&mut self, x: f32, y: f32, down_x: f32, down_y: f32) {
        self.slots[2] = [x, y, down_x, down_y];
    }

    /// Set `uni.pointer = vec4f(vx, vy, hover, pressed)`.
    pub fn set_pointer(&mut self, vx: f32, vy: f32, hover: f32, pressed: f32) {
        self.slots[3] = [vx, vy, hover, pressed];
    }

    /// Set `uni.pulse = vec4f(x, y, strength, age_secs)`.
    pub fn set_pulse(&mut self, x: f32, y: f32, strength: f32, age_secs: f32) {
        self.slots[4] = [x, y, strength, age_secs];
    }

    /// Set `uni.scroll = vec4f(progress, velocity, 0.0, 0.0)`.
    pub fn set_scroll(&mut self, progress: f32, velocity: f32) {
        self.slots[5] = [progress, velocity, 0.0, 0.0];
    }

    /// Set `uni.postfx = vec4f(grain, vignette, posterize, scanline)`.
    pub fn set_postfx(&mut self, grain: f32, vignette: f32, posterize: f32, scanline: f32) {
        let idx = BUILTIN_HEAD_SLOTS + self.shader.uniforms.len();
        self.slots[idx] = [grain, vignette, posterize, scanline];
    }

    /// Set `uni.postfx2 = vec4f(hue_shift, contrast, brightness, invert)`.
    pub fn set_postfx2(&mut self, hue_shift: f32, contrast: f32, brightness: f32, invert: f32) {
        let idx = BUILTIN_HEAD_SLOTS + self.shader.uniforms.len() + 1;
        self.slots[idx] = [hue_shift, contrast, brightness, invert];
    }

    /// Set a custom uniform slot by name; returns `true` if the field exists.
    pub fn set_uniform(&mut self, name: &str, value: [f32; 4]) -> bool {
        if name == "postfx" {
            self.set_postfx(value[0], value[1], value[2], value[3]);
            return true;
        }
        if name == "postfx2" {
            self.set_postfx2(value[0], value[1], value[2], value[3]);
            return true;
        }
        for (i, spec) in self.shader.uniforms.iter().enumerate() {
            if spec.name == name {
                self.slots[BUILTIN_HEAD_SLOTS + i] = value;
                return true;
            }
        }
        false
    }

    /// Borrow the underlying `[f32; 4]` slice.
    pub fn as_slots(&self) -> &[[f32; 4]] {
        &self.slots
    }

    /// Borrow the raw little-endian bytes for `wgpu::Queue::write_buffer`.
    pub fn as_bytes(&self) -> &[u8] {
        let ptr = self.slots.as_ptr() as *const u8;
        let len = core::mem::size_of_val(self.slots.as_slice());
        // SAFETY: `[f32; 4]` is plain-old-data with no padding and valid for `len` bytes.
        unsafe { core::slice::from_raw_parts(ptr, len) }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shaders_and_styles_resolve() {
        assert!(!SHADERS.is_empty());
        assert!(!STYLES.is_empty());
        for style in STYLES {
            assert!(
                find_shader(style.shader).is_some(),
                "style {} references missing shader {}",
                style.name,
                style.shader
            );
        }
    }

    #[test]
    fn uniform_buffer_alignment_and_overrides() {
        let style = find_style("ferro-cobalt").expect("ferro-cobalt style");
        let shader = find_shader(style.shader).expect("ferro shader");
        let mut buf = UniformBuffer::from_style(shader, style);
        buf.set_time(2.0, 0.016);
        buf.set_resolution(1920.0, 1080.0, 2.0);
        assert_eq!(buf.as_bytes().len() % 16, 0);
        assert_eq!(buf.as_slots()[0][0], 2.0);
        assert_eq!(buf.as_slots()[1][0], 1920.0);
    }
}
