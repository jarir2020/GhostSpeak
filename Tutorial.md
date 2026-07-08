# GhostSpeak Translator — Tutorial

GhostSpeak is a custom cipher language. This tool translates plain English into GhostSpeak and back again, entirely in your browser — no install, no internet required.

---

## Quick Start

1. Open `ghostspeak.html` in any modern browser (Chrome, Edge, Firefox, Safari).
2. Type English text in the **Input text** box.
3. Click **Translate to GhostSpeak**.
4. Read the result in the **Output** box.
5. Click **Copy to Clipboard** to copy the translation.

To decode GhostSpeak back to English, paste GhostSpeak into the input box and click **Translate to English**.

---

## Interface Overview

| Element | Purpose |
|---------|---------|
| **Input text** | Type or paste English or GhostSpeak here |
| **Translate to GhostSpeak** | Encodes English using the cipher rules |
| **Translate to English** | Decodes GhostSpeak back to plain text |
| **Copy to Clipboard** | Copies the output box contents |
| **Randomize Grammar** | Changes grammar rules (prefix, suffix, spacing, etc.) |
| **Active grammar** | Shows the current grammar settings in use |
| **Output** | Displays the translation result (read-only) |

---

## How GhostSpeak Works

GhostSpeak applies two layers of transformation:

### 1. Letter Substitution

Each English letter maps to a unique GhostSpeak symbol. Examples:

| Letter | GhostSpeak | Letter | GhostSpeak |
|--------|------------|--------|------------|
| A | `4` | H | `#` |
| E | `3` | O | `0` |
| I | `1` | S | `5` |
| L | `\|_` | T | `7` |

The full table is defined in `ghostspeak.html` under `SUBSTITUTION_MAP`. Input is case-insensitive; output letters are lowercased unless the capitalization rule applies.

### 2. Grammar Rules (applied in order)

When translating to GhostSpeak, these rules run in sequence:

1. **Vowel doubling** — Words starting with `a`, `e`, `i`, `o`, or `u` get that vowel doubled first (`apple` → `aapple`).
2. **Substitution** — Each letter is replaced with its GhostSpeak symbol.
3. **Word suffix** — Every word gets `x` appended (default).
4. **Space replacement** — Spaces become `~` (default).
5. **Sentence prefix** — Each sentence starts with `::` (default).
6. **Digit reversal** — Number sequences are reversed (`123` → `321`).
7. **Capitalization** — Every 3rd character position (counting all chars) gets its letter uppercased, if applicable.
8. **Sentence suffix** — Each sentence ends with `z` (default), placed before any `.`, `!`, or `?`.

---

## Examples

### Simple word

**English:** `hi`

**GhostSpeak:** `::#1xz`

Breakdown: `h` → `#`, `i` → `1`, word suffix `x`, prefix `::`, sentence suffix `z`.

### Vowel-start word

**English:** `open`

The leading `o` is doubled to `oo` before substitution.

### Sentence with punctuation

**English:** `Hello world.`

The period is preserved at the very end: `::...z.`

### Numbers

**English:** `test 123`

Number words are reversed twice during encoding: once at the word level, then again at the sentence level (along with any digit runs in the substituted text). In this example the final output contains `123`, not `321`.

When decoding, the tool reverses both steps automatically.

---

## Reverse Translation (GhostSpeak → English)

Paste GhostSpeak into the input box and click **Translate to English**. The tool:

1. Removes capitalization (not structurally reversed).
2. Strips the sentence prefix (`::`) and suffix (`z`).
3. Reverses digit runs.
4. Restores spaces from `~`.
5. Removes word-ending `x` from each word.
6. Decodes symbols back to letters (longest match first).
7. Collapses doubled initial vowels back to single vowels.

**Tip:** Use the same grammar settings for encoding and decoding. If you randomized grammar after translating, click **Randomize Grammar** until the active grammar matches, or refresh the page to reset defaults.

---

## Randomize Grammar

Click **Randomize Grammar** to evolve the language. This changes grammar rules only — the alphabet map stays the same.

| Setting | Default | Possible values |
|---------|---------|-----------------|
| Word suffix | `x` | `z`, `q`, `*` |
| Space character | `~` | `_`, `-`, `.` |
| Sentence prefix | `::` | `>>`, `<<`, `##` |
| Sentence suffix | `z` | `x`, `!`, `~` |
| Capitalize every N chars | `3` | `2`, `4`, `5` |
| Vowel doubling | on | on / off |

The **Active grammar** panel always shows what is currently in effect. Both forward and reverse translation use these settings.

---

## Tips

- **Offline use:** Save `ghostspeak.html` anywhere and open it locally. It has no external dependencies.
- **Multi-sentence text:** Separate sentences with `.`, `!`, or `?`. Each gets its own prefix and suffix.
- **Round-trip test:** Translate English → GhostSpeak, copy the output to input, then translate back to English to verify.
- **Modifying the cipher:** Open `ghostspeak.html` in a text editor. Edit `SUBSTITUTION_MAP` or `DEFAULT_GRAMMAR` at the top of the `<script>` block. Comments mark each section.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Reverse translation looks wrong | Check **Active grammar** matches what was used to encode |
| Copy button does nothing | Select the output text manually; some browsers block clipboard on local files |
| Empty output | Make sure the input box is not blank |
| Special characters unchanged | Only A–Z letters are substituted; punctuation passes through |

---

## File Reference

| File | Description |
|------|-------------|
| `ghostspeak.html` | The translator app (open this in a browser) |
| `PLAN.md` | Technical implementation plan |
| `Tutorial.md` | This guide |
