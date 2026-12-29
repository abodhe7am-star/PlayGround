import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const source = resolve(root, 'public')
const output = resolve(root, 'dist')
const html = await readFile(resolve(source, 'index.html'), 'utf8')
if (!html.includes('<canvas') && !html.includes('WebGLRenderer')) {
  throw new Error('The static entry point does not appear to render the game.')
}
await mkdir(output, { recursive: true })
await cp(source, output, { recursive: true, force: true })
// Avoid a noisy same-origin favicon 404 during browser validation.
await writeFile(resolve(output, 'favicon.ico'), Buffer.from(
  'AAABAAEAAQEAAAEAIABoBAAAFgAAACgAAAABAAAAAgAAAAEAIAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP///wAAAAAA',
  'base64'
))
console.log(`Built static app: ${output}`)
