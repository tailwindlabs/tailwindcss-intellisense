import * as fs from 'node:fs'
import { CachedInputFileSystem } from 'enhanced-resolve'

export function createFileSystem(cacheDuration: number) {
  return new CachedInputFileSystem(fs, cacheDuration)
}

export const CSS_RESOLVE_OPTIONS = {
  extensions: ['.css'],
  mainFields: ['style'],
  conditionNames: ['style'],

  // Given `foo/bar.css` try `./foo/bar.css` first before trying it as a module.
  preferRelative: true,
}
