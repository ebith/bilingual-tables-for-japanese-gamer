import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { GAME_ID_PATTERN, parseGameData, type GameIndexEntry } from '../src/lib/schema'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

type BuildDataOptions = {
  dataDir: string
  outputDir: string
}

export async function buildDataAssets({ dataDir, outputDir }: BuildDataOptions): Promise<GameIndexEntry[]> {
  const files = (await readdir(dataDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name)
    .toSorted()

  if (files.length === 0) throw new Error(`No game JSON files found in ${dataDir}`)

  await rm(outputDir, { recursive: true, force: true })
  await mkdir(path.join(outputDir, 'games'), { recursive: true })

  const index: GameIndexEntry[] = []

  for (const file of files) {
    const id = path.basename(file, '.json')
    if (!GAME_ID_PATTERN.test(id)) {
      throw new Error(`${file}: file name must use lowercase letters, numbers, and hyphens`)
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(await readFile(path.join(dataDir, file), 'utf8'))
    } catch (error) {
      throw new Error(`${file}: invalid JSON (${error instanceof Error ? error.message : String(error)})`, {
        cause: error,
      })
    }

    const game = parseGameData(parsed, id)
    const serialized = JSON.stringify(game)
    const hash = createHash('sha256').update(serialized).digest('hex').slice(0, 12)
    const dataFile = `${id}.${hash}.json`
    await writeFile(path.join(outputDir, 'games', dataFile), serialized)

    index.push({
      id,
      title: game.title,
      ...(game.subtitle === undefined ? {} : { subtitle: game.subtitle }),
      ...(game.updateNote === undefined ? {} : { updateNote: game.updateNote }),
      dataUrl: `/data/games/${dataFile}`,
    })
  }

  const sortedIndex = index.toSorted(
    (a, b) =>
      a.title.localeCompare(b.title, 'ja') ||
      (a.subtitle ?? '').localeCompare(b.subtitle ?? '', 'ja') ||
      a.id.localeCompare(b.id),
  )
  await writeFile(path.join(outputDir, 'index.json'), JSON.stringify(sortedIndex))
  return sortedIndex
}

async function main() {
  const index = await buildDataAssets({
    dataDir: path.join(root, 'data'),
    outputDir: path.join(root, 'public', 'data'),
  })

  console.log(`Built ${index.length} game data files`)
  for (const game of index) console.log(`- ${game.id}: ${game.dataUrl}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
