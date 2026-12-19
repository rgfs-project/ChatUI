import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { reasoningHeading, thoughtLabel } from "../../app/chat/message";

/**
 * The reasoning summary is one of the two behaviours that decide how the app
 * feels (INV-65): "Thinking" while reasoning streams with no answer, then
 * "Thought for Ns" on the first answer token, with no animation at all when
 * the reader asked for reduced motion.
 */
describe("reasoning label (INV-65)", () => {
  it("reads Thinking while reasoning streams and no answer token has arrived", () => {
    expect(reasoningHeading({ hasAnswer: false, ms: null })).toEqual({
      text: "Thinking",
      thinking: true,
    });
    // A duration is not used before the answer starts: the sweep is the state.
    expect(reasoningHeading({ hasAnswer: false, ms: 12_000 })).toEqual({
      text: "Thinking",
      thinking: true,
    });
  });

  it("reads Thought for Ns, with the sweep stopped, on the first answer token", () => {
    expect(reasoningHeading({ hasAnswer: true, ms: 12_000 })).toEqual({
      text: "Thought for 12s",
      thinking: false,
    });
    expect(reasoningHeading({ hasAnswer: true, ms: 1_000 }).thinking).toBe(false);
  });

  it("derives the label from the elapsed time without inventing precision", () => {
    expect(thoughtLabel(null)).toBe("Thought");
    expect(thoughtLabel(400)).toBe("Thought for a moment");
    expect(thoughtLabel(1_400)).toBe("Thought for 1s");
    expect(thoughtLabel(59_600)).toBe("Thought for 1m 0s");
    expect(thoughtLabel(83_000)).toBe("Thought for 1m 23s");
  });

  it("is a pure function: the same state always gives the same label", () => {
    const state = { hasAnswer: true, ms: 7_300 };
    expect(reasoningHeading(state)).toEqual(reasoningHeading(state));
  });

  it("animates the sweep only when reduced motion is not requested (INV-65)", () => {
    const css = readFileSync(
      path.resolve(import.meta.dirname, "../../app/styles/chat.css"),
      "utf8",
    );
    const sweep = css.indexOf(".reasoning-label.is-thinking {");
    expect(sweep).toBeGreaterThan(-1);
    const guard = css.lastIndexOf("@media (prefers-reduced-motion: no-preference)", sweep);
    expect(guard).toBeGreaterThan(-1);
    // Between that guard and the rule, no media query closes or overrides it.
    expect(css.slice(guard, sweep)).not.toMatch(/prefers-reduced-motion: reduce/);
    // The explicit setting stops the sweep too, without hiding the label.
    expect(css).toMatch(
      /:root\[data-motion="reduce"\] \.reasoning-label\.is-thinking \{[^}]*animation: none/,
    );
  });
});
