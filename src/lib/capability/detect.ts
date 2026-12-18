export type CapabilityMode = 'full' | 'lite' | 'static';

export function computeCapabilityMode(params: {
  prefersReducedMotion: boolean;
  manualLiteOverride: boolean;
  saveData: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  webglSupported: boolean;
}): CapabilityMode {
  if (params.prefersReducedMotion) return 'static';
  if (
    params.manualLiteOverride ||
    params.saveData ||
    !params.webglSupported ||
    (params.deviceMemory !== undefined && params.deviceMemory <= 2) ||
    (params.hardwareConcurrency !== undefined && params.hardwareConcurrency <= 4)
  ) {
    return 'lite';
  }
  return 'full';
}
