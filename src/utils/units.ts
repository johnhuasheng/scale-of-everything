import { Language } from '../types/science';

export const PHYSICAL_CONSTANTS = {
  PLANCK_LENGTH: 1.616255e-35, // CODATA 2022 (m)
  FERMI: 1e-15,
  PICOMETER: 1e-12,
  ANGSTROM: 1e-10,
  NANOMETER: 1e-9,
  MICROMETER: 1e-6,
  MILLIMETER: 1e-3,
  CENTIMETER: 1e-2,
  METER: 1,
  KILOMETER: 1e3,
  EARTH_DIAMETER: 1.274202e7,
  ASTRONOMICAL_UNIT: 1.495978707e11, // Exact IAU 2012 (m)
  LIGHT_YEAR: 9.4607304725808e15, // Exact IAU Julian light-year (m)
  PARSEC: 3.0856775814913673e16, // Exact IAU 2015 (m)
  HUMAN_REFERENCE_HEIGHT: 1.72, // Adult human standing reference (m)
  MIN_LOG_SCALE: -35.5,
  MAX_LOG_SCALE: 27.2,
  INITIAL_LOG_SCALE: Math.log10(1.72), // ~0.2355 (Adult Human scale)
} as const;

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '-': '⁻',
  '+': '⁺',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

export function toSuperscript(num: number | string): string {
  return String(num)
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join('');
}

/**
 * Formats any base-10 logarithm S (representing 10^S meters) into exact scientific notation
 * without floating-point precision loss at extreme exponents.
 */
export function formatLogScientific(logScale: number, decimals = 2): {
  mantissa: string;
  exponent: number;
  unicode: string;
  plain: string;
} {
  let exponent = Math.floor(logScale);
  let mantissaVal = Math.pow(10, logScale - exponent);

  // Guard against rounding e.g. 9.999 -> 10.00
  const rounded = Number(mantissaVal.toFixed(decimals));
  if (rounded >= 10) {
    mantissaVal = 1.0;
    exponent += 1;
  } else {
    mantissaVal = rounded;
  }

  const mantissa = mantissaVal.toFixed(decimals);
  return {
    mantissa,
    exponent,
    unicode: `${mantissa} × 10${toSuperscript(exponent)} m`,
    plain: `${mantissa}e${exponent} m`,
  };
}

export type PreferredUnitSystem =
  | 'auto'
  | 'scientific'
  | 'metric'
  | 'astronomical';

export interface ReadableScaleResult {
  primary: string;
  unitLabel: string;
  scientific: string;
  orderOfMagnitude: number;
  humanRatioText: string;
}

interface UnitBand {
  minLog: number;
  maxLog: number;
  unitLog: number;
  symbolZh: string;
  symbolEn: string;
}

const AUTO_UNIT_BANDS: UnitBand[] = [
  { minLog: -40, maxLog: -32, unitLog: Math.log10(PHYSICAL_CONSTANTS.PLANCK_LENGTH), symbolZh: 'ℓₚ (普朗克长度)', symbolEn: 'ℓₚ (Planck lengths)' },
  { minLog: -32, maxLog: -16.5, unitLog: -18, symbolZh: 'am (阿米)', symbolEn: 'am' },
  { minLog: -16.5, maxLog: -13.2, unitLog: -15, symbolZh: 'fm (飞米)', symbolEn: 'fm' },
  { minLog: -13.2, maxLog: -10.2, unitLog: -12, symbolZh: 'pm (皮米)', symbolEn: 'pm' },
  { minLog: -10.2, maxLog: -9.3, unitLog: -10, symbolZh: 'Å (埃)', symbolEn: 'Å' },
  { minLog: -9.3, maxLog: -6.2, unitLog: -9, symbolZh: 'nm (纳米)', symbolEn: 'nm' },
  { minLog: -6.2, maxLog: -3.2, unitLog: -6, symbolZh: 'μm (微米)', symbolEn: 'μm' },
  { minLog: -3.2, maxLog: -1.5, unitLog: -3, symbolZh: 'mm (毫米)', symbolEn: 'mm' },
  { minLog: -1.5, maxLog: -0.2, unitLog: -2, symbolZh: 'cm (厘米)', symbolEn: 'cm' },
  { minLog: -0.2, maxLog: 3.0, unitLog: 0, symbolZh: 'm (米)', symbolEn: 'm' },
  { minLog: 3.0, maxLog: 9.8, unitLog: 3, symbolZh: 'km (千米)', symbolEn: 'km' },
  { minLog: 9.8, maxLog: 14.8, unitLog: Math.log10(PHYSICAL_CONSTANTS.ASTRONOMICAL_UNIT), symbolZh: 'AU (天文单位)', symbolEn: 'AU' },
  { minLog: 14.8, maxLog: 18.8, unitLog: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR), symbolZh: 'ly (光年)', symbolEn: 'ly' },
  { minLog: 18.8, maxLog: 21.8, unitLog: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR) + 3, symbolZh: 'kly (千光年)', symbolEn: 'kly' },
  { minLog: 21.8, maxLog: 24.8, unitLog: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR) + 6, symbolZh: 'Mly (百万光年)', symbolEn: 'Mly' },
  { minLog: 24.8, maxLog: 30.0, unitLog: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR) + 9, symbolZh: 'Gly (十亿光年)', symbolEn: 'Gly' },
];

