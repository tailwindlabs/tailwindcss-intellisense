import * as fs from 'node:fs/promises'
import { expect, test } from 'vitest'
import { DiagnosticTag } from 'vscode-languageserver'
import { withFixture } from '../common'
import { css, defineTest, json } from '../../src/testing'
import { createClient } from '../utils/client'

withFixture('basic', (c) => {
  function testFixture(fixture) {
    test(fixture, async () => {
      fixture = await fs.readFile(`tests/diagnostics/${fixture}.json`, 'utf8')

      let { code, expected, language = 'html' } = JSON.parse(fixture)

      let promise = new Promise((resolve) => {
        c.onNotification('textDocument/publishDiagnostics', ({ diagnostics }) => {
          resolve(diagnostics)
        })
      })

      let doc = await c.openDocument({ text: code, lang: language })
      let diagnostics = await promise

      expected = JSON.parse(JSON.stringify(expected).replaceAll('{{URI}}', doc.uri))

      expect(diagnostics).toEqual(expected)
    })
  }

  testFixture('css-conflict/simple')
  testFixture('css-conflict/variants-negative')
  testFixture('css-conflict/variants-positive')
  testFixture('css-conflict/jsx-concat-negative')
  testFixture('css-conflict/jsx-concat-positive')
  testFixture('css-conflict/css')
  testFixture('css-conflict/css-multi-rule')
  testFixture('css-conflict/css-multi-prop')
  testFixture('css-conflict/vue-style-lang-sass')
  testFixture('invalid-screen/simple')
  testFixture('invalid-theme/simple')
})

withFixture('v4/basic', (c) => {
  function testFixture(fixture) {
    test(fixture, async () => {
      fixture = await fs.readFile(`tests/diagnostics/${fixture}.json`, 'utf8')

      let { code, expected, language = 'html' } = JSON.parse(fixture)

      let promise = new Promise((resolve) => {
        c.onNotification('textDocument/publishDiagnostics', ({ diagnostics }) => {
          resolve(diagnostics)
        })
      })

      let doc = await c.openDocument({ text: code, lang: language })
      let diagnostics = await promise

      expected = JSON.parse(JSON.stringify(expected).replaceAll('{{URI}}', doc.uri))

      expect(diagnostics).toEqual(expected)
    })
  }

  function testInline(fixture, { code, expected, language = 'html' }) {
    test(fixture, async () => {
      let promise = new Promise((resolve) => {
        c.onNotification('textDocument/publishDiagnostics', ({ diagnostics }) => {
          resolve(diagnostics)
        })
      })

      let doc = await c.openDocument({ text: code, lang: language })
      let diagnostics = await promise

      expected = JSON.parse(JSON.stringify(expected).replaceAll('{{URI}}', doc.uri))

      expect(diagnostics).toEqual(expected)
    })
  }

  testFixture('css-conflict/simple')
  testFixture('css-conflict/variants-negative')
  testFixture('css-conflict/variants-positive')
  testFixture('css-conflict/jsx-concat-negative')
  testFixture('css-conflict/jsx-concat-positive')
  testFixture('css-conflict/vue-style-lang-sass')
  // testFixture('css-conflict/css')
  // testFixture('css-conflict/css-multi-rule')
  // testFixture('css-conflict/css-multi-prop')
  // testFixture('invalid-screen/simple')

  testInline('simple typos in theme keys (in key)', {
    code: '.test { color: theme(--color-red-901) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 36 } },
        severity: 1,
        message: "'--color-red-901' does not exist in your theme. Did you mean '--color-red-900'?",
        suggestions: ['--color-red-900'],
      },
    ],
  })

  testInline('simple typos in theme keys (in namespace)', {
    code: '.test { color: theme(--colors-red-901) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 37 } },
        severity: 1,
        message: "'--colors-red-901' does not exist in your theme. Did you mean '--color-red-900'?",
        suggestions: ['--color-red-900'],
      },
    ],
  })

  testInline('No similar theme key exists', {
    code: '.test { color: theme(--font-obliqueness-90) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 42 } },
        severity: 1,
        message: "'--font-obliqueness-90' does not exist in your theme.",
        suggestions: [],
      },
    ],
  })

  testInline('valid theme keys dont issue diagnostics', {
    code: '.test { color: theme(--color-red-900) }',
    language: 'css',
    expected: [],
  })

  testInline('types in legacy theme config paths', {
    code: '.test { color: theme(colors.red.901) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 35 } },
        severity: 1,
        message: "'colors.red.901' does not exist in your theme config.",
        suggestions: [],
      },
    ],
  })

  testInline('valid legacy theme config paths', {
    code: '.test { color: theme(colors.red.900) }',
    language: 'css',
    expected: [],
  })
})

