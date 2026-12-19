# The visual language

One page of record for the flat and square interface: the tokens, every
component with its variants and states, the accessibility notes that go with
them, and the copy that fills the empty, error and confirmation surfaces.
`app/styles/tokens.css` is the source of truth for values; this file explains
what they are for. Gated by INV-63 (contrast) and INV-64 (flatness) in
`tests/client/tokens-contrast.test.ts`, and by the axe and measurement audits in
`tests/e2e/`.

## Shape of the system

| Layer    | File                                 | Holds                                                             |
| -------- | ------------------------------------ | ----------------------------------------------------------------- |
| Values   | `app/styles/tokens.css`              | Type, space, geometry, colour (light), motion, `--chui-radius: 0` |
| Themes   | `app/styles/themes.css`              | Dark palette, interface size, code size, reduced motion           |
| Base     | `app/styles/base.css`                | Reset, focus ring, button/icon button/field/link primitives       |
| Shell    | `app/styles/shell.css`               | Sidebar, rows, header, pages, drawer                              |
| Chat     | `app/styles/chat.css`                | Transcript, prompt, reply, reasoning, composer, attachments       |
| Markdown | `app/styles/markdown.css`            | Reply typography, code, tables, math, syntax colours              |
| Overlays | `app/styles/overlays.css`            | Menus, dialogs, toasts, Settings, Administration, memory, import  |
| Pages    | `app/styles/pages.css`               | Sign-in, registration, status, error documents                    |
| Phone    | `app/styles/phone.css`               | Device layout, sheets, 44px touch areas                           |
| Feature  | `app/chat/*.css`, `app/routes/*.css` | Search, source panel, viewer, blocks, Library, Profile            |

There is exactly one value of each kind: one accent (blue), one radius (0), one
border width (1px), one focus treatment, one shadow policy (none), one icon
family (Lucide, stroke width 1.5–2 by size, never mixed with a hand-drawn glyph).

## Tokens

**Type** — `--text-body 16/24`, `--text-message 16/26`, `--text-ui 14/20`,
`--text-label 14/18`, `--text-sm 13/18`, `--text-sub 12/16`, `--text-brand 17/22`,
`--text-title 18/26`, `--text-heading 22/30`, `--text-greeting 26/34`,
`--text-code 12/20`, `--text-inline-code 14/18`. Weights: 400, 500, 600. The
system font stack only; no webfont is ever requested (asserted in
`tests/e2e/polish.spec.ts`).

**Space** — a 4px scale, `--space-1` (4) through `--space-8` (64). Components use
the scale, never a bare pixel value.

**Geometry** — `--border-width 1`, `--focus-ring 2`, `--focus-offset 2`,
`--control-height 32`, `--control-height-lg 40`, `--icon-button 32`,
`--action-button 30`, `--row-height 34`, `--sidebar-width 276`,
`--bar-height 56`, `--thread-width 768`, `--selected-bar 2`,
`--chui-radius 0`.

**Colour (light / dark)**

| Token                  | Light     | Dark      | Used for                                |
| ---------------------- | --------- | --------- | --------------------------------------- |
| `--page`               | `#f2f4f5` | `#0e1012` | The page behind the panels              |
| `--surface`            | `#ffffff` | `#15181b` | Panels, sidebar, composer, dialogs      |
| `--surface-hover`      | `#f5f7f8` | `#1b1f23` | Hover fill (one step)                   |
| `--surface-pressed`    | `#e9edf0` | `#21262b` | Pressed fill (two steps)                |
| `--surface-inset`      | `#f7f8fa` | `#111417` | Code, callouts, viewer stage            |
| `--surface-overlay`    | `#ffffff` | `#191d21` | Menus and dialogs above the page        |
| `--border-control`     | `#7d858d` | `#6b747e` | Every control border (≥3:1, INV-63)     |
| `--border-divider`     | `#e3e7ea` | `#262b31` | Hairlines, grid lines (lighter, INV-63) |
| `--border-strong`      | `#14181c` | `#f0f2f4` | Stop button, toast fill                 |
| `--text`               | `#14181c` | `#f0f2f4` | Body text                               |
| `--text-secondary`     | `#566069` | `#a7b0b8` | Supporting text                         |
| `--text-muted`         | `#626b74` | `#8a939b` | Metadata, labels, placeholders (≥4.5:1) |
| `--accent`             | `#1a5fd0` | `#6ea0f5` | Focus, selection, send, links           |
| `--accent-tint`        | `#eaf1fd` | `#16233a` | Selected rows, prompt block, chips      |
| `--accent-tint-strong` | `#c9dcf9` | `#22395a` | Prompt border, search marks             |
| `--danger`             | `#a8201a` | `#f2837c` | Destructive text and borders            |

