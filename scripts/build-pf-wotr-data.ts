import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseGameData, type GameData, type GameEntry } from '../src/lib/schema'
import { openZip } from './zip'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const gameId = 'pathfinder-wrath-of-the-righteous-eniwder'

const installDirectory = String.raw`C:\Program Files (x86)\Steam\steamapps\common\Pathfinder Second Adventure`
const localizationDirectory = String.raw`${installDirectory}\Wrath_Data\StreamingAssets\Localization`
const defaultEnPath = String.raw`${localizationDirectory}\enGB.json.orig`
const defaultJaPath = String.raw`${localizationDirectory}\enGB.json`
const defaultBlueprintsPath = String.raw`${installDirectory}\blueprints.zip`
const defaultOutputPath = path.join(root, 'data', `${gameId}.json`)

const usage = `Usage: pnpm data:pf-wotr [options]

Generate the bilingual table data for Pathfinder: Wrath of the Righteous.

Options:
  --en <path>          English localization JSON (default: ${defaultEnPath})
  --ja <path>          Japanese localization JSON (default: ${defaultJaPath})
  --blueprints <path>  Blueprints ZIP archive (default: ${defaultBlueprintsPath})
  --output <path>      Output JSON file (default: ${defaultOutputPath})
  -h, --help           Show this help
`

export type PfWotrDataPaths = {
  enPath: string
  jaPath: string
  blueprintsPath: string
}

export type PfWotrCliOptions = PfWotrDataPaths & {
  outputPath: string
}

const nameProperties = new Set([
  'm_DisplayName',
  'm_DisplayNameText',
  'm_NonIdentifiedNameText',
  'LocalizedName',
  'm_EnchantName',
  'm_Prefix',
  'm_Suffix',
  'm_TypeNameText',
  'm_DefaultNameText',
  'Name',
  'DisplayName',
  'Title',
  'DefaultTitle',
  'AreaName',
  'AreaLocalName',
  'm_DefaultSettlementName',
  'm_LeaderName',
  'm_SpellName',
  '_mythicName',
  'm_TitleText',
])

const platformObjects = new Set(['Steam', 'XBoxOne', 'PS4'])
const markupPattern = /[{}]/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function localizedStringKey(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined
  if (typeof value.m_Key === 'string' && value.m_Key !== '') return value.m_Key
  if (isRecord(value.Shared) && typeof value.Shared.stringkey === 'string' && value.Shared.stringkey !== '') {
    return value.Shared.stringkey
  }
  if (typeof value.stringkey === 'string' && value.stringkey !== '') return value.stringkey
  return undefined
}

function stripOuterQuotes(value: string): string {
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('「') && value.endsWith('」')))
  ) {
    return value.slice(1, -1)
  }
  return value
}

function hasOuterQuotes(value: string): boolean {
  return stripOuterQuotes(value) !== value
}

function blueprintNameKeys(blueprint: unknown): string[] {
  if (!isRecord(blueprint) || !isRecord(blueprint.Data)) return []

  const keys: string[] = []
  for (const [property, value] of Object.entries(blueprint.Data)) {
    if (nameProperties.has(property)) {
      const key = localizedStringKey(value)
      if (key !== undefined) keys.push(key)
    } else if (property === 'Groups' && Array.isArray(value)) {
      for (const group of value) {
        if (!isRecord(group)) continue
        const key = localizedStringKey(group.Name)
        if (key !== undefined) keys.push(key)
      }
    } else if (platformObjects.has(property) && isRecord(value)) {
      const key = localizedStringKey(value.Name)
      if (key !== undefined) keys.push(key)
    }
  }
  return keys
}

async function readLocalization(filePath: string): Promise<Map<string, string>> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(filePath, 'utf8'))
  } catch (error) {
    throw new Error(
      `${filePath}: failed to read localization JSON (${error instanceof Error ? error.message : String(error)})`,
      { cause: error },
    )
  }
  if (!isRecord(parsed) || !isRecord(parsed.strings)) {
    throw new Error(`${filePath}: localization JSON must contain a strings object`)
  }

  const strings = new Map<string, string>()
  for (const [key, value] of Object.entries(parsed.strings)) {
    if (typeof value === 'string') strings.set(key, value)
  }
  return strings
}

