import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/**
 * The push-up model for the transcript (D-02).
 *
 * Sending a message puts that prompt at the top of the viewport and leaves a
 * spacer under the current turn, so a short conversation can still scroll its
 * prompt to the top. As the reply grows by δ the spacer shrinks by δ and
 * nothing else moves: the view never follows the stream, so text never slides
 * under the reader mid-sentence. "Jump to latest" is the only thing that moves
 * the view on its own request.
 *
 * The arithmetic lives here, away from the DOM, so it can be tested directly.
 */

export interface TurnSizes {
  /** Height of the scroll viewport. */
  viewportHeight: number;
  /** Height of the current turn: its prompt and the reply under it. */
  turnHeight: number;
}

/** The space under the current turn: what lets its prompt reach the top. */
export function spacerHeight({ viewportHeight, turnHeight }: TurnSizes): number {
  return Math.max(0, viewportHeight - turnHeight);
}

/** The reply grew by delta px: the spacer gives back exactly that, never below zero. */
export function spacerAfterGrowth(current: number, delta: number): number {
  return Math.max(0, current - delta);
}

export interface ScrollShape {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

/**
 * New text is off screen: that is exactly when "Jump to latest" appears. The
 * spacer's reserved blank does not count as text.
 */
export function isBelowFold(
  { scrollTop, scrollHeight, clientHeight }: ScrollShape,
  spacer = 0,
): boolean {
  return scrollHeight - spacer - clientHeight - scrollTop > 1;
}

/**
 * Where the end of the conversation is, ignoring the spacer: the blank the
 * spacer reserves is not content, so "latest" never means "blank space".
 */
export function endTarget({ scrollHeight, clientHeight }: ScrollShape, spacer: number): number {
  return Math.max(0, scrollHeight - spacer - clientHeight);
}

const USER_TURN = '[data-testid="message-user"]';

function userTurns(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(USER_TURN));
}

/** Height of the last turn: its prompt plus every sibling up to the spacer. */
function lastTurnHeight(content: HTMLElement, spacer: HTMLElement): number {
  const prompt = userTurns(content).at(-1);
  const gap = Number.parseFloat(getComputedStyle(content).rowGap) || 0;
  let height = 0;
  let blocks = 0;
  for (
    let node: Element | null = prompt ?? null;
    node && node !== spacer;
    node = node.nextElementSibling
  ) {
    height += node.getBoundingClientRect().height;
    blocks += 1;
  }
  if (blocks === 0)
    return Math.max(0, content.getBoundingClientRect().height - spacer.offsetHeight);
  // The gaps between the turn's own blocks are part of the turn.
  return height + Math.max(0, blocks - 1) * gap;
}

/** Where the scroller must sit for `el` to rest just under the header. */
function promptTarget(scroller: HTMLElement, el: HTMLElement): number | null {
  if (!el.isConnected) return null;
  const header = Number.parseFloat(
    getComputedStyle(scroller).getPropertyValue("--bar-height").trim(),
  );
  const top =
    el.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top +
    scroller.scrollTop -
    (Number.isFinite(header) ? header : 0);
  return Math.max(0, top);
}