**Motion** — `--motion 120ms`, `--motion-slow 200ms`, linear easing; every
duration collapses to `0s` under `prefers-reduced-motion` and under the explicit
"Reduce motion" setting. The only looping animation is the reasoning sweep and
the streaming caret.

## Components

Each row is a component, its variants, its states and what makes it accessible.

| Component        | Variants                                      | States                                                         | Accessibility notes                                                                                                                 |
| ---------------- | --------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Button           | default, `-primary`, `-danger`                | rest, hover, pressed, focus, disabled                          | 40px high; disabled uses muted text **and** a dashed border, never colour alone                                                     |
| Icon button      | default, pressed (`aria-pressed`), on-accent  | rest, hover, pressed, focus, disabled                          | 32px square; glyph carries 4.5:1; border and fill arrive on hover/press/focus                                                       |
| Text field       | input, textarea, select (`native-select`)     | rest, focus (frame outline), disabled, placeholder             | 40px high; label is a real `<label>`; phone font-size is 16px so iOS never zooms                                                    |
| Sidebar row      | plain, active (`aria-current`), folding label | rest, hover, pressed, focus, selected, collapsed               | Selected = accent tint + accent border + 2px leading bar; rows are 34px, 44px on phones                                             |
| Conversation row | plain, active, pinned                         | rest, hover, selected, menu open, overflow menu on hover/focus | Title truncates with a mask; the overflow menu is revealed for pointer and always reachable by keyboard; `Unreadable` flag in words |
| Header           | chat, page                                    | —                                                              | Wordmark left, title right, one hairline; the title is an `<h1>`; the phone header drops the title                                  |
| Prompt block     | user, pending, unknown, editing               | rest, pending (dotted border), error (danger, dashed)          | A tinted block with a 1px border, never a bubble; the editor keeps Escape to cancel                                                 |
| Reply            | stored, live                                  | streaming (caret), complete, stopped, failed, timed out        | Live region announces start and end only; the caret is a pseudo-element                                                             |
| Reasoning        | thinking, answered                            | collapsed, open, sweeping                                      | Sweep is text-only, stops under reduced motion, never shifts layout                                                                 |
| Message actions  | user (hover/focus), reply (always)            | rest, hover, pressed, focus                                    | Square icon buttons; the whole row reveals on `:focus-within` for keyboard readers                                                  |
| Composer         | single row, multiline, with files             | empty, ready, uploading, stop, provider down                   | The frame shows focus; Enter sends, Shift+Enter breaks, IME never sends mid-composition                                             |
| Attachment chip  | uploading, ready, error                       | rest, hover, retry, remove                                     | Progress is a native `<progress>`; the remove button answers 44px on phones                                                         |
| Suggestion row   | default, back                                 | rest, hover, pressed                                           | Fills the composer only; 52px rows with a divider                                                                                   |
| Menu             | default, model, account, bottom sheet (phone) | open, highlighted, disabled, dangerous                         | Radix dropdown: roving focus, typeahead, Escape, focus returns to the trigger                                                       |
| Dialog           | confirm, form, full-window (Settings)         | open, busy, error                                              | Radix dialog: labelled title, focus trapped, Escape closes, focus returns to the opener                                             |
| Toast            | default, error                                | shown, dismissed                                               | Polite live region; the close button is inside the toast                                                                            |
| Table            | admin, Library, markdown                      | rest, header, row                                              | Header cells use `th`; hairlines are decorative, never the only column separator                                                    |
| Switch           | on, off                                       | rest, focus, disabled                                          | Square track with a 16px block; `role="switch"` with a label                                                                        |
| Viewer           | image (phase 11)                              | loading, zoomed, missing, unsupported                          | Labelled by file name with the position in the set; Escape restores focus                                                           |

