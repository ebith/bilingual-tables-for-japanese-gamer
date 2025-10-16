import { XMLParser } from 'fast-xml-parser'
import { readFile, writeFile } from 'node:fs/promises'

const files = [
  'additional.lang',
  'dialogue.lang',
  'equipment.lang',
  'input.lang',
  'items.lang',
  'menus.lang',
  'skills.lang',
  'system.lang',
]
const parser = new XMLParser({ ignoreAttributes: false })

const tmp = await Promise.all(
  files.map(async (file) => {
    return parser.parse(await readFile(`./src/english/${file}`, { encoding: 'utf8' })).lang.string
  })
)
const en = { lang: { string: tmp.flat() } }
const ja = parser.parse(await readFile('./src/japanese.lang', { encoding: 'utf8' }))

const table = ja.lang.string.reduce((accumulator, value) => {
  return { ...accumulator, [value['@_name']]: { ja: value['#text'] } }
}, {})

for (const value of en.lang.string) {
  if (table[value['@_name']]?.['ja']) {
    table[value['@_name']]['en'] = value['#text']
  }
}

await writeFile('./dist/heroes-of-hammerwatch-2.json', JSON.stringify(table))
