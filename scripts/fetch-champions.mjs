#!/usr/bin/env node
// Regenerate src/data/champions.json from Riot Data Dragon.
// Usage: curl -s <ddragon champion.json url> | node scripts/fetch-champions.mjs 16.23.1
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = join(root, 'src', 'data')

async function readStdin() {
  const chunks = []
  for await (const chunk of process.stdin) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

const raw = (await readStdin()).trim()
if (!raw) {
  console.error('No input. Pipe the Data Dragon champion.json into this script.')
  process.exit(1)
}

const parsed = JSON.parse(raw)
const patch = process.argv[2] ?? parsed.version
const champions = Object.values(parsed.data)
  .map((c) => ({
    id: c.id,
    key: Number(c.key),
    name: c.name,
    tags: c.tags,
    title: c.title,
  }))
  .sort((a, b) => a.name.localeCompare(b.name))

await mkdir(dataDir, { recursive: true })
await writeFile(
  join(dataDir, 'champions.json'),
  JSON.stringify(champions) + '\n',
  'utf8',
)
await writeFile(
  join(dataDir, 'patch.json'),
  JSON.stringify({ version: patch, count: champions.length }) + '\n',
  'utf8',
)

const previous = await readFile(join(dataDir, 'champions.json'), 'utf8')
console.log(
  `Wrote ${champions.length} champions for patch ${patch} (${previous.length} bytes).`,
)
