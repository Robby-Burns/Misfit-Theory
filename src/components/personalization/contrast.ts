/**
 * WCAG 2.1 Contrast Utilities (D-021)
 * Relative luminance calculation and auto-adjustment for AA compliance (>= 4.5:1)
 */

// sRGB to linear RGB conversion
function srgbToLinear(c: number): number {
  const c255 = c / 255;
  return c255 <= 0.04045 ? c255 / 12.92 : Math.pow((c255 + 0.055) / 1.055, 2.4);
}

// Relative luminance per WCAG 2.1
export function getRelativeLuminance(r: number, g: number, b: number): number {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

// Parse hex color to RGB
export function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return { r, g, b };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return { r, g, b };
  }
  return null;
}

// Format RGB to hex
export function formatHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Contrast ratio between two colors
export function getContrastRatio(fg: string, bg: string): number {
  const fgRgb = parseHex(fg);
  const bgRgb = parseHex(bg);
  if (!fgRgb || !bgRgb) return 0;

  const L1 = getRelativeLuminance(fgRgb.r, fgRgb.g, fgRgb.b);
  const L2 = getRelativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Check if contrast meets WCAG AA (4.5:1 for normal text)
export function meetsAA(fg: string, bg: string, largeText = false): boolean {
  const ratio = getContrastRatio(fg, bg);
  return largeText ? ratio >= 3 : ratio >= 4.5;
}

// Check if contrast meets WCAG AAA (7:1 for normal text)
export function meetsAAA(fg: string, bg: string, largeText = false): boolean {
  const ratio = getContrastRatio(fg, bg);
  return largeText ? ratio >= 4.5 : ratio >= 7;
}

// Auto-adjust foreground color to meet AA against background
// Returns adjusted color and the achieved ratio
export function adjustForAA(
  fg: string,
  bg: string,
  options: { largeText?: boolean; direction?: 'lighten' | 'darken' | 'auto' } = {}
): { color: string; ratio: number; adjusted: boolean } {
  const { largeText = false, direction = 'auto' } = options;
  const targetRatio = largeText ? 3 : 4.5;

  const currentRatio = getContrastRatio(fg, bg);
  if (currentRatio >= targetRatio) {
    return { color: fg, ratio: currentRatio, adjusted: false };
  }

  const fgRgb = parseHex(fg);
  const bgRgb = parseHex(bg);
  if (!fgRgb || !bgRgb) {
    return { color: fg, ratio: currentRatio, adjusted: false };
  }

  const bgLuminance = getRelativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);
  const shouldLighten = direction === 'auto' ? bgLuminance < 0.5 : direction === 'lighten';

  const { r, g, b } = fgRgb;
  let bestColor = fg;
  let bestRatio = currentRatio;

  // Binary search for the minimal adjustment
  let low = 0;
  let high = shouldLighten ? 255 : 0;

  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    const testR = shouldLighten ? Math.min(255, r + mid) : Math.max(0, r - mid);
    const testG = shouldLighten ? Math.min(255, g + mid) : Math.max(0, g - mid);
    const testB = shouldLighten ? Math.min(255, b + mid) : Math.max(0, b - mid);
    const testColor = formatHex(testR, testG, testB);
    const testRatio = getContrastRatio(testColor, bg);

    if (testRatio >= targetRatio) {
      bestColor = testColor;
      bestRatio = testRatio;
      high = mid;
    } else {
      low = mid;
    }
  }

  return { color: bestColor, ratio: bestRatio, adjusted: true };
}

// Get AA-safe curated accent swatches for a preset/mode combination
export interface CuratedSwatch {
  name: string;
  hex: string;
  ratio: number;
  preset: 'explorer' | 'adventurer' | 'challenger' | 'studio';
  mode: 'light' | 'dark';
}