export async function buildPfWotrData({ enPath, jaPath, blueprintsPath }: PfWotrDataPaths): Promise<GameData> {
  const [en, ja] = await Promise.all([readLocalization(enPath), readLocalization(jaPath)])
  const zip = openZip(blueprintsPath)
  const seenKeys = new Set<string>()
  const pairs = new Map<string, GameEntry>()

  try {
    for (const entry of zip.entries) {
      if (!entry.name.endsWith('.jbp')) continue
      let blueprint: unknown
      try {
        blueprint = JSON.parse(zip.read(entry).toString('utf8'))
      } catch (error) {
        throw new Error(
          `${blueprintsPath}#${entry.name}: invalid blueprint JSON (${error instanceof Error ? error.message : String(error)})`,
          { cause: error },
        )
      }

      for (const key of blueprintNameKeys(blueprint)) {
        if (seenKeys.has(key)) continue
        seenKeys.add(key)

        const enName = en.get(key)?.trim()
        const jaName = ja.get(key)?.trim()
        if (!enName || !jaName) continue
        if (markupPattern.test(enName) || markupPattern.test(jaName)) continue

        const pairKey = `${stripOuterQuotes(enName)}\u0000${stripOuterQuotes(jaName)}`
        const existing = pairs.get(pairKey)
        if (
          existing === undefined ||
          ((hasOuterQuotes(existing[0]) || hasOuterQuotes(existing[1])) &&
            !hasOuterQuotes(enName) &&
            !hasOuterQuotes(jaName))
        ) {
          pairs.set(pairKey, [enName, jaName])
        }
      }
    }
  } finally {
    zip.close()
  }

  const entries = [...pairs.values()].toSorted(
    ([enA, jaA], [enB, jaB]) => enA.localeCompare(enB, 'en') || jaA.localeCompare(jaB, 'ja'),
  )

  return parseGameData(
    {
      schemaVersion: 1,
      title: 'Pathfinder: Wrath of the Righteous',
      subtitle: 'Eniwder/pathfinder_Japanese_translation',
      searchUrl: 'https://pathfinderkingmaker.fandom.com/wiki/Special:Search?query={query}',
      updateNote: '2026-12-25',
      entries,
    },
    gameId,
  )
}

export function parseCliArguments(args: string[]): PfWotrCliOptions {
  const options: PfWotrCliOptions = {
    enPath: defaultEnPath,
    jaPath: defaultJaPath,
    blueprintsPath: defaultBlueprintsPath,
    outputPath: defaultOutputPath,
  }

  for (let index = 0; index < args.length; index++) {
    const option = args[index]
    let target: keyof PfWotrCliOptions
    switch (option) {
      case '--en':
        target = 'enPath'
        break
      case '--ja':
        target = 'jaPath'
        break
      case '--blueprints':
        target = 'blueprintsPath'
        break
      case '--output':
        target = 'outputPath'
        break
      default:
        throw new Error(`Unknown option: ${option}\n\n${usage}`)
    }

    const value = args[index + 1]
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`${option} requires a path\n\n${usage}`)
    }
    options[target] = value
    index++
  }

  return options
}

export async function generatePfWotrData(options: PfWotrCliOptions): Promise<GameData> {
  const data = await buildPfWotrData(options)
  await mkdir(path.dirname(options.outputPath), { recursive: true })
  await writeFile(options.outputPath, JSON.stringify(data))
  return data
}

async function main() {
  const args = process.argv.slice(2)
  if (args.includes('--help') || args.includes('-h')) {
    console.log(usage)
    return
  }

  const options = parseCliArguments(args)
  const data = await generatePfWotrData(options)
  console.log(`Wrote ${data.entries.length} entries to ${options.outputPath}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