## Copy inventory

Every user-visible string states the situation and the next step, in the present
tense, without exclamation marks.

| Surface              | Copy                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Composer placeholder | "Ask anything"                                                                                                                               |
| Composer disclaimer  | "ChatUI can make mistakes. Check important info."                                                                                            |
| Draft greeting       | "Where should we begin?", "What's on your mind today?", "Ready when you are.", "What are we working on?" — one per day, chosen on the server |
| Empty Recents        | "No chats yet."                                                                                                                              |
| Recents loading      | "Loading chats…"                                                                                                                             |
| Recents failed       | "Chats could not be loaded."                                                                                                                 |
| Empty Library        | "No files yet. Upload files here, or attach them to a message."                                                                              |
| Library usage        | "0 B of 1.0 GB used"                                                                                                                         |
| Model list empty     | "No models are available. An admin needs to add a model server."                                                                             |
| Model server down    | "The model servers can't be reached right now."                                                                                              |
| Capability mismatch  | "This model can't view images. Choose a model with vision."                                                                                  |
| Streaming status     | "Waiting for the model…", "Generating…", then "Stopped", "Failed", "Timed out"                                                               |
| Reply announcements  | "Assistant is responding", "Response complete / stopped / failed / timed out / interrupted"                                                  |
| Chat not found       | "This conversation does not exist." / "It may have been deleted, or the link may be wrong."                                                  |
| Chat malformed       | "This conversation can't be opened." / "Its file is malformed. It can be deleted, but not opened or changed."                                |
| Temporary chat intro | "This chat won't appear in your history, search or Library, won't use or update your memories, and is deleted when you leave it."            |
| Delete confirmation  | "Delete **<name>**?" with the entity name and a danger-styled confirm                                                                        |
| Copy / save / export | "Chat copied as text.", "Copied", "Could not copy the chat"                                                                                  |
| Dictation notice     | "Dictation uses your browser's speech recognition, which may send audio to its vendor."                                                      |
| Too many files       | "A message can carry up to 10 files."                                                                                                        |
| Error document       | "Something went wrong" / "An unexpected error occurred. Please try again."                                                                   |
| Not found document   | "Page not found" / "The page you requested does not exist."                                                                                  |

## Accessibility notes

- **Focus** is always visible: a 2px accent outline offset 2px, in both themes,
  including on rows, menu items (`outline-offset: -2px`) and the composer frame.
  A pointer-opened menu returns focus quietly (`[data-quiet-focus]`).
- **Contrast** is asserted from the token files (INV-63) and by axe in both
  themes on chat, Library, Profile, every Settings section, Administration,
  menus, slash menu, search, rename, confirm, source panel and viewer.
- **Keyboard** covers everything: skip link, sidebar rows, the overflow menus,
  the `/` menu (arrow keys, Enter, Escape), the command palette, dialogs
  (trapped, Escape, focus restored) and the transcript (`Ctrl/⌘+A` selects the
  conversation only).
- **Motion**: no transition, animation or smooth scroll survives
  `prefers-reduced-motion` or the explicit setting; the reasoning label keeps its
  text and loses only the sweep.
- **Touch**: every control answers 44×44 on phones; 32px visuals sit in 44px tap
  areas, and the phone gaps (12px) keep those areas from overlapping.
- **Screen readers**: one polite live region for streaming, `aria-current` on the
  open chat, `aria-pressed` on toggles, `aria-busy` on a live reply, dialogs
  labelled by their title and the viewer labelled by file name and position.

## Known limits

- The design has no elevation, so a surface must be separated by a border; a
  panel placed on the same surface as the page would be invisible.
- One accent means a second semantic colour does not exist: warnings borrow
  `--danger`, and "success" is expressed with the accent or with text.
- The push-up transcript reserves blank space under a short conversation by
  design (D-02); it is the price of never moving text under the reader.