withFixture('v4/with-prefix', (c) => {
  function testInline(fixture, { code, expected, language = 'html' }) {
    test(fixture, async () => {
      let promise = new Promise((resolve) => {
        c.onNotification('textDocument/publishDiagnostics', ({ diagnostics }) => {
          resolve(diagnostics)
        })
      })

      let doc = await c.openDocument({ text: code, lang: language })
      let diagnostics = await promise

      expected = JSON.parse(JSON.stringify(expected).replaceAll('{{URI}}', doc.uri))

      expect(diagnostics).toEqual(expected)
    })
  }

  // testFixture('css-conflict/simple')
  // testFixture('css-conflict/variants-negative')
  // testFixture('css-conflict/variants-positive')
  // testFixture('css-conflict/jsx-concat-negative')
  // testFixture('css-conflict/jsx-concat-positive')
  // testFixture('css-conflict/vue-style-lang-sass')

  // testFixture('css-conflict/css')
  // testFixture('css-conflict/css-multi-rule')
  // testFixture('css-conflict/css-multi-prop')
  // testFixture('invalid-screen/simple')

  testInline('simple typos in theme keys (in key)', {
    code: '.test { color: theme(--color-red-901) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 36 } },
        severity: 1,
        message: "'--color-red-901' does not exist in your theme. Did you mean '--color-red-900'?",
        suggestions: ['--color-red-900'],
      },
    ],
  })

  testInline('simple typos in theme keys (in namespace)', {
    code: '.test { color: theme(--colors-red-901) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 37 } },
        severity: 1,
        message: "'--colors-red-901' does not exist in your theme. Did you mean '--color-red-900'?",
        suggestions: ['--color-red-900'],
      },
    ],
  })

  testInline('No similar theme key exists', {
    code: '.test { color: theme(--font-obliqueness-90) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 42 } },
        severity: 1,
        message: "'--font-obliqueness-90' does not exist in your theme.",
        suggestions: [],
      },
    ],
  })

  testInline('valid theme keys dont issue diagnostics', {
    code: '.test { color: theme(--color-red-900) }',
    language: 'css',
    expected: [],
  })

  testInline('types in legacy theme config paths', {
    code: '.test { color: theme(colors.red.901) }',
    language: 'css',
    expected: [
      {
        code: 'invalidConfigPath',
        source: 'tailwindcss',
        range: { start: { line: 0, character: 21 }, end: { line: 0, character: 35 } },
        severity: 1,
        message: "'colors.red.901' does not exist in your theme config.",
        suggestions: [],
      },
    ],
  })

  testInline('valid legacy theme config paths', {
    code: '.test { color: theme(colors.red.900) }',
    language: 'css',
    expected: [],
  })
})

