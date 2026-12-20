import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");

const tokens = new Map<string, { light: string; dark: string }>();
for (const m of css.matchAll(/--([\w-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi)) {
  tokens.set(m[1]!, { light: m[2]!, dark: m[3]! });
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const TEXT = 4.5;
const UI = 3;

const pairs: [fg: string, bg: string, min: number][] = [
  ["fg", "bg", TEXT],
  ["fg", "surface", TEXT],
  ["muted", "bg", TEXT],
  ["muted", "surface", TEXT],
  ["primary", "bg", TEXT],
  ["primary", "surface", TEXT],
  ["danger", "bg", TEXT],
  ["danger", "surface", TEXT],
  ["on-primary", "primary", TEXT],
  ["on-primary", "primary-hover", TEXT],
  ["on-danger", "danger", TEXT],
  ["on-danger", "danger-hover", TEXT],
  ["info-fg", "info-bg", TEXT],
  ["success-fg", "success-bg", TEXT],
  ["warning-fg", "warning-bg", TEXT],
  ["danger-fg", "danger-bg", TEXT],
  ["fg", "info-bg", TEXT],
  ["fg", "success-bg", TEXT],
  ["fg", "warning-bg", TEXT],
  ["fg", "danger-bg", TEXT],
  ["border-strong", "bg", UI],
  ["border-strong", "surface", UI],
  ["focus", "bg", UI],
  ["focus", "surface", UI],
];

describe("tasarım token'ları", () => {
  it("her renk token'ı iki temada tanımlı", () => {
    for (const name of new Set(pairs.flatMap(([a, b]) => [a, b]))) {
      expect(tokens.has(name), `--${name} eksik`).toBe(true);
    }
  });

  for (const theme of ["light", "dark"] as const) {
    it.each(pairs)(`${theme}: %s / %s ≥ %d:1`, (fg, bg, min) => {
      const ratio = contrast(tokens.get(fg)![theme], tokens.get(bg)![theme]);
      expect(ratio, `${fg} / ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
    });
  }
});
