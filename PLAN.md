# GhostSpeak Translator — Final Implementation Plan

## Overview

Build a **single self-contained HTML file** (`ghostspeak.html`) with embedded CSS and JavaScript. No external dependencies, no CDN, fully offline-capable. The app translates English ↔ GhostSpeak using a fixed substitution table and an ordered grammar pipeline.

---

## Deliverable

| Item | Detail |
|------|--------|
| File | One HTML file with `<style>` and `<script>` inline |
| Runtime | Any modern browser, offline |
| UI | Dark theme, responsive, centered, monospace |

---

## UI Layout

```
┌─────────────────────────────────────────┐
│           GhostSpeak Translator          │
├─────────────────────────────────────────┤
│  [ Text input — English or GhostSpeak ]  │
│                                          │
│  [ Translate to GhostSpeak ]             │
│  [ Translate to English    ]             │
│  [ Copy to Clipboard       ]             │
│  [ Randomize Grammar ]  ← stretch goal   │
├─────────────────────────────────────────┤
│  [ Output textarea — read-only ]         │
└─────────────────────────────────────────┘
```

**Theme tokens:**
- Background: `#1a1a1a`
- Text / accents: `#00ffcc`
- Font: monospace (`Consolas`, `Courier New`, fallback)
- Max width ~720px, centered, padding on mobile

---

## Substitution Map

Case-insensitive on input; substitution output is lowercase unless the capitalization rule applies later.

| Letter | GhostSpeak | Letter | GhostSpeak |
|--------|------------|--------|------------|
| A | `4` | N | `/\/` |
| B | `8` | O | `0` |
| C | `(` | P | `\|*` |
| D | `\|)` | Q | `0_` |
| E | `3` | R | `\|2` |
| F | `\|=` | S | `5` |
| G | `6` | T | `7` |
| H | `#` | U | `\|_|` |
| I | `1` | V | `\/` |
| J | `_\|` | W | `\/\/` |
| K | `\|<` | X | `×` |
| L | `\|_` | Y | `` `/, `` |
| M | `/\/\` | Z | `2` |

**Reverse matching:** Sort all GhostSpeak tokens **longest first** before replacement (e.g. `/\/\` before `/\/`, `\|*`, `\|2`, `\|_`, `\|=` etc.) to avoid partial matches.

---

## Forward Pipeline (English → GhostSpeak)

Apply steps **in this exact order**:

### Step 0 — Normalize input
- Trim input; preserve sentence punctuation (`.`, `!`, `?`).
- Lowercase all letters for processing (original casing is discarded).

### Step 1 — Sentence segmentation
- Split text into sentences on `.`, `!`, `?` (keep delimiter attached or reattach after processing).
- If no sentence punctuation, treat entire input as one sentence.

### Step 2 — Word tokenization (per sentence)
- Split on whitespace; preserve punctuation attached to words (e.g. `hello,` → word `hello` + trailing `,`).

### Step 3 — Vowel doubling (per word)
- If a word starts with `a`, `e`, `i`, `o`, or `u`, **double that vowel** before substitution.
- Example: `apple` → `aapple`, `open` → `oopen`.

### Step 4 — Character substitution (per word)
- Map each letter through the substitution table.
- Leave digits, punctuation, and non-mapped characters unchanged.

### Step 5 — Word suffix
- Append literal lowercase `x` to every word (after substitution, not mapped through the table).

### Step 6 — Space replacement
- Join words with spaces, then replace **every space** with `~`.

### Step 7 — Sentence prefix
- Prepend `::` to the start of each sentence body.

### Step 8 — Digit reversal
- Find every contiguous run of digits `\d+` in the string and reverse it.
- Example: `123` → `321`, `007` → `700`.
- Apply to digit runs only, not to substituted symbols like `0` from letter O unless they form a contiguous digit run with neighbors.

### Step 9 — Third-character capitalization
- Walk the **entire output string** character by character (spaces, symbols, and letters all count toward position).
- At positions **3, 6, 9, 12…** (1-based), if the character is a letter (`a–z`), uppercase it.
- Non-letters at those positions stay unchanged but still advance the counter.

### Step 10 — Sentence suffix
- Append literal `z` at the end of each sentence (after the final word’s `x`, before any trailing punctuation if punctuation is kept outside the suffix — **decision: append `z` before sentence-ending punctuation**, e.g. `::...x z.`).

**Recommended punctuation handling:** Process sentence content without the closing `.!?`, apply rules, then reattach delimiter after `z`.

---

## Reverse Pipeline (GhostSpeak → English)

Apply in this order (inverse of forward, where reversible):

### Step 1 — Decapitalize
- Lowercase all alphabetic characters (capitalization rule is not reversed structurally).

### Step 2 — Strip sentence wrappers
- Remove leading `::` from each sentence.
- Remove trailing `z` from each sentence (before reattaching punctuation).

### Step 3 — Digit unreversal
- Reverse every contiguous digit run (same as forward — self-inverse).

### Step 4 — Space restoration
- Replace all `~` with spaces.

### Step 5 — Word suffix removal
- Remove trailing `x` from each word token.

### Step 6 — Reverse substitution
- Longest-match-first replacement using inverted map.
- GhostSpeak token → letter.

### Step 7 — Vowel undoubling (implicit, required for correctness)
- If a word begins with a **double vowel** (`aa`, `ee`, `ii`, `oo`, `uu`), collapse to a single vowel.
- Not listed in the original spec but necessary to recover original English (e.g. `aapple` → `apple`).

### Step 8 — Rejoin
- Join words with spaces; restore original sentence punctuation if preserved.

---

## JavaScript Architecture

```javascript
// ── CONFIG (easy to edit) ──
const SUBSTITUTION_MAP = { /* a→'4', ... */ };
const GRAMMAR = {
  wordSuffix: 'x',
  spaceChar: '~',
  sentencePrefix: '::',
  sentenceSuffix: 'z',
  vowels: 'aeiou',
  capEveryNth: 3,
};

