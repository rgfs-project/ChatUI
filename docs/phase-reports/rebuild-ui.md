# Rebuild: the interface, from the tokens up

The presentation layer was rebuilt from scratch to one visual language — flat and
square, white panels on a pale grey page, one blue accent, 1px hairlines, no
radius and no shadows — and two transcript mechanics were replaced as specified.
The product behaviour, the HTTP surface, the storage format and every security
control are unchanged.

## What is done

- **Token layer rewritten** (`app/styles/tokens.css`, `themes.css`): one type
  scale, one 4px space scale, one geometry set, one light palette, one dark
  swap. `--chui-radius: 0` is the only radius in the app and the only
  `border-radius` declaration; no shadow token exists. One accent (blue) in both
  themes; the appearance cookie still parses, and every accent resolves to blue.
- **Every style file rewritten** for the new language: base primitives (button,
  icon button, text field, link button), shell (sidebar, rows, header, drawer),
  chat (transcript, prompt block, reasoning, composer, attachments), markdown
  (tables, code, math), overlays (menus, dialogs, toasts, Settings,
  Administration, memory, import), pages (auth, status, error), phone, and the
  feature sheets (search, source panel, viewer, interactive blocks, Library,
  Profile).
- **Interaction states are rules, not taste:** rest = surface + 1px control
  border; hover = one surface step; pressed = two; focus = 2px accent outline
  with a 2px offset in both themes; selected = accent tint + accent border + a
  2px leading bar; disabled = muted text and a dashed border.
- **Layout per the brief:** header with the wordmark on the left and the chat
  title on the right; sidebar with New chat, Library, Projects → New project,
  Recents and the account row; a user prompt as a bordered tinted block (never a
  bubble); reply actions as square icon buttons; the disclaimer under the
  composer ("ChatUI can make mistakes. Check important info."); the composer
  placeholder "Ask anything".
- **Reasoning label (D-03):** "Thinking" with a text-only sweep while reasoning
  streams, then "Thought for Ns" on the first answer token, collapsing the block
  if it was open; the state machine is `reasoningHeading`, unit tested, and the
  animation lives inside a `prefers-reduced-motion: no-preference` guard.
- **Transcript scrolling (D-02):** the push-up model replaced pinned auto-scroll.
  Sending puts the prompt at the top, a spacer absorbs the reply's growth by
  exactly its delta, the view never follows the stream, and "Jump to latest" is
  the only control that moves it. The arithmetic is a DOM-free module with its
  own tests; `scroll-intent.ts` is gone.
- **Two small retirements** that follow from "one accent, zero radius": the
  accent picker and the profile photo shape picker. Stored values still parse.
- **Gates added:** `tests/client/tokens-contrast.test.ts` (INV-63 contrast from
  the token files, INV-64 flatness), `tests/client/reasoning-label.test.ts`
  (INV-65), `tests/client/transcript-scroll.test.ts` (INV-66). The browser
  measurement reference (`tests/e2e/measurements.json`) was re-measured for the
  new tokens, and axe passes in both themes on every page and overlay.

## Gates

| Gate           | Result                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format:check` | clean                                                                                                                                                                                                                                                         |
| `lint`         | clean                                                                                                                                                                                                                                                         |
| `typecheck`    | clean                                                                                                                                                                                                                                                         |
| `test`         | 576 passed (48 files)                                                                                                                                                                                                                                         |
| `build`        | clean; chat 250,785 B gz JS / 10,168 B gz CSS, within budget                                                                                                                                                                                                  |
| `verify`       | 87/87 checks                                                                                                                                                                                                                                                  |
| `test:e2e`     | whole suite green (a11y, measurements, chat-ui, mobile, polish, admin, library, memory, projects, rendering, resilience, routing, security, settings, source-artifacts, streaming, temporary, ui-blocks, primitives, preview, portability, perf, reliability) |

## What is not done, and why

- **Thumbs up/down on replies.** The brief lists them beside copy. The feedback
  endpoint was removed from this codebase earlier, so the buttons would write
  nowhere: adding them means designing storage, an API and an admin view, which
  is a feature, not a repaint. Deliberately not faked.
- **`error.ts` and route documents were restyled**; their copy was left as it
  was, since it already matches the copy inventory.
- **No second colour was invented** for success states: the accent and text
  carry them, which is the cost of one accent.

## Decisions recorded

`ARCHITECTURE.md` → "The rebuild: flat and square, and the two transcript
mechanics" (D-06, D-02, D-03), the extended "Deviations" list, and the new
invariant rows INV-63 to INV-66. The design system and copy inventory live in
[docs/design/visual-language.md](../design/visual-language.md).