withFixture('v4/basic', (c) => {
  function testMatch(name, { code, expected, language = 'html' }) {
    test(name, async () => {
      let promise = new Promise((resolve) => {
        c.onNotification('textDocument/publishDiagnostics', ({ diagnostics }) => {
          resolve(diagnostics)
        })
      })

      let doc = await c.openDocument({ text: code, lang: language })
      let diagnostics = await promise

      expected = JSON.parse(JSON.stringify(expected).replaceAll('{{URI}}', doc.uri))

      expect(diagnostics).toMatchObject(expected)
    })
  }

  testMatch('conflicts show even when unknown classes are present', {
    code: `<div class="foo max-w-4xl max-w-6xl hover:underline">testing</div>`,
    expected: [
      {
        code: 'cssConflict',
        source: 'tailwindcss',
        message: "'max-w-4xl' applies the same CSS properties as 'max-w-6xl'.",
        className: {
          className: 'max-w-4xl',
          classList: {
            classList: 'foo max-w-4xl max-w-6xl hover:underline',
          },
        },
        otherClassNames: [
          {
            className: 'max-w-6xl',
            classList: {
              classList: 'foo max-w-4xl max-w-6xl hover:underline',
            },
          },
        ],
      },
      {
        code: 'cssConflict',
        source: 'tailwindcss',
        message: "'max-w-6xl' applies the same CSS properties as 'max-w-4xl'.",
        className: {
          className: 'max-w-6xl',
          classList: {
            classList: 'foo max-w-4xl max-w-6xl hover:underline',
          },
        },
        otherClassNames: [
          {
            className: 'max-w-4xl',
            classList: {
              classList: 'foo max-w-4xl max-w-6xl hover:underline',
            },
          },
        ],
      },
    ],
  })

  testMatch('Old Tailwind directives warn when used in a v4 project', {
    language: 'css',
    code: `
      @tailwind base;
      @tailwind preflight;
      @tailwind components;
      @tailwind screens;
      @tailwind variants;
    `,
    expected: [
      {
        code: 'invalidTailwindDirective',
        source: 'tailwindcss',
        message:
          "'@tailwind base' is no longer available in v4. Use '@import \"tailwindcss/preflight\"' instead.",
        suggestions: [],
        range: {
          start: { line: 1, character: 16 },
          end: { line: 1, character: 20 },
        },
        severity: 1,
      },
      {
        code: 'invalidTailwindDirective',
        source: 'tailwindcss',
        message:
          "'@tailwind preflight' is no longer available in v4. Use '@import \"tailwindcss/preflight\"' instead.",
        suggestions: [],
        range: {
          start: { line: 2, character: 16 },
          end: { line: 2, character: 25 },
        },
        severity: 1,
      },
      {
        code: 'invalidTailwindDirective',
        source: 'tailwindcss',
        message:
          "'@tailwind components' is no longer available in v4. Use '@tailwind utilities' instead.",
        suggestions: ['utilities'],
        range: {
          start: { line: 3, character: 16 },
          end: { line: 3, character: 26 },
        },
        severity: 1,
      },
      {
        code: 'invalidTailwindDirective',
        source: 'tailwindcss',
        message:
          "'@tailwind screens' is no longer available in v4. Use '@tailwind utilities' instead.",
        suggestions: ['utilities'],
        range: {
          start: { line: 4, character: 16 },
          end: { line: 4, character: 23 },
        },
        severity: 1,
      },
      {
        code: 'invalidTailwindDirective',
        source: 'tailwindcss',
        message:
          "'@tailwind variants' is no longer available in v4. Use '@tailwind utilities' instead.",
        suggestions: ['utilities'],
        range: {
          start: { line: 5, character: 16 },
          end: { line: 5, character: 24 },
        },
        severity: 1,
      },
    ],
  })

  testMatch('Defining custom variants with @variant warns in a v4 project', {
    language: 'css',
    code: `
      @variant hocus (&:hover, &:focus);
    `,
    expected: [
      {
        code: 'deprecatedAtRule',
        source: 'tailwindcss',
        message:
          '`@variant` is deprecated for defining custom variants. Use `@custom-variant` instead.',
        suggestions: ['@custom-variant'],
        range: {
          start: { line: 1, character: 6 },
          end: { line: 1, character: 14 },
        },
        severity: 2,
      },
    ],
  })

  testMatch('Using @variant does not warn in a v4 project', {
    language: 'css',
    code: `
      .foo {
        @variant hover {
          color: red;
        }

        @variant focus, disabled {
          color: green;
        }

        @variant hover:focus {
          color: blue;
        }
      }
    `,
    expected: [],
  })
})

defineTest({
  name: 'Shows warning when using blocklisted classes',
  fs: {
    'app.css': css`
      @import 'tailwindcss';
      @source not inline("{,hover:}flex");
    `,
  },
  prepare: async ({ root }) => ({ client: await createClient({ root }) }),
  handle: async ({ client }) => {
    let doc = await client.open({
      lang: 'html',
      text: '<div class="flex underline hover:flex">',
    })

    let diagnostics = await doc.diagnostics()

    expect(diagnostics).toEqual([
      {
        code: 'usedBlocklistedClass',
        source: 'tailwindcss',
        message: 'The class "flex" will not be generated as it has been blocklisted',
        range: {
          start: { line: 0, character: 12 },
          end: { line: 0, character: 16 },
        },
        severity: 2,
      },
      {
        code: 'usedBlocklistedClass',
        source: 'tailwindcss',
        message: 'The class "hover:flex" will not be generated as it has been blocklisted',
        range: {
          start: { line: 0, character: 27 },
          end: { line: 0, character: 37 },
        },
        severity: 2,
      },
    ])
  },
})

defineTest({
  name: 'Shows warning when using non-canonical classes',
  fs: {
    'app.css': css`
      @import 'tailwindcss';
    `,
  },
  prepare: async ({ root }) => ({
    client: await createClient({
      root,
      settings: {
        tailwindCSS: {
          lint: { suggestCanonicalClasses: 'warning' },
          rootFontSize: 16,
        },
      },
    }),
  }),
  handle: async ({ client }) => {
    let doc = await client.open({
      lang: 'html',
      text: '<div class="[@media_print]:flex [color:red]/50 mt-[16px]">',
    })

    let diagnostics = await doc.diagnostics()

    expect(diagnostics).toEqual([
      {
        code: 'suggestCanonicalClasses',
        source: 'tailwindcss',
        message: 'The class `[@media_print]:flex` can be written as `print:flex`',
        range: {
          start: { line: 0, character: 12 },
          end: { line: 0, character: 31 },
        },
        severity: 2,
        suggestions: ['print:flex'],
      },
      {
        code: 'suggestCanonicalClasses',
        source: 'tailwindcss',
        message: 'The class `[color:red]/50` can be written as `text-[red]/50`',
        range: {
          start: { line: 0, character: 32 },
          end: { line: 0, character: 46 },
        },
        severity: 2,
        suggestions: ['text-[red]/50'],
      },
      {
        code: 'suggestCanonicalClasses',
        source: 'tailwindcss',
        message: 'The class `mt-[16px]` can be written as `mt-4`',
        range: {
          start: { line: 0, character: 47 },
          end: { line: 0, character: 56 },
        },
        severity: 2,
        suggestions: ['mt-4'],
      },
    ])
  },
})

