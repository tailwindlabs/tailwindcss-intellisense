import { tokenize, TokenType } from '@csstools/css-tokenizer'
import {
  isTokenNode,
  isSimpleBlockNode,
  parseListOfComponentValues,
} from '@csstools/css-parser-algorithms'
import type { TextDocument } from 'vscode-languageserver-textdocument'
import type { State, Settings } from '../util/state'
import { type SuggestCanonicalClassesDiagnostic, DiagnosticKind } from './types'
import { findClassListsInDocument, getClassNamesInClassList } from '../util/find'
import { getCssBlocks } from '../util/language-blocks'

export async function getSuggestCanonicalClassesDiagnostics(
  state: State,
  document: TextDocument,
  settings: Settings,
): Promise<SuggestCanonicalClassesDiagnostic[]> {
  if (!state.v4) return []
  if (!state.designSystem.canonicalizeCandidates) return []

  let severity = settings.tailwindCSS.lint.suggestCanonicalClasses
  if (severity === 'ignore') return []

  let diagnostics: SuggestCanonicalClassesDiagnostic[] = []

  let classLists = await findClassListsInDocument(state, document)

  let utilities: ReturnType<typeof getUtilityRanges>
  for (let classList of classLists) {
    let classNames = getClassNamesInClassList(classList, [])

    // NOTES:
    //
    // A planned enhancement to `canonicalizeCandidates` is to operate on class *lists* which would
    // allow `[font-size:0.875rem] [line-height:0.25rem]` to turn into a single `text-sm/3` class.
    //
    // To account for this future we process class names individually. At some future point we can
    // then take the list of individual classes and pass it in *again* to issue a diagnostic for the
    // class list as a whole.
    //
    // This may not allow you to see *which classes* got combined since the inputs/outputs map to
    // entire lists but this seems fine to do
    //
    // We'd probably want to only issue a class list diagnostic once there are no individual class
    // diagnostics in a given class list.

    for (let className of classNames) {
      let canonicalized = state.designSystem.canonicalizeCandidates([className.className], {
        rem: settings.tailwindCSS.rootFontSize,
      })[0]
      let isCanonical = canonicalized === className.className

      if (isCanonical) continue

      // Applying the enclosing utility would create a circular dependency.
      utilities ??= getUtilityRanges(state, document)
      if (utilities.size > 0 && canonicalized) {
        let name = canonicalized.split(':').pop().replace(/^!|!$/g, '')
        let offset = document.offsetAt(className.range.start)
        if (utilities.get(name)?.some(({ start, end }) => start <= offset && offset < end)) continue
      }

      diagnostics.push({
        code: DiagnosticKind.SuggestCanonicalClasses,
        source: 'tailwindcss',
        range: className.range,
        severity:
          severity === 'error'
            ? 1 /* DiagnosticSeverity.Error */
            : 2 /* DiagnosticSeverity.Warning */,
        message: `The class \`${className.className}\` can be written as \`${canonicalized}\``,
        suggestions: [canonicalized],
      })
    }
  }

  return diagnostics
}

function getUtilityRanges(state: State, document: TextDocument) {
  let ranges = new Map<string, { start: number; end: number }[]>()
  if (!document.getText().includes('@utility')) return ranges

  for (let block of getCssBlocks(state, document)) {
    let css = block.text
    if (!css.includes('@utility')) continue

    let offset = block.range ? document.offsetAt(block.range.start) : 0
    let nameStart: number | null = null
    for (let node of parseListOfComponentValues(tokenize({ css }))) {
      if (isTokenNode(node) && node.value[1] === '@utility') {
        nameStart = node.value[3] + 1
        continue
      }
      if (nameStart === null) continue
      if (!isSimpleBlockNode(node) || node.startToken[0] !== TokenType.OpenCurly) continue

      // A utility name can span multiple CSS tokens (e.g. `foo-1/2`).
      let name = css.slice(nameStart, node.startToken[2]).trim()
      nameStart = null
      if (!ranges.has(name)) ranges.set(name, [])
      ranges.get(name).push({
        start: offset + node.startToken[2],
        end: offset + (node.endToken[0] === TokenType.EOF ? css.length : node.endToken[2]),
      })
    }
  }
  return ranges
}