export const CURATED_SWATCHES: CuratedSwatch[] = [
  // Explorer Light
  { name: 'Teal', hex: '#0D6E6E', ratio: 5.77, preset: 'explorer', mode: 'light' },
  { name: 'Cobalt', hex: '#1D4ED8', ratio: 6.39, preset: 'explorer', mode: 'light' },
  { name: 'Deep Riot Red', hex: '#B91C1C', ratio: 5.40, preset: 'explorer', mode: 'light' },
  // Explorer Dark
  { name: 'Teal', hex: '#14B8A6', ratio: 5.80, preset: 'explorer', mode: 'dark' },
  { name: 'Cobalt', hex: '#60A5FA', ratio: 6.10, preset: 'explorer', mode: 'dark' },
  { name: 'Bright Riot Red', hex: '#FF5A5A', ratio: 6.43, preset: 'explorer', mode: 'dark' },
  // Adventurer Light
  { name: 'Indigo', hex: '#3730A3', ratio: 9.23, preset: 'adventurer', mode: 'light' },
  { name: 'Deep Riot Red', hex: '#B91C1C', ratio: 5.40, preset: 'adventurer', mode: 'light' },
  { name: 'Teal', hex: '#0D6E6E', ratio: 5.77, preset: 'adventurer', mode: 'light' },
  // Adventurer Dark
  { name: 'Indigo', hex: '#818CF8', ratio: 7.80, preset: 'adventurer', mode: 'dark' },
  { name: 'Bright Riot Red', hex: '#FF5A5A', ratio: 6.43, preset: 'adventurer', mode: 'dark' },
  { name: 'Cyan', hex: '#38BDF8', ratio: 8.68, preset: 'adventurer', mode: 'dark' },
  // Challenger Dark (default)
  { name: 'Bright Riot Red', hex: '#FF5A5A', ratio: 6.43, preset: 'challenger', mode: 'dark' },
  { name: 'Cyan', hex: '#38BDF8', ratio: 8.68, preset: 'challenger', mode: 'dark' },
  { name: 'Deep Riot Red', hex: '#B91C1C', ratio: 5.90, preset: 'challenger', mode: 'dark' },
  // Challenger Light
  { name: 'Deep Riot Red', hex: '#B91C1C', ratio: 5.40, preset: 'challenger', mode: 'light' },
  { name: 'Indigo', hex: '#3730A3', ratio: 9.23, preset: 'challenger', mode: 'light' },
  { name: 'Teal', hex: '#0D6E6E', ratio: 5.77, preset: 'challenger', mode: 'light' },
  // Studio Dark (default)
  { name: 'Bright Riot Red', hex: '#FF5A5A', ratio: 6.43, preset: 'studio', mode: 'dark' },
  { name: 'Monochrome', hex: '#F1F5F9', ratio: 17.25, preset: 'studio', mode: 'dark' },
  { name: 'Slate', hex: '#94A3B8', ratio: 4.60, preset: 'studio', mode: 'dark' }, // Large text only
  // Studio Light
  { name: 'Deep Riot Red', hex: '#B91C1C', ratio: 5.40, preset: 'studio', mode: 'light' },
  { name: 'Monochrome Dark', hex: '#1E293B', ratio: 13.65, preset: 'studio', mode: 'light' },
  { name: 'Slate 600', hex: '#475569', ratio: 4.60, preset: 'studio', mode: 'light' }, // Large text only
];

export function getCuratedSwatches(preset: string, mode: 'light' | 'dark'): CuratedSwatch[] {
  return CURATED_SWATCHES.filter(s => s.preset === preset && s.mode === mode);
}

// Validation result for custom color input
export interface ColorValidationResult {
  valid: boolean;
  ratio: number;
  message: string;
  adjustedColor?: string;
  adjustedRatio?: number;
}

export function validateCustomColor(
  hex: string,
  bg: string,
  largeText = false
): ColorValidationResult {
  const ratio = getContrastRatio(hex, bg);
  const targetRatio = largeText ? 3 : 4.5;
  const passes = ratio >= targetRatio;

  if (passes) {
    return {
      valid: true,
      ratio,
      message: `${ratio.toFixed(2)}:1 ✓ AA Pass`,
    };
  }

  const adjusted = adjustForAA(hex, bg, { largeText });
  return {
    valid: false,
    ratio,
    message: `${ratio.toFixed(2)}:1 — too faint to read comfortably; adjusted to ${adjusted.ratio.toFixed(2)}:1`,
    adjustedColor: adjusted.color,
    adjustedRatio: adjusted.ratio,
  };
}