function formatSmartNumber(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1000) {
    return abs.toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  if (abs >= 100) return val.toFixed(1);
  if (abs >= 10) return val.toFixed(2);
  if (abs >= 1) return val.toFixed(2);
  if (abs >= 0.01) return val.toFixed(3);
  return val.toExponential(2);
}

export function formatReadableScale(
  logScale: number,
  lang: Language = 'zh',
  unitSystem: PreferredUnitSystem = 'auto'
): ReadableScaleResult {
  const sci = formatLogScientific(logScale, 2);
  const orderOfMagnitude = Math.floor(logScale);
  const humanLogDiff = logScale - PHYSICAL_CONSTANTS.INITIAL_LOG_SCALE;
  const humanRatioText = formatRatioFromLogDiff(humanLogDiff, lang);

  if (unitSystem === 'scientific') {
    return {
      primary: sci.unicode,
      unitLabel: lang === 'zh' ? '科学计数法' : 'Scientific Notation',
      scientific: sci.unicode,
      orderOfMagnitude,
      humanRatioText,
    };
  }

  if (unitSystem === 'astronomical' && logScale >= 8) {
    const pcLog = Math.log10(PHYSICAL_CONSTANTS.PARSEC);
    if (logScale >= pcLog + 9) {
      const v = Math.pow(10, logScale - (pcLog + 9));
      return {
        primary: `${formatSmartNumber(v)} Gpc`,
        unitLabel: lang === 'zh' ? '十亿秒差距 (Gpc)' : 'Gigaparsecs (Gpc)',
        scientific: sci.unicode,
        orderOfMagnitude,
        humanRatioText,
      };
    }
    if (logScale >= pcLog + 6) {
      const v = Math.pow(10, logScale - (pcLog + 6));
      return {
        primary: `${formatSmartNumber(v)} Mpc`,
        unitLabel: lang === 'zh' ? '百万秒差距 (Mpc)' : 'Megaparsecs (Mpc)',
        scientific: sci.unicode,
        orderOfMagnitude,
        humanRatioText,
      };
    }
    if (logScale >= pcLog) {
      const v = Math.pow(10, logScale - pcLog);
      return {
        primary: `${formatSmartNumber(v)} pc`,
        unitLabel: lang === 'zh' ? '秒差距 (pc)' : 'Parsecs (pc)',
        scientific: sci.unicode,
        orderOfMagnitude,
        humanRatioText,
      };
    }
    const auLog = Math.log10(PHYSICAL_CONSTANTS.ASTRONOMICAL_UNIT);
    const v = Math.pow(10, logScale - auLog);
    return {
      primary: `${formatSmartNumber(v)} AU`,
      unitLabel: lang === 'zh' ? '天文单位 (AU)' : 'Astronomical Units (AU)',
      scientific: sci.unicode,
      orderOfMagnitude,
      humanRatioText,
    };
  }

  const band =
    AUTO_UNIT_BANDS.find((b) => logScale >= b.minLog && logScale < b.maxLog) ??
    AUTO_UNIT_BANDS[AUTO_UNIT_BANDS.length - 1];

  // For extreme subatomic ranges (-32 to -18) where metric prefixes are unfamiliar, prefer scientific notation cleanly
  if (logScale < -16.5 && logScale >= -32) {
    return {
      primary: sci.unicode,
      unitLabel: lang === 'zh' ? '亚原子尺度 (米)' : 'Subatomic Scale (m)',
      scientific: sci.unicode,
      orderOfMagnitude,
      humanRatioText,
    };
  }

  const valInUnit = Math.pow(10, logScale - band.unitLog);
  const symbol = lang === 'zh' ? band.symbolZh : band.symbolEn;
  const shortSym = symbol.split(' ')[0];

  return {
    primary: `${formatSmartNumber(valInUnit)} ${shortSym}`,
    unitLabel: symbol,
    scientific: sci.unicode,
    orderOfMagnitude,
    humanRatioText,
  };
}

