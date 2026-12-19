import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The token layer is the whole visual language, so it is checked here rather
 * than by eye: contrast in both themes (INV-63), dividers lighter than control
 * borders, and flatness (INV-64) — no radius or shadow outside tokens.css.
 */
const APP = path.resolve(import.meta.dirname, "../../app");
const tokens = readFileSync(path.join(APP, "styles/tokens.css"), "utf8");
const themes = readFileSync(path.join(APP, "styles/themes.css"), "utf8");

/** `--name: value;` pairs of the first rule whose selector matches. */
function variables(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  expect(start, `selector ${selector} is missing`).toBeGreaterThan(-1);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  const body = css.slice(open + 1, close);
  const found: Record<string, string> = {};
  for (const [, name, value] of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (name && value) found[name] = value.trim();
  }
  return found;
}

const light = variables(tokens, ":root {");
const dark = variables(themes, ':root[data-theme="dark"] {');

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  const [high, low] = x > y ? [x, y] : [y, x];
  return (high + 0.05) / (low + 0.05);
}

const surface = (vars: Record<string, string>, name: string): string =>
  vars[name] ??
  (() => {
    throw new Error(`token ${name} is missing`);
  })();

describe.each([
  ["light", light],
  ["dark", dark],
])("tokens in the %s theme", (_theme, vars) => {
  it("every control border clears 3:1 against the surfaces it is drawn on (INV-63)", () => {
    const border = surface(vars, "--border-control");
    for (const background of ["--surface", "--page", "--surface-hover", "--surface-pressed"]) {
      expect(contrast(border, surface(vars, background))).toBeGreaterThanOrEqual(3);
    }
  });

  it("text tokens clear 4.5:1 on every surface they sit on (INV-63)", () => {
    for (const text of ["--text", "--text-secondary", "--text-muted"]) {
      for (const background of ["--surface", "--surface-inset", "--surface-hover", "--page"]) {
        expect(
          contrast(surface(vars, text), surface(vars, background)),
          `${text} on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast(surface(vars, "--accent"), surface(vars, "--surface"))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it("dividers and grid lines stay lighter than the control border they sit beside", () => {
    expect(contrast(surface(vars, "--border-divider"), surface(vars, "--surface"))).toBeLessThan(
      contrast(surface(vars, "--border-control"), surface(vars, "--surface")),
    );
  });

  it("declares no shadow token at all (INV-64)", () => {
    expect(Object.keys(vars).filter((name) => name.includes("shadow"))).toEqual([]);
  });
});

describe("flatness (INV-64)", () => {
  const files = readdirSync(APP, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".css"))
    .map((file) => path.join(APP, file))
    .filter((file) => statSync(file).isFile());

  it("no file outside tokens.css declares a radius or a shadow (INV-64)", () => {
    const offenders = files
      .filter((file) => path.basename(file) !== "tokens.css")
      .flatMap((file) => {
        const css = readFileSync(file, "utf8");
        return /border-radius\s*:|box-shadow\s*:/.test(css) ? [path.relative(APP, file)] : [];
      });
    expect(offenders).toEqual([]);
  });

  it("the one radius the app declares is zero", () => {
    expect(light["--chui-radius"]).toBe("0");
    const radius = readFileSync(path.join(APP, "styles/tokens.css"), "utf8");
    expect(radius).toMatch(/border-radius:\s*var\(--chui-radius\)/);
  });
});
