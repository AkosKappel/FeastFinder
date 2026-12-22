export type UnitSystem = 'original' | 'metric' | 'us';

type Kind = 'volume' | 'mass';
interface Unit {
  kind: Kind;
  system: 'metric' | 'us';
  /** Millilitres or grams in one unit. */
  base: number;
}

// Measures are free text, so only "<amount> <unit> [anything else]" is converted.
const UNITS: [RegExp, Unit][] = [
  [/^(?:cups?|c)$/i, { kind: 'volume', system: 'us', base: 240 }],
  [/^(?:tablespoons?|tbsp?s?|tbls?p?s?)$/i, { kind: 'volume', system: 'us', base: 15 }],
  [/^(?:teaspoons?|tsps?)$/i, { kind: 'volume', system: 'us', base: 5 }],
  [/^(?:fl\.?\s?oz|fluid ounces?)$/i, { kind: 'volume', system: 'us', base: 29.57 }],
  [/^(?:pints?|pt)$/i, { kind: 'volume', system: 'us', base: 473 }],
  [/^(?:quarts?|qt)$/i, { kind: 'volume', system: 'us', base: 946 }],
  [/^(?:oz|ounces?)$/i, { kind: 'mass', system: 'us', base: 28.35 }],
  [/^(?:lbs?|pounds?)$/i, { kind: 'mass', system: 'us', base: 453.6 }],
  [/^(?:ml|millilit(?:re|er)s?)$/i, { kind: 'volume', system: 'metric', base: 1 }],
  [/^(?:cl|centilit(?:re|er)s?)$/i, { kind: 'volume', system: 'metric', base: 10 }],
  [/^(?:dl|decilit(?:re|er)s?)$/i, { kind: 'volume', system: 'metric', base: 100 }],
  [/^(?:l|lit(?:re|er)s?)$/i, { kind: 'volume', system: 'metric', base: 1000 }],
  [/^(?:g|grams?|gr|grammes?)$/i, { kind: 'mass', system: 'metric', base: 1 }],
  [/^(?:kg|kilos?|kilograms?)$/i, { kind: 'mass', system: 'metric', base: 1000 }],
];

const VULGAR: Record<string, number> = {
  '⅛': 1 / 8,
  '⅙': 1 / 6,
  '¼': 1 / 4,
  '⅓': 1 / 3,
  '⅜': 3 / 8,
  '½': 1 / 2,
  '⅝': 5 / 8,
  '⅔': 2 / 3,
  '¾': 3 / 4,
  '⅞': 7 / 8,
};
const SYMBOL = `[${Object.keys(VULGAR).join('')}]`;
// "1 1/2", "1-1/2", "1/2", "1 ½", "1-½", "1.5", "½"
const AMOUNT = String.raw`\d+(?:\s+|\s*-\s*)\d+\/\d+|\d+\/\d+|\d+\s*-\s*${SYMBOL}|\d+(?:[.,]\d+)?(?:\s*${SYMBOL})?|${SYMBOL}`;
const MEASURE = new RegExp(
  String.raw`^\s*(${AMOUNT})\s*([a-z]+(?:\.?\s?oz)?|fluid ounces?)\.?(?=\s|$|[,(/])(.*)$`,
  'i',
);

const unitOf = (text: string) => UNITS.find(([pattern]) => pattern.test(text.trim()))?.[1];

const parseAmount = (text: string) => {
  const value = text
    .trim()
    .replace(',', '.')
    .replace(/\s*-\s*/, ' ');
  const mixed = value.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = value.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const symbol = value.slice(-1);
  if (symbol in VULGAR) return Number(value.slice(0, -1) || 0) + VULGAR[symbol]!;
  return Number(value);
};

const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

// Kitchen fractions for US measures: 1 ½ cups, ¾ tsp.
const FRACTION_SYMBOLS: [number, string][] = [
  [0, ''],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [1, ''],
];
const formatFraction = (value: number) => {
  const whole = Math.floor(value);
  const [fraction, symbol] = FRACTION_SYMBOLS.reduce((best, candidate) =>
    Math.abs(value - whole - candidate[0]) < Math.abs(value - whole - best[0]) ? candidate : best,
  );
  const wholePart = whole + (fraction === 1 ? 1 : 0);
  if (!wholePart) return symbol || decimal.format(value);
  return symbol ? `${wholePart} ${symbol}` : String(wholePart);
};

