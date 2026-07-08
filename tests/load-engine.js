const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HTML_PATH = path.join(__dirname, '..', 'ghostspeak.html');
const INDEX_PATH = path.join(__dirname, '..', 'index.html');

function loadEngine() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const match = html.match(/<script>([\s\S]*)<\/script>/);
  if (!match) {
    throw new Error('Could not extract script from ghostspeak.html');
  }

  const sandbox = {
    document: {
      getElementById: () => ({
        addEventListener: () => {},
        value: '',
        textContent: '',
        innerHTML: '',
        removeAttribute: () => {},
        setAttribute: () => {},
        select: () => {}
      }),
      querySelectorAll: () => []
    },
    navigator: { clipboard: { writeText: async () => {} } },
    setTimeout: () => {}
  };

  vm.createContext(sandbox);
  vm.runInContext(
    match[1]
      .replace('updateGrammarReadout();', '')
      + `
      function resetGrammar() {
        applyGrammarPreset('classic');
      }

      function setGrammar(partial) {
        GRAMMAR = { ...GRAMMAR, ...partial };
        activePresetId = 'custom';
      }

      function exportEngine() {
        return {
          translateToGhostSpeak,
          translateToEnglish,
          translateToLeet,
          translateFromLeet,
          translateForward,
          translateReverse,
          isLeetMode,
          resetGrammar,
          setGrammar,
          applyGrammarPreset,
          get GRAMMAR() { return GRAMMAR; },
          get activePresetId() { return activePresetId; },
          DEFAULT_GRAMMAR,
          GRAMMAR_PRESETS,
          LEET_MAP,
          substituteForward,
          substituteReverse,
          reverseDigitRuns,
          processWordReverse,
          stripWordSuffix
        };
      }
    `,
    sandbox
  );

  return sandbox.exportEngine();
}

module.exports = { loadEngine, HTML_PATH, INDEX_PATH };
