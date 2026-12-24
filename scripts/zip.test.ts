import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createZip } from './zip.fixture'
import { openZip } from './zip'

const directories: string[] = []

async function zipFile(entries: Parameters<typeof createZip>[0], options?: Parameters<typeof createZip>[1]) {
  const directory = await mkdtemp(path.join(tmpdir(), 'zip-reader-'))
  directories.push(directory)
  const file = path.join(directory, 'test.zip')
  await writeFile(file, createZip(entries, options))
  return file
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

describe('openZip', () => {
  it('reads stored and deflated entries', async () => {
    const file = await zipFile([
      { name: 'alpha.txt', data: 'stored', compress: false },
      { name: 'dir/beta.json', data: JSON.stringify({ hello: 'world' }) },
    ])

    const zip = openZip(file)
    try {
      expect(zip.entries.map((entry) => entry.name)).toEqual(['alpha.txt', 'dir/beta.json'])
      expect(zip.read(zip.entries[0]).toString('utf8')).toBe('stored')
      expect(JSON.parse(zip.read(zip.entries[1]).toString('utf8'))).toEqual({ hello: 'world' })
    } finally {
      zip.close()
    }
  })

  it('reads a ZIP64 archive', async () => {
    const file = await zipFile(
      [
        { name: 'one.txt', data: 'first', compress: false },
        { name: 'two.txt', data: 'second' },
      ],
      { zip64: true },
    )

    const zip = openZip(file)
    try {
      expect(zip.entries.map((entry) => entry.name)).toEqual(['one.txt', 'two.txt'])
      expect(zip.read(zip.entries[0]).toString('utf8')).toBe('first')
      expect(zip.read(zip.entries[1]).toString('utf8')).toBe('second')
    } finally {
      zip.close()
    }
  })
})