/**
 * Formats the multiplicative ratio 10^(logA - logB) cleanly, switching to scientific notation
 * whenever |logDiff| >= 5 so precision is never lost.
 */
export function formatRatioFromLogDiff(logDiff: number, lang: Language = 'zh'): string {
  if (Math.abs(logDiff) < 0.005) {
    return lang === 'zh' ? '1.00 × (相同尺度)' : '1.00 × (Equal scale)';
  }

  if (Math.abs(logDiff) < 4.5) {
    const ratio = Math.pow(10, Math.abs(logDiff));
    const formatted = ratio >= 100 ? ratio.toFixed(0) : ratio >= 10 ? ratio.toFixed(1) : ratio.toFixed(2);
    if (logDiff > 0) {
      return lang === 'zh' ? `大 ${formatted} 倍` : `${formatted}× larger`;
    }
    return lang === 'zh' ? `小 ${formatted} 倍 (1/${formatted})` : `${formatted}× smaller`;
  }

  const sci = formatLogScientific(Math.abs(logDiff), 2);
  const cleanRatio = `${sci.mantissa} × 10${toSuperscript(sci.exponent)}`;
  if (logDiff > 0) {
    return lang === 'zh' ? `大 ${cleanRatio} 倍` : `${cleanRatio}× larger`;
  }
  return lang === 'zh' ? `小 ${cleanRatio} 倍` : `${cleanRatio}× smaller`;
}

/**
 * Computes a dynamic 1-2-5 scientific ruler bar (like electron microscopes & Google Earth).
 * Given current logScale (where 1.0 normalized scene unit = 10^logScale meters) and pixelPerUnit,
 * returns bar width in pixels and exact scientific label.
 */
export function computeDynamicScaleBar(
  logScale: number,
  pixelsPerNormalizedUnit: number,
  lang: Language = 'zh'
): { widthPx: number; label: string } {
  // Aim for bar width between 90px and 210px
  const targetMeters = (135 / Math.max(pixelsPerNormalizedUnit, 40)) * Math.pow(10, logScale);
  const exp = Math.floor(Math.log10(targetMeters));
  const frac = targetMeters / Math.pow(10, exp);

  let niceMantissa = 1;
  if (frac >= 5) niceMantissa = 5;
  else if (frac >= 2) niceMantissa = 2;

  const barLogMeters = exp + Math.log10(niceMantissa);
  const normalizedUnits = Math.pow(10, barLogMeters - logScale);
  const widthPx = Math.min(240, Math.max(64, normalizedUnits * pixelsPerNormalizedUnit));

  const readable = formatReadableScale(barLogMeters, lang, 'auto');
  return {
    widthPx,
    label: readable.primary,
  };
}

/**
 * Parses user scientific notation or unit input (e.g. "1.6e-35", "10^-10", "2.5×10^7", "1 AU", "93 Gly", "50 nm")
 * into a clamped log10(meters) value, or null if invalid.
 */
