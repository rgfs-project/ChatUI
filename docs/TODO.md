# Backlog

Not scheduled. Items here are ideas, not committed work.

- [ ] **Offline support for Kiwix files**
  - Read ZIM files with no internet access.
  - Make offline availability explicit.
  - Keep the Kiwix index separate from the chat database.
- [ ] **Auto compaction**
  - Rule: compaction never deletes the original messages. Compacted history keeps references back to them, and the originals stay retrievable.
  - Keep decisions, instructions and unresolved tasks.
  - Keep code and exact values; do not summarize them away.
- [ ] **`fetch_chat` tool** (one tool with an `operation` parameter)
  - `list_chats`: the last `x` chats; the model chooses `x`.
  - `get_summary`: stored title and snippet, plus a model-generated summary that is cached and regenerated when the chat changes substantially. Fetching never needs a model call just to list chats.
  - `get_messages`: the last `n` messages of a chat; the model chooses `n` (any positive integer) up to a configurable maximum.
