export const MINIFIED_PROBE_BYTES = 65536;
const AVG_LINE_LENGTH_THRESHOLD = 500;

export const isMinified = (content: Buffer): boolean => {
  const text = content.toString('utf8', 0, Math.min(content.length, MINIFIED_PROBE_BYTES));
  const lines = text.split('\n').filter((l) => l.length > 0);
  if (lines.length === 0) {
    return false;
  }
  const totalChars = lines.reduce((sum, line) => sum + line.length, 0);
  return totalChars / lines.length > AVG_LINE_LENGTH_THRESHOLD;
};
