import { describe, expect, it } from "vitest";
import {
  endTarget,
  isBelowFold,
  spacerAfterGrowth,
  spacerHeight,
} from "../../app/chat/transcript-scroll";

/**
 * The push-up model's arithmetic (INV-66, D-02). Kept out of the DOM so the
 * rule "content never moves under the reader" can be checked exactly.
 */
describe("transcript spacer (INV-66)", () => {
  it("fills a short conversation so its prompt can reach the top", () => {
    expect(spacerHeight({ viewportHeight: 800, turnHeight: 300 })).toBe(500);
  });

  it("clamps at zero for a conversation already taller than the viewport", () => {
    expect(spacerHeight({ viewportHeight: 800, turnHeight: 800 })).toBe(0);
    expect(spacerHeight({ viewportHeight: 800, turnHeight: 1_400 })).toBe(0);
  });

  it("shrinks by exactly the delta the reply grew", () => {
    const spacer = spacerHeight({ viewportHeight: 800, turnHeight: 300 });
    expect(spacerAfterGrowth(spacer, 120)).toBe(380);
    expect(spacerAfterGrowth(380, 380)).toBe(0);
  });

  it("never goes negative when the reply outgrows the viewport", () => {
    expect(spacerAfterGrowth(100, 250)).toBe(0);
    expect(spacerAfterGrowth(0, 40)).toBe(0);
  });
});

describe("jump to latest (INV-66)", () => {
  it("is offered only when text sits below the fold", () => {
    const shape = { scrollTop: 200, scrollHeight: 1_400, clientHeight: 800 };
    expect(isBelowFold(shape)).toBe(true);
    expect(isBelowFold({ ...shape, scrollTop: 600 })).toBe(false);
    expect(isBelowFold({ ...shape, scrollTop: 599 })).toBe(false);
  });

  it("never appears for the spacer's blank alone", () => {
    // The content ends at 1_000 and the spacer reserves the rest: nothing to see.
    const shape = { scrollTop: 200, scrollHeight: 1_400, clientHeight: 800 };
    expect(isBelowFold({ ...shape, scrollTop: 300 }, 400)).toBe(false);
    // A reply that genuinely runs past the fold still offers it.
    expect(isBelowFold({ ...shape, scrollTop: 300 }, 0)).toBe(true);
  });

  it("scrolls to the end of the conversation, never into the spacer's blank", () => {
    const shape = { scrollTop: 0, scrollHeight: 1_400, clientHeight: 800 };
    expect(endTarget(shape, 0)).toBe(600);
    expect(endTarget(shape, 400)).toBe(200);
    expect(endTarget({ ...shape, scrollHeight: 400 }, 200)).toBe(0);
  });
});
