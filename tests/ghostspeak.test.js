const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { loadEngine, HTML_PATH, INDEX_PATH } = require('./load-engine');
const PRESET_DEFINITIONS = loadEngine().GRAMMAR_PRESETS;

describe('GhostSpeak translator', () => {
  let engine;

  beforeEach(() => {
    engine = loadEngine();
    engine.resetGrammar();
  });

  describe('forward translation', () => {
    it('encodes a simple word with prefix and suffix', () => {
      assert.equal(engine.translateToGhostSpeak('hi'), '::#1xz');
    });

    it('encodes uppercase letters with bracket tokens', () => {
      assert.equal(engine.translateToGhostSpeak('Hi'), '::[#]1xz');
    });

    it('doubles an initial vowel before substitution', () => {
      const encoded = engine.translateToGhostSpeak('apple');
      assert.ok(encoded.startsWith('::44|*|*|_3'));
      assert.ok(encoded.endsWith('z'));
    });

    it('preserves commas attached to words', () => {
      const encoded = engine.translateToGhostSpeak('hello world,');
      assert.match(encoded, /\)x,/);
      assert.match(encoded, /^::#3\|_\|_0x~/);
    });

    it('handles multi-sentence input', () => {
      const encoded = engine.translateToGhostSpeak('Hello world. How are you?');
      assert.equal(encoded.split(' ').length, 2);
      assert.ok(encoded.includes('. '));
      assert.ok(encoded.endsWith('?'));
    });
  });

  describe('reverse translation', () => {
    it('decodes a simple encoded word', () => {
      assert.equal(engine.translateToEnglish('::#1xz'), 'hi');
    });

    it('decodes bracket tokens as uppercase letters', () => {
      const encoded = engine.translateToGhostSpeak('Hi');
      assert.equal(engine.translateToEnglish(encoded), 'Hi');
    });

    it('decodes words followed by commas', () => {
      const encoded = engine.translateToGhostSpeak('hello world,');
      assert.equal(engine.translateToEnglish(encoded), 'hello world,');
    });

    it('decodes "is" instead of treating it as digits', () => {
      const encoded = engine.translateToGhostSpeak('this is fine.');
      const decoded = engine.translateToEnglish(encoded);
      assert.equal(decoded, 'this is fine.');
    });

    it('decodes a long phrase with names and punctuation', () => {
      const english = 'hello world, this is jarir ahmed.';
      const encoded = engine.translateToGhostSpeak(english);
      assert.equal(engine.translateToEnglish(encoded), english);
    });
  });

  describe('case preservation', () => {
    it('distinguishes Hello from hello', () => {
      const helloLower = engine.translateToGhostSpeak('hello');
      const helloTitle = engine.translateToGhostSpeak('Hello');
      assert.notEqual(helloLower, helloTitle);
      assert.equal(engine.translateToEnglish(helloLower), 'hello');
      assert.equal(engine.translateToEnglish(helloTitle), 'Hello');
    });

    it('round-trips mixed-case sentences exactly', () => {
      const english = 'Hello World, this Is Jarir Ahmed.';
      const encoded = engine.translateToGhostSpeak(english);
      assert.equal(engine.translateToEnglish(encoded), english);
    });

    it('preserves an all-caps word', () => {
      const english = 'HTTP works';
      assert.equal(
        engine.translateToEnglish(engine.translateToGhostSpeak(english)),
        english
      );
    });
  });

  describe('round-trip', () => {
    const cases = [
      'hi',
      'Hi',
      'hello',
      'Hello',
      'apple',
      'Apple',
      'open',
      'I am here.',
      'I Am Here.',
      'test 123',
      'Hello world. How are you?',
      'hello world, this is jarir ahmed.',
      'Hello World, This Is Jarir Ahmed.',
      'world,',
      'is',
      'a',
      '123',
      '007 bond'
    ];

    for (const text of cases) {
      it(`restores "${text}"`, () => {
        const encoded = engine.translateToGhostSpeak(text);
        const decoded = engine.translateToEnglish(encoded);
        assert.equal(decoded, text);
      });
    }
  });

  describe('edge cases', () => {
    it('returns empty output for empty input', () => {
      assert.equal(engine.translateToGhostSpeak(''), '');
      assert.equal(engine.translateToEnglish(''), '');
    });

    it('collapses extra whitespace', () => {
      const encoded = engine.translateToGhostSpeak('  hello   world  ');
      assert.equal(engine.translateToEnglish(encoded), 'hello world');
    });

    it('reverses numeric words while preserving substituted letter words', () => {
      const encoded = engine.translateToGhostSpeak('test 123');
      assert.match(encoded, /123/);
      assert.equal(engine.translateToEnglish(encoded), 'test 123');
    });

    it('decodes hello from ambiguous pipe tokens', () => {
      const encoded = engine.translateToGhostSpeak('hello');
      assert.equal(engine.translateToEnglish(encoded), 'hello');
    });

    it('decodes ahmed with slash/backslash m token', () => {
      const encoded = engine.translateToGhostSpeak('ahmed');
      const body = encoded.replace(/^::/, '').replace(/z$/, '');
      assert.equal(engine.substituteReverse(engine.stripWordSuffix(body)), 'aahmed');
      assert.equal(engine.translateToEnglish(encoded), 'ahmed');
    });

    it('decodes uppercase Ahmed separately from ahmed', () => {
      const lower = engine.translateToGhostSpeak('ahmed');
      const title = engine.translateToGhostSpeak('Ahmed');
      assert.notEqual(lower, title);
      assert.equal(engine.translateToEnglish(title), 'Ahmed');
    });
  });

  describe('custom grammar', () => {
    it('round-trips with alternate grammar settings', () => {
      engine.setGrammar({
        wordSuffix: 'q',
        spaceChar: '-',
        sentencePrefix: '>>',
        sentenceSuffix: '!',
        vowelDoubling: false
      });

      const english = 'Open Door.';
      const encoded = engine.translateToGhostSpeak(english);
      assert.ok(encoded.startsWith('>>'));
      assert.ok(encoded.endsWith('!.'));
      assert.equal(engine.translateToEnglish(encoded), english);
    });

    it('does not split on grammar suffix before a period', () => {
      engine.applyGrammarPreset('pulse');

      const english = 'Hi there.';
      const encoded = engine.translateToGhostSpeak(english);
      assert.ok(encoded.endsWith('!.'));
      assert.equal(engine.translateToEnglish(encoded), english);
    });

    it('does not treat pulse grammar suffix as English punctuation', () => {
      engine.applyGrammarPreset('pulse');

      assert.equal(engine.translateToEnglish(engine.translateToGhostSpeak('hi')), 'hi');
      assert.equal(
        engine.translateToEnglish(engine.translateToGhostSpeak('Wow!')),
        'Wow!'
      );
    });
  });

  describe('grammar presets', () => {
    const presetInputs = [
      'hi',
      'Hi',
      'hello',
      'Hello',
      'apple',
      'Apple',
      'open',
      'I',
      'I am here.',
      'I Am Here.',
      'test 123',
      'hello world,',
      'Hello world. How are you?',
      'hello world, this is jarir ahmed.',
      'Hello World, This Is Jarir Ahmed.',
      'HTTP works',
      'ahmed',
      'Ahmed',
      '007 bond',
      'is',
      'world,'
    ];

    it('defines multiple named presets', () => {
      assert.ok(engine.GRAMMAR_PRESETS.length >= 9);
      assert.ok(engine.GRAMMAR_PRESETS.some((preset) => preset.id === 'classic'));
      assert.ok(engine.GRAMMAR_PRESETS.some((preset) => preset.id === 'whisper'));
      assert.ok(engine.GRAMMAR_PRESETS.some((preset) => preset.id === 'leet'));
    });

    for (const preset of PRESET_DEFINITIONS) {
      if (preset.mode === 'leet') continue;

      const { id, grammar } = preset;
      describe(`preset: ${id}`, () => {
        beforeEach(() => {
          engine.applyGrammarPreset(id);
        });

        it('applies the expected grammar settings', () => {
          assert.equal(engine.GRAMMAR.sentencePrefix, grammar.sentencePrefix);
          assert.equal(engine.GRAMMAR.sentenceSuffix, grammar.sentenceSuffix);
          assert.equal(engine.GRAMMAR.wordSuffix, grammar.wordSuffix);
          assert.equal(engine.GRAMMAR.spaceChar, grammar.spaceChar);
          assert.equal(engine.GRAMMAR.vowelDoubling, grammar.vowelDoubling);
        });

        for (const english of presetInputs) {
          it(`round-trips "${english}"`, () => {
            const encoded = engine.translateToGhostSpeak(english);
            assert.ok(encoded.length > 0, 'forward output should not be empty');
            assert.ok(
              encoded.startsWith(grammar.sentencePrefix),
              `expected prefix ${grammar.sentencePrefix}`
            );

            const decoded = engine.translateToEnglish(encoded);
            assert.equal(decoded, english);
          });
        }
      });
    }

    it('switches presets via applyGrammarPreset', () => {
      engine.applyGrammarPreset('whisper');
      assert.equal(engine.GRAMMAR.sentencePrefix, '>>');
      assert.equal(engine.GRAMMAR.vowelDoubling, false);

      engine.applyGrammarPreset('classic');
      assert.equal(engine.GRAMMAR.sentencePrefix, '::');
      assert.equal(engine.GRAMMAR.vowelDoubling, true);
    });
  });

  describe('leetspeak', () => {
    const cases = [
      ['hello', '#3110'],
      ['elite', '31!73'],
      ['test', '7357'],
      ['cool', '(001'],
      ['hacker', '#4(k3r'],
      ['leet', '1337']
    ];

    for (const [english, leet] of cases) {
      it(`encodes "${english}" as "${leet}"`, () => {
        assert.equal(engine.translateToLeet(english), leet);
      });

      it(`decodes "${leet}" as "${english}"`, () => {
        assert.equal(engine.translateFromLeet(leet), english);
      });

      it(`round-trips "${english}"`, () => {
        assert.equal(
          engine.translateFromLeet(engine.translateToLeet(english)),
          english
        );
      });
    }

    it('decodes common alternate symbols', () => {
      assert.equal(engine.translateFromLeet('#@(k3r'), 'hacker');
      assert.equal(engine.translateFromLeet('$up3r'), 'super');
    });

    it('preserves spaces and punctuation', () => {
      const english = 'hello, world!';
      assert.equal(engine.translateFromLeet(engine.translateToLeet(english)), english);
    });

    it('round-trips a large leet article quickly', () => {
      const article = Array.from({ length: 500 }, () => 'hello world.').join(' ');
      const start = performance.now();
      const encoded = engine.translateToLeet(article);
      const decoded = engine.translateFromLeet(encoded);
      const elapsed = performance.now() - start;

      assert.equal(decoded, article);
      assert.ok(elapsed < 1000, `expected leet article under 1s, took ${elapsed.toFixed(0)}ms`);
    });

    it('uses leet preset for forward and reverse routing', () => {
      engine.applyGrammarPreset('leet');
      assert.equal(engine.isLeetMode(), true);
      assert.equal(engine.translateForward('hello'), engine.translateToLeet('hello'));
      assert.equal(engine.translateReverse('#3110'), 'hello');

      engine.applyGrammarPreset('classic');
      assert.equal(engine.isLeetMode(), false);
      assert.equal(engine.translateForward('hi'), engine.translateToGhostSpeak('hi'));
    });
  });

  describe('html parity', () => {
    it('keeps index.html in sync with ghostspeak.html', () => {
      assert.equal(
        fs.readFileSync(INDEX_PATH, 'utf8'),
        fs.readFileSync(HTML_PATH, 'utf8'),
        'index.html and ghostspeak.html must match'
      );
    });
  });

  describe('performance', () => {
    it('round-trips a large article within a reasonable time', () => {
      engine.applyGrammarPreset('classic');

      const sentence = 'Hello world, this is GhostSpeak testing performance.';
      const article = Array.from({ length: 200 }, () => sentence).join(' ');

      const start = performance.now();
      const encoded = engine.translateToGhostSpeak(article);
      const decoded = engine.translateToEnglish(encoded);
      const elapsed = performance.now() - start;

      assert.equal(decoded, article);
      assert.ok(elapsed < 5000, `expected large article under 5s, took ${elapsed.toFixed(0)}ms`);
    });
  });
});