defineTest({
  name: 'Deprecated at-rules include deprecated tags when supported',
  fs: {
    'app.css': css`
      @import 'tailwindcss';
    `,
  },
  prepare: async ({ root }) => ({
    client: await createClient({
      root,
      capabilities(caps) {
        caps.textDocument.publishDiagnostics.tagSupport = {
          valueSet: [DiagnosticTag.Deprecated],
        }
      },
    }),
  }),
  handle: async ({ client }) => {
    let doc = await client.open({
      lang: 'css',
      text: '@variant hocus (&:hover);',
    })

    expect(await doc.diagnostics()).toMatchObject([
      {
        code: 'deprecatedAtRule',
        tags: [DiagnosticTag.Deprecated],
      },
    ])
  },
})

defineTest({
  name: 'Deprecated at-rules omit deprecated tags when unsupported',
  fs: {
    'app.css': css`
      @import 'tailwindcss';
    `,
  },
  prepare: async ({ root }) => ({ client: await createClient({ root }) }),
  handle: async ({ client }) => {
    let doc = await client.open({
      lang: 'css',
      text: '@variant hocus (&:hover);',
    })

    expect((await doc.diagnostics())[0]).not.toHaveProperty('tags')
  },
})

// https://github.com/tailwindlabs/tailwindcss-intellisense/issues/1600
defineTest({
  name: 'conflicts consider variants in flattened selectors (v4.3.3+)',
  fs: {
    'package.json': json`
      {
        "dependencies": {
          "tailwindcss": "4.3.3"
        }
      }
    `,
    'app.css': css`
      @import 'tailwindcss';
    `,
  },
  prepare: async ({ root }) => ({ client: await createClient({ root }) }),
  handle: async ({ client }) => {
    let doc = await client.open({
      lang: 'html',
      text: [
        '<div class="bg-white backdrop:bg-black/25">',
        '<div class="sm:bg-white sm:bg-black">',
        '<div class="bg-white sm:bg-black">',
      ].join('\n'),
    })

    let diagnostics = await doc.diagnostics()

    // `bg-white` and `backdrop:bg-black/25` target different elements so they
    // do not conflict. Neither do `bg-white` and `sm:bg-black`. However,
    // `sm:bg-white` and `sm:bg-black` do conflict with each other.
    expect(diagnostics).toMatchObject([
      {
        code: 'cssConflict',
        message: "'sm:bg-white' applies the same CSS properties as 'sm:bg-black'.",
        range: {
          start: { line: 1, character: 12 },
          end: { line: 1, character: 23 },
        },
      },
      {
        code: 'cssConflict',
        message: "'sm:bg-black' applies the same CSS properties as 'sm:bg-white'.",
        range: {
          start: { line: 1, character: 24 },
          end: { line: 1, character: 35 },
        },
      },
    ])
    expect(diagnostics).toHaveLength(2)
  },
})

// https://github.com/tailwindlabs/tailwindcss-intellisense/issues/1528
defineTest({
  name: 'Canonical class suggestions do not apply a utility to itself',
  fs: {
    'app.css': css`
      @import 'tailwindcss';
      @utility center-optical {
        @apply -mt-[4%];
      }
    `,
  },
  prepare: async ({ root }) => ({
    client: await createClient({
      root,
      settings: {
        tailwindCSS: {
          lint: { suggestCanonicalClasses: 'warning' },
        },
      },
    }),
  }),
  handle: async ({ client }) => {
    let doc = await client.open({
      lang: 'css',
      text: ['@utility center-optical { @apply -mt-[4%]; }', '.example { @apply -mt-[4%]; }'].join(
        '\n',
      ),
    })

    expect(await doc.diagnostics()).toMatchObject([
      {
        code: 'suggestCanonicalClasses',
        range: { start: { line: 1, character: 18 } },
        suggestions: ['center-optical'],
      },
    ])
  },
})