// ── CORE FUNCTIONS ──
tokenizeSentences(text)
tokenizeWords(sentence)
doubleInitialVowel(word)
substituteForward(word)
substituteReverse(text)      // longest-match regex or scan
reverseDigitRuns(text)
capitalizeEveryThird(text)
decapitalize(text)
stripSentenceAffixes(text)
removeWordSuffixes(words)

translateToGhostSpeak(english)
translateToEnglish(ghostspeak)

// ── UI ──
copyToClipboard()
randomizeGrammar()           // stretch goal
```

Comments in code should mark each grammar rule block clearly so mappings and rules can be edited in one place.

---

## Edge Cases to Handle

| Case | Behavior |
|------|----------|
| Empty input | Show empty output or placeholder message |
| Multiple spaces | Collapse to single space before tokenization, or preserve — **collapse recommended** |
| Numbers in input | Reversed at step 8 (forward); unreversed on reverse |
| Punctuation | Keep attached to words or sentence delimiters; don’t substitute punctuation |
| `×` in output | Comes from letter X substitution; reverse map must handle it |
| Overlapping tokens on reverse | Always match longest GhostSpeak token first |
| Single sentence, no punctuation | Still gets `::` prefix and trailing `z` |
| Copy button | Use `navigator.clipboard.writeText`; fallback `textarea.select()` + `document.execCommand('copy')` |

---

## Stretch Goal: Randomize Grammar

One button mutates **grammar constants** (not the alphabet map), e.g.:

| Rule | Default | Random alternatives |
|------|---------|---------------------|
| Word suffix | `x` | `z`, `q`, `*` |
| Sentence prefix | `::` | `>>`, `<<`, `##` |
| Sentence suffix | `z` | `x`, `!`, `~` |
| Space char | `~` | `_`, `-`, `.` |
| Vowel doubling | on | on / off |
| Cap every Nth | 3 | 2, 4, 5 |

- Display current grammar settings in a small readout below the buttons.
- Reverse translation must use **current** grammar settings, not defaults.
- Store active grammar in a `GRAMMAR` object updated on randomize.

---

## Implementation Order

1. **Scaffold HTML** — structure, dark CSS, responsive layout  
2. **Substitution map** — forward + longest-first reverse  
3. **Forward pipeline** — steps 0–10 with unit-testable pure functions  
4. **Reverse pipeline** — mirror forward with vowel undoubling  
5. **Wire UI** — translate buttons, output textarea, input binding  
6. **Copy to clipboard** — with fallback  
7. **Manual test matrix** — short words, vowel-start words, numbers, multi-sentence, capitalization positions  
8. **Stretch: Randomize Grammar** — if time permits  
9. **Code comments** — config section at top of script  

---

## Test Examples

| English input | Expected behavior |
|---------------|-------------------|
| `hi` | Substitute → append `x` → `::` prefix → capitals at 3rd char → `z` suffix |
| `apple` | `aa` doubled → substitute → `...x` |
| `test 123` | Digit run `123` → `321` after other steps |
| `I am here.` | Two sentences or one with punctuation — verify `::` and `z` per sentence |

Manual verification checklist after build:
- [ ] Forward then reverse returns original English (modulo casing)
- [ ] Copy works in Chrome / Edge offline
- [ ] Mobile layout readable at 375px width
- [ ] No network requests in DevTools

---

## Out of Scope

- Server, build tools, npm, frameworks  
- External fonts or libraries  
- User accounts, history, or persistence (optional: `localStorage` for grammar randomization state)

---

This is the finalized plan derived from `plan.txt`, with pipeline ordering, reverse logic gaps filled (vowel undoubling, longest-match decoding, punctuation handling), and a concrete file structure ready to implement.

Should I go ahead and build `ghostspeak.html` from this plan?