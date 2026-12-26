// Restore the large third-party files before serving the editor.
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const assets = [
  ['opencv.js', 'node_modules/@techstark/opencv-js/dist/opencv.js', 'b873c8211421da7b9bf41ae157a923f05a46a0b8d3e5904c44c6f3ad6d39a1bd'],
  ['ort-wasm-simd-threaded.wasm', 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', '207d02be4591c156b0a98f024f3d58005b5b04c92274d759fb390338c63559ea'],
  ['model.onnx', 'https://media.githubusercontent.com/media/onnx/models/main/validated/vision/classification/mobilenet/model/mobilenetv2-7.onnx', 'c1c513582d56afceff8516c73804e484c81c6a830712ab6d682253f4a3cd042f']
]
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
for (const [name, source, expected] of assets) {
  const target = join('dist', name)
  const existing = await readFile(target).catch(() => null)
  if (existing && digest(existing) === expected) continue
  const bytes = source.startsWith('https://')
    ? execFileSync('curl', ['-fsSL', '--retry', '3', '--max-time', '120', source], { maxBuffer: 20000000 })
    : await readFile(source)
  if (digest(bytes) !== expected) throw new Error('Checksum mismatch for ' + name)
  await writeFile(target, bytes)
  console.log('Verified and installed ' + name)
}
