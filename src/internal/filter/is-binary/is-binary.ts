const BINARY_PROBE_BYTES = 8192;

export const isBinary = (content: Buffer): boolean =>
  content.subarray(0, BINARY_PROBE_BYTES).includes(0x00);