// Like formatFraction, but never rounds away part of an amount: 7/8 stays ⅞ and 1.1 stays 1.1.
const plain = new Intl.NumberFormat('en', { maximumFractionDigits: 2, useGrouping: false });
const formatExact = (value: number) => {
  const whole = Math.floor(value + 0.02);
  const rest = value - whole;
  if (whole && rest < 0.02) return String(whole);
  const symbol = Object.keys(VULGAR).find(key => Math.abs(rest - VULGAR[key]!) < 0.02);
  if (!symbol) return plain.format(value);
  return whole ? `${whole} ${symbol}` : symbol;
};

const roundMetric = (value: number) => {
  if (value < 15) return Math.round(value * 2) / 2;
  if (value < 100) return Math.round(value);
  return Math.round(value / 5) * 5;
};

const toMetric = (kind: Kind, amount: number) => {
  if (kind === 'volume') return amount >= 1000 ? `${decimal.format(amount / 1000)} l` : `${roundMetric(amount)} ml`;
  return amount >= 1000 ? `${decimal.format(amount / 1000)} kg` : `${roundMetric(amount)} g`;
};

const toUs = (kind: Kind, amount: number, format = formatFraction) => {
  if (kind === 'mass') {
    if (amount >= 453.6) return `${format(amount / 453.6)} lb`;
    const ounces = amount / 28.35;
    return `${ounces >= 4 ? Math.round(ounces) : format(ounces)} oz`;
  }
  if (amount < 15) return `${format(amount / 5)} tsp`;
  if (amount < 60) return `${format(amount / 15)} tbsp`;
  const cups = amount / 240;
  // 5 tbsp reads better than 0.31 cup.
  if (cups < 1 && format(cups).includes('.')) return `${format(amount / 15)} tbsp`;
  return `${format(cups)} ${cups > 1.1 ? 'cups' : 'cup'}`;
};

/** Converts a measure such as "3/4 cup" or "500g" to metric or US units; anything else is returned as written. */
export const convertMeasure = (measure: string, system: UnitSystem) => {
  if (system === 'original') return measure;
  const match = measure.match(MEASURE);
  if (!match) return measure;

  const unit = unitOf(match[2]!);
  const amount = parseAmount(match[1]!);
  if (!unit || unit.system === system || !Number.isFinite(amount) || amount <= 0) return measure;
  // Spoons are used in metric kitchens too.
  if (system === 'metric' && unit.kind === 'volume' && unit.base <= 15) return measure;

  const rest = match[3]!;
  // "175g/6oz" already gives both, and half of "1 lb 8 oz" must not be converted alone.
  if (/^\s*[/\d]/.test(rest)) return measure;
  const converted = (system === 'metric' ? toMetric : toUs)(unit.kind, amount * unit.base);
  return `${converted}${rest}`.trim();
};

export const SCALES = [0.5, 1, 2, 3] as const;

const LEADING = new RegExp(
  // The second number of a range ("2-3 tbsp"), but not of "1 – 14-ounce can".
  String.raw`^\s*(${AMOUNT})(?:(\s*[-–]\s*|\s+to\s+)(${AMOUNT})(?!\s*[-–\d]))?(.*)$`,
  'i',
);
const DUAL = new RegExp(String.raw`^(\s*[a-z]+\.?\s*\/\s*)(${AMOUNT})(\s*[a-z. ]+)$`, 'i');
// A second quantity after the first: "1 lb 8 oz", "3 rashers (100g)".
const SECOND_QUANTITY =
  /\d\s*[-–]?\s*(?:oz|ounces?|g|grams?|kg|ml|millilit(?:re|er)s?|l|lit(?:re|er)s?|lbs?|pounds?|cups?|tbsp|tsp|tablespoons?|teaspoons?|fl)\b/i;
const COUNTED =
  /^(\s*(?:cup|tablespoon|teaspoon|pint|quart|pound|ounce|clove|slice|can|tin|stick|sprig|head|packet|bag|bulb|knob|jar|pot|tub|strip|handful|bunch|pinch|dash))(?:e?s)?\b/i;
/** Puts the unit a measure starts with in singular or plural: "bunch chopped" → "bunches chopped". */
const countUnit = (text: string, amount: number) =>
  text.replace(COUNTED, (_, unit: string) => (amount > 1 ? `${unit}${/[cs]h$/i.test(unit) ? 'es' : 's'}` : unit));

const formatScaled = (value: number, following: string) => {
  const unit = unitOf(following.match(/^\s*([a-z]+)/i)?.[1] ?? '');
  return unit?.system === 'metric' ? plain.format(value) : formatExact(value);
};

