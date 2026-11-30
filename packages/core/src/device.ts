/** One GPUDevice per page, shared by every ShaderInstance. */
let devicePromise: Promise<GPUDevice | null> | null = null;

export function getSharedDevice(): Promise<GPUDevice | null> {
  devicePromise ??= (async () => {
    if (typeof navigator === 'undefined' || !navigator.gpu) return null;
    try {
      const adapter = await navigator.gpu.requestAdapter({
        powerPreference: 'high-performance',
      });
      if (!adapter) return null;
      const device = await adapter.requestDevice();
      device.lost.then(() => {
        devicePromise = null;
      });
      return device;
    } catch {
      return null;
    }
  })();
  return devicePromise;
}