export function parseScaleInput(raw: string): number | null {
  const s = raw.trim().replace(/,/g, '');
  if (!s) return null;

  const unitMultipliers: Record<string, number> = {
    lp: Math.log10(PHYSICAL_CONSTANTS.PLANCK_LENGTH),
    fm: -15,
    pm: -12,
    a: -10,
    'å': -10,
    nm: -9,
    um: -6,
    'μm': -6,
    mm: -3,
    cm: -2,
    m: 0,
    km: 3,
    au: Math.log10(PHYSICAL_CONSTANTS.ASTRONOMICAL_UNIT),
    ly: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR),
    kly: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR) + 3,
    mly: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR) + 6,
    gly: Math.log10(PHYSICAL_CONSTANTS.LIGHT_YEAR) + 9,
    pc: Math.log10(PHYSICAL_CONSTANTS.PARSEC),
    mpc: Math.log10(PHYSICAL_CONSTANTS.PARSEC) + 6,
    gpc: Math.log10(PHYSICAL_CONSTANTS.PARSEC) + 9,
  };

  // Match "10^-35" or "10 ^ 26"
  const powTenMatch = s.match(/^10\s*\^\s*([+-]?\d+(?:\.\d+)?)\s*([a-zA-ZμåÅ]+)?$/i);
  if (powTenMatch) {
    const exp = parseFloat(powTenMatch[1]);
    const unitKey = (powTenMatch[2] || 'm').toLowerCase();
    const unitOffset = unitMultipliers[unitKey] ?? 0;
    if (Number.isFinite(exp)) {
      return Math.max(
        PHYSICAL_CONSTANTS.MIN_LOG_SCALE,
        Math.min(PHYSICAL_CONSTANTS.MAX_LOG_SCALE, exp + unitOffset)
      );
    }
  }

  // Match "a * 10^b" or "a x 10^b" or "a × 10^b"
  const coeffPowMatch = s.match(
    /^([+]?\d+(?:\.\d+)?)\s*[x×*]\s*10\s*\^\s*([+-]?\d+(?:\.\d+)?)\s*([a-zA-ZμåÅ]+)?$/i
  );
  if (coeffPowMatch) {
    const coeff = parseFloat(coeffPowMatch[1]);
    const exp = parseFloat(coeffPowMatch[2]);
    const unitKey = (coeffPowMatch[3] || 'm').toLowerCase();
    const unitOffset = unitMultipliers[unitKey] ?? 0;
    if (coeff > 0 && Number.isFinite(exp)) {
      const logVal = Math.log10(coeff) + exp + unitOffset;
      return Math.max(
        PHYSICAL_CONSTANTS.MIN_LOG_SCALE,
        Math.min(PHYSICAL_CONSTANTS.MAX_LOG_SCALE, logVal)
      );
    }
  }

  // Match standard scientific or decimal number + optional unit: "1.616e-35", "8848 m", "93 Gly", "-10" (if prefixed with log=)
  if (s.toLowerCase().startsWith('log=') || s.toLowerCase().startsWith('log:')) {
    const v = parseFloat(s.slice(4));
    if (Number.isFinite(v)) {
      return Math.max(
        PHYSICAL_CONSTANTS.MIN_LOG_SCALE,
        Math.min(PHYSICAL_CONSTANTS.MAX_LOG_SCALE, v)
      );
    }
  }

  const numUnitMatch = s.match(/^([+]?\d+(?:\.\d+)?(?:e[+-]?\d+(?:\.\d+)?)?)\s*([a-zA-ZμåÅ]+)?$/i);
  if (numUnitMatch) {
    const val = parseFloat(numUnitMatch[1]);
    const unitKey = (numUnitMatch[2] || 'm').toLowerCase();
    if (val > 0 && Number.isFinite(val)) {
      // AvoidparseFloat('1e-35') underflowing? In JS 1e-35 > Number.MIN_VALUE (5e-324), so Math.log10(1e-35) is exact!
      const unitOffset = unitMultipliers[unitKey];
      if (numUnitMatch[2] && unitOffset === undefined) return null;
      const logVal = Math.log10(val) + (unitOffset ?? 0);
      return Math.max(
        PHYSICAL_CONSTANTS.MIN_LOG_SCALE,
        Math.min(PHYSICAL_CONSTANTS.MAX_LOG_SCALE, logVal)
      );
    }
  }

  return null;
}
