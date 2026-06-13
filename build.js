import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { minify } from 'terser'

const root = dirname(fileURLToPath(import.meta.url))
const dist = join(root, 'dist')

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })

const jsFiles = [
  'background.js',
  'grid.js',
  'content-chatgpt.js',
  'content-claude.js',
  'content-gemini.js',
  'content-deepseek.js',
  'content-grok.js',
  'content-generic.js',
]

const terserOpts = {
  compress: {
    passes: 3,
    booleans: true,
    evaluate: true,
    sequences: true,
    unsafe: true,
  },
  mangle: {
    toplevel: true,
  },
  format: {
    comments: false,
  },
}

for (const file of jsFiles) {
  const code = readFileSync(join(root, file), 'utf-8')
  const result = await minify(code, terserOpts)
  if (result.error) throw result.error
  writeFileSync(join(dist, file), result.code)
}

const css = readFileSync(join(root, 'styles.css'), 'utf-8')
const minCss = css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/[\n\t]+/g, '')
  .replace(/\s*([{}:;,])\s*/g, '$1')
  .replace(/;\}/g, '}')
  .replace(/\s+/g, ' ')
  .trim()
writeFileSync(join(dist, 'styles.css'), minCss)

let html = readFileSync(join(root, 'grid.html'), 'utf-8')
html = html.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '')
html = html.replace(/\s{2,}/g, ' ')
html = html.replace(/>\s+</g, '><')
html = html.replace(/\s+/g, ' ').trim()
writeFileSync(join(dist, 'grid.html'), html)

for (const file of ['manifest.json', 'rules.json']) {
  const json = JSON.parse(readFileSync(join(root, file), 'utf-8'))
  writeFileSync(join(dist, file), JSON.stringify(json))
}

console.log('Build complete → dist/')