function reducedMotion(): boolean {
  return (
    document.documentElement.getAttribute("data-motion") === "reduce" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function useTranscriptScroll(resetKey: string): {
  scrollerRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  spacerRef: RefObject<HTMLDivElement | null>;
  /** New text sits below the fold, so the jump control is offered. */
  belowFold: boolean;
  /** Put the newest prompt at the top of the viewport (a send, a regenerate). */
  revealTurn: () => void;
  /** Scroll to the end of the conversation and stop offering the jump control. */
  jumpToLatest: () => void;
} {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const spacerRef = useRef<HTMLDivElement | null>(null);
  const [belowFold, setBelowFold] = useState(false);
  const keyRef = useRef<string | null>(null);
  const seenTurns = useRef<number | null>(null);
  /**
   * The prompt the reader just sent stays at the top while the layout settles
   * around it (a stored message gains its time separator a beat after the
   * optimistic one disappears). Corrections stop as soon as the reader scrolls
   * or the short window closes, so the view never fights the reader.
   */
  const hold = useRef<{ until: number } | null>(null);

  const spacerNow = useCallback((): number => spacerRef.current?.offsetHeight ?? 0, []);

  const scrollTo = useCallback((top: number, smooth = true) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const behavior = smooth && !reducedMotion() ? "smooth" : "auto";
    // Environments without smooth scrolling (a test DOM) still move the view.
    if (typeof scroller.scrollTo === "function") scroller.scrollTo({ top, behavior });
    else scroller.scrollTop = top;
  }, []);

  const syncSpacer = useCallback(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    const spacer = spacerRef.current;
    if (!scroller || !content || !spacer) return;
    const height = spacerHeight({
      viewportHeight: scroller.clientHeight,
      turnHeight: lastTurnHeight(content, spacer),
    });
    // Writing the height resizes the content the observer watches: only write
    // when the number actually changed, so the observer settles in one step.
    if (Math.abs(height - spacer.offsetHeight) > 0.5) {
      spacer.style.height = `${String(height)}px`;
    }
  }, []);

  const holdPromptAtTop = useCallback(() => {
    const held = hold.current;
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!held || !scroller || !content) return;
    // The optimistic prompt becomes the stored one: resolve the turn again
    // rather than holding a node that is about to be replaced.
    const prompt = userTurns(content).at(-1);
    if (!prompt || performance.now() > held.until) {
      hold.current = null;
      return;
    }
    const target = promptTarget(scroller, prompt);
    if (target !== null && Math.abs(scroller.scrollTop - target) > 1) {
      scroller.scrollTop = target;
    }
  }, []);

  const syncBelowFold = useCallback(() => {
    const scroller = scrollerRef.current;
    if (scroller) setBelowFold(isBelowFold(scroller, spacerNow()));
  }, [spacerNow]);

  const jumpToLatest = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scrollTo(endTarget(scroller, spacerNow()));
    setBelowFold(false);
  }, [scrollTo, spacerNow]);

  const revealTurn = useCallback(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    syncSpacer();
    const prompt = userTurns(content).at(-1);
    if (!prompt) return;
    const top = promptTarget(scroller, prompt);
    if (top === null) return;
    // One deliberate jump: a smooth scroll to the top would be aborted by the
    // spacer shrinking under every new token, leaving the prompt part-way.
    scrollTo(top, false);
    hold.current = { until: performance.now() + 1_500 };
    syncBelowFold();
  }, [scrollTo, syncBelowFold, syncSpacer]);

  // Opening a conversation shows its latest message; a new prompt is pushed to
  // the top. Nothing else moves the viewport.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    const count = userTurns(content).length;
    if (keyRef.current !== resetKey || seenTurns.current === null) {
      keyRef.current = resetKey;
      seenTurns.current = count;
      syncSpacer();
      const target = endTarget(scroller, spacerNow());
      scroller.scrollTop = target;
      syncBelowFold();
      return;
    }
    if (count > seenTurns.current) {
      seenTurns.current = count;
      revealTurn();
      return;
    }
    seenTurns.current = count;
    syncSpacer();
    syncBelowFold();
  });

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content || typeof ResizeObserver === "undefined") return;
    const update = () => {
      syncSpacer();
      holdPromptAtTop();
      syncBelowFold();
    };
    const observer = new ResizeObserver(update);
    observer.observe(content);
    observer.observe(scroller);
    update();
    return () => {
      observer.disconnect();
    };
  }, [resetKey, holdPromptAtTop, syncSpacer, syncBelowFold]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const onScroll = () => {
      syncBelowFold();
    };
    // Any input that scrolls is the reader taking over: stop holding.
    const release = () => {
      hold.current = null;
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("wheel", release, { passive: true });
    scroller.addEventListener("touchmove", release, { passive: true });
    scroller.addEventListener("pointerdown", release, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("wheel", release);
      scroller.removeEventListener("touchmove", release);
      scroller.removeEventListener("pointerdown", release);
    };
  }, [syncBelowFold]);

  return { scrollerRef, contentRef, spacerRef, belowFold, revealTurn, jumpToLatest };
}