/**
 * Multiplies a measure for a bigger or smaller batch. Measures without a number ("Pinch") stay as they
 * are; ones that cannot be multiplied safely say so ("Juice of 1 × 2").
 */
export const scaleMeasure = (measure: string, factor: number) => {
  if (factor === 1 || !new RegExp(String.raw`\d|${SYMBOL}`).test(measure)) return measure;
  const unscaled = `${measure} × ${formatExact(factor)}`;

  const match = measure.match(LEADING);
  if (!match) return unscaled;
  const [, first, separator, second, rest] = match as unknown as [string, string, string?, string?, string?];
  const scaled = (amount: string, following: string) => formatScaled(parseAmount(amount) * factor, following);
  const tail = rest ?? '';

  const dual = tail.match(DUAL);
  if (dual) return `${scaled(first, tail)}${dual[1]}${scaled(dual[2]!, dual[3]!)}${dual[3]}`;
  // "2 x 400g tins": more tins, not bigger ones.
  if (SECOND_QUANTITY.test(tail) && !/^\s*x\s*\d/i.test(tail)) return unscaled;

  const largest = parseAmount(second ?? first) * factor;
  const unit = countUnit(tail, largest);
  return `${scaled(first, tail)}${second ? `${separator}${scaled(second, tail)}` : ''}${unit}`;
};

/** An ingredient a recipe lists twice has its measures joined, e.g. "50g + 100g". */
export const MEASURE_JOINER = ' + ';

export const convertMeasures = (measure: string, system: UnitSystem) =>
  measure
    .split(MEASURE_JOINER)
    .map(part => convertMeasure(part, system))
    .join(MEASURE_JOINER);

const PREPARATION =
  /\b(?:finely|roughly|thinly|freshly|coarsely|chopped|sliced|diced|minced|crushed|grated|peeled|beaten|melted|and|of)\b|[,.]/gi;

interface Total {
  kind: Kind | 'count';
  amount: number;
  system: 'metric' | 'us';
  /** Only spoons so far, which stay spoons in a metric kitchen. */
  spoons: boolean;
  label: string;
}

const formatTotal = ({ kind, amount, system, spoons, label }: Total, preferred: UnitSystem) => {
  if (kind === 'count') return `${formatExact(amount)} ${countUnit(label, amount)}`.trim();
  const shown = preferred === 'original' ? system : preferred;
  return shown === 'us' || (spoons && kind === 'volume') ? toUs(kind, amount, formatExact) : toMetric(kind, amount);
};

/**
 * Adds up measures of one ingredient: weights with weights, volumes with volumes and counts of the same
 * thing. What cannot be added ("Pinch", or cups with grams) stays a separate entry.
 */
export const sumMeasures = (measures: string[], system: UnitSystem = 'original') => {
  const totals = new Map<string, Total | string>();
  const add = (key: string, next: Total) => {
    const total = totals.get(key);
    if (typeof total !== 'object') return totals.set(key, next);
    total.amount += next.amount;
    total.spoons &&= next.spoons;
  };

  for (const measure of measures.flatMap(text => text.split(MEASURE_JOINER)).filter(text => text.trim())) {
    const match = measure.match(MEASURE);
    const unit = match && unitOf(match[2]!);
    // "175g/6oz" and "2 tbsp (30ml)" give one amount twice; "1 lb 8 oz" does not.
    if (match && unit && (!/\d/.test(match[3]!) || /^\s*[/(]/.test(match[3]!))) {
      const { kind, system: written, base } = unit;
      const amount = parseAmount(match[1]!) * base;
      add(kind, { kind, amount, system: written, spoons: written === 'us' && base <= 15, label: '' });
      continue;
    }
    const count = measure.match(new RegExp(String.raw`^\s*(${AMOUNT})(\D*)$`));
    if (count && !unit && !/^\s*[-–/]/.test(count[2]!)) {
      const label = count[2]!.replace(PREPARATION, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
      const key = countUnit(label, 1);
      add(`count ${key}`, {
        kind: 'count',
        amount: parseAmount(count[1]!),
        system: 'metric',
        spoons: false,
        label: key,
      });
      continue;
    }
    // Two pinches are one line, but "Juice of 1" twice is two lemons.
    const suffix = /\d/.test(measure) ? totals.size : '';
    totals.set(`text ${measure.trim().toLowerCase()} ${suffix}`, convertMeasure(measure.trim(), system));
  }
  return [...totals.values()].map(total => (typeof total === 'string' ? total : formatTotal(total, system)));
};
