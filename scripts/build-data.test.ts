import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildDataAssets } from './build-data'

const directories: string[] = []

async function tempDirectory() {
  const directory = await mkdtemp(path.join(tmpdir(), 'bilingual-tables-'))
  directories.push(directory)
  return directory
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

function game(title: string, entries: [string, string][]) {
  return {
    schemaVersion: 1,
    title,
    entries,
  }
}

describe('buildDataAssets', () => {
  it('writes an index and content-hashed data files', async () => {
    const root = await tempDirectory()
    const dataDir = path.join(root, 'data')
    const outputDir = path.join(root, 'public', 'data')
    await mkdir(dataDir, { recursive: true })
    await writeFile(path.join(dataDir, 'beta.json'), JSON.stringify(game('Beta', [['B', 'び']])))
    await writeFile(
      path.join(dataDir, 'alpha.json'),
      JSON.stringify({ ...game('Alpha', [['A', 'あ']]), subtitle: 'Team A' }),
    )

    const index = await buildDataAssets({ dataDir, outputDir })

    expect(index.map((entry) => entry.id)).toEqual(['alpha', 'beta'])
    expect(index[0].subtitle).toBe('Team A')
    expect(index[0].dataUrl).toMatch(/^\/data\/games\/alpha\.[a-f0-9]{12}\.json$/)

    const files = await readdir(path.join(outputDir, 'games'))
    expect(files).toHaveLength(2)
    const data = JSON.parse(await readFile(path.join(outputDir, 'games', files[0]), 'utf8')) as { title: string }
    expect(['Alpha', 'Beta']).toContain(data.title)
    expect(JSON.parse(await readFile(path.join(outputDir, 'index.json'), 'utf8'))).toEqual(index)
  })

  it('fails for invalid data', async () => {
    const root = await tempDirectory()
    const dataDir = path.join(root, 'data')
    await mkdir(dataDir, { recursive: true })
    await writeFile(
      path.join(dataDir, 'broken.json'),
      JSON.stringify({ ...game('Broken', [['A', 'あ']]), schemaVersion: 2 }),
    )

    await expect(buildDataAssets({ dataDir, outputDir: path.join(root, 'out') })).rejects.toThrow('schemaVersion')
  })

  it('fails when there is no data', async () => {
    const root = await tempDirectory()
    const dataDir = path.join(root, 'data')
    await mkdir(dataDir, { recursive: true })

    await expect(buildDataAssets({ dataDir, outputDir: path.join(root, 'out') })).rejects.toThrow('No game JSON files')
  })
})
