import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { buildPfWotrData, generatePfWotrData, parseCliArguments } from './build-pf-wotr-data'
import { createZip } from './zip.fixture'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const directories: string[] = []

const enStrings: Record<string, string> = {
  'ability-name': 'Fireball',
  'shared-name': 'Dragon',
  'unit-name': 'Knight',
  'quoted-companion': '"Arueshalae"',
  'plain-companion': 'Arueshalae',
  'quoted-only-title': '"Shield of the Dawn"',
  'enchant-name': 'Flaming',
  'prefix-name': 'Frost',
  'weapon-type-name': 'Longbow',
  'weapon-default-name': 'Composite Longbow',
  descriptor: 'This is a description.',
  dialogue: 'Hello there.',
  'tutorial-title': 'Global Map',
  'tutorial-text': 'Tutorial description.',
  'achievement-name': 'Wrath of the Righteous',
  'achievement-text': 'You unlocked all achievements.',
  'quest-title': 'Day of the City',
  'quest-description': 'A long quest description.',
  'group-name': 'Other Quests',
  'unit-type-name': 'Undead',
  'item-name': 'Longsword',
  'non-identified-name': 'Bastard Sword',
  'flavor-text': 'It gleams.',
  'duplicate-a': 'Sword',
  'duplicate-b': 'Sword',
  'missing-ja': 'Only English',
  'empty-ja': 'Empty Japanese',
  'template-name': 'Lord {mf|of|of} Death',
  'world-map-tooltip': 'Area Exit',
  'action-name': 'Action Name',
  'pregen-name': 'Pregen Name',
  'speaker-name': 'Speaker',
}

const jaStrings: Record<string, string> = {
  'ability-name': 'ファイアーボール',
  'shared-name': 'ドラゴン',
  'unit-name': '騎士',
  'quoted-companion': '「アルーシャレイ」',
  'plain-companion': 'アルーシャレイ',
  'quoted-only-title': '「夜明けの盾」',
  'enchant-name': 'フレイミング',
  'prefix-name': 'フロスト',
  'weapon-type-name': 'ロングボウ',
  'weapon-default-name': 'コンポジット・ロングボウ',
  descriptor: 'これは説明文です。',
  dialogue: 'こんにちは。',
  'tutorial-title': 'グローバルマップ',
  'tutorial-text': 'チュートリアルの説明。',
  'achievement-name': '正義の怒り',
  'achievement-text': 'すべての実績を解除した。',
  'quest-title': '街の記念日',
  'quest-description': '長いクエスト説明。',
  'group-name': 'その他のクエスト',
  'unit-type-name': 'アンデッド',
  'item-name': 'ロングソード',
  'non-identified-name': 'バスタードソード',
  'flavor-text': '輝いている。',
  'duplicate-a': 'ソード',
  'duplicate-b': 'ソード',
  'empty-ja': '',
  'template-name': '死の君主 {mf|of|of}',
  'world-map-tooltip': 'エリアの出口',
  'action-name': 'アクション名',
  'pregen-name': 'プリジェン名',
  'speaker-name': '話者',
}

const expectedEntries: [string, string][] = [
  ['"Shield of the Dawn"', '「夜明けの盾」'],
  ['Arueshalae', 'アルーシャレイ'],
  ['Bastard Sword', 'バスタードソード'],
  ['Composite Longbow', 'コンポジット・ロングボウ'],
  ['Day of the City', '街の記念日'],
  ['Dragon', 'ドラゴン'],
  ['Fireball', 'ファイアーボール'],
  ['Flaming', 'フレイミング'],
  ['Frost', 'フロスト'],
  ['Global Map', 'グローバルマップ'],
  ['Knight', '騎士'],
  ['Longbow', 'ロングボウ'],
  ['Longsword', 'ロングソード'],
  ['Other Quests', 'その他のクエスト'],
  ['Sword', 'ソード'],
  ['Undead', 'アンデッド'],
  ['Wrath of the Righteous', '正義の怒り'],
]

async function writeFixture() {
  const directory = await mkdtemp(path.join(tmpdir(), 'pf-wotr-'))
  directories.push(directory)
  const enPath = path.join(directory, 'enGB.json.orig')
  const jaPath = path.join(directory, 'enGB.json')
  const blueprintsPath = path.join(directory, 'blueprints.zip')
  await writeFile(enPath, JSON.stringify({ $id: '1', strings: enStrings }))
  await writeFile(jaPath, JSON.stringify({ $id: '1', strings: jaStrings }))

  const blueprints: Record<string, unknown> = {
    'Abilities/Fireball.jbp': {
      Data: {
        $type: 'x, BlueprintAbility',
        m_DisplayName: { m_Key: 'ability-name' },
        m_Description: { m_Key: 'descriptor' },
      },
    },
    'Abilities/FireballCopy.jbp': {
      Data: { $type: 'x, BlueprintAbility', m_DisplayName: { m_Key: 'ability-name' } },
    },
    'World/Cue.jbp': {
      Data: {
        $type: 'x, BlueprintCue',
        Text: { m_Key: 'dialogue' },
        Description: { m_Key: 'descriptor' },
        OnShow: { Actions: [{ NewName: { m_Key: 'action-name' }, WhatToBark: { m_Key: 'dialogue' } }] },
      },
    },
    'Units/Dragon.jbp': {
      Data: {
        $type: 'x, BlueprintUnit',
        LocalizedName: { assetguid: 'a', stringkey: 'shared-name' },
        m_Description: { m_Key: 'descriptor' },
      },
    },
    'Units/Knight.jbp': {
      Data: {
        $type: 'x, BlueprintUnit',
        LocalizedName: { stringkey: 'unit-name' },
        Components: [{ PregenName: { m_Key: 'pregen-name' } }],
        OnShow: { Actions: [{ NewName: { m_Key: 'action-name' } }] },
      },
    },
    'Units/CompanionQuoted.jbp': {
      Data: { $type: 'x, BlueprintUnit', LocalizedName: { stringkey: 'quoted-companion' } },
    },
    'Units/CompanionPlain.jbp': {
      Data: { $type: 'x, BlueprintUnit', LocalizedName: { stringkey: 'plain-companion' } },
    },
    'Items/QuotedOnly.jbp': {
      Data: { $type: 'x, BlueprintItem', m_DisplayNameText: { m_Key: 'quoted-only-title' } },
    },
    'Units/Types/Undead.jbp': {
      Data: { $type: 'x, BlueprintUnitType', Name: { m_Key: 'unit-type-name' }, Description: { m_Key: 'descriptor' } },
    },
    'Weapons/Enchant.jbp': {
      Data: {
        $type: 'x, BlueprintWeaponEnchantment',
        m_EnchantName: { m_Key: '', Shared: { assetguid: 'b', stringkey: 'enchant-name' } },
        m_Prefix: { Shared: { stringkey: 'prefix-name' } },
        m_Description: { m_Key: 'descriptor' },
      },
    },
    'Weapons/Type.jbp': {
      Data: {
        $type: 'x, BlueprintWeaponType',
        m_TypeNameText: { m_Key: 'weapon-type-name' },
        m_DefaultNameText: { m_Key: 'weapon-default-name' },
      },
    },
    'Items/Longsword.jbp': {
      Data: {
        $type: 'x, BlueprintItemWeapon',
        m_DisplayNameText: { m_Key: 'item-name' },
        m_NonIdentifiedNameText: { m_Key: 'non-identified-name' },
        m_DescriptionText: { m_Key: 'descriptor' },
        m_FlavorText: { m_Key: 'flavor-text' },
        m_NonIdentifiedDescriptionText: { m_Key: 'descriptor' },
      },
    },
    'Items/SwordA.jbp': {
      Data: { $type: 'x, BlueprintItemWeapon', m_DisplayNameText: { m_Key: 'duplicate-a' } },
    },
    'Items/SwordB.jbp': {
      Data: { $type: 'x, BlueprintItemWeapon', m_DisplayNameText: { m_Key: 'duplicate-b' } },
    },
    'Items/MissingJa.jbp': {
      Data: { $type: 'x, BlueprintItemWeapon', m_DisplayNameText: { m_Key: 'missing-ja' } },
    },
    'Items/EmptyJa.jbp': {
      Data: { $type: 'x, BlueprintItemWeapon', m_DisplayNameText: { m_Key: 'empty-ja' } },
    },
    'Items/Template.jbp': {
      Data: { $type: 'x, BlueprintItemWeapon', m_DisplayNameText: { m_Key: 'template-name' } },
    },
    'World/Tutorial.jbp': {
      Data: {
        $type: 'x, BlueprintTutorial',
        m_TitleText: { m_Key: 'tutorial-title' },
        m_DescriptionText: { m_Key: 'tutorial-text' },
        m_TriggerText: { m_Key: 'tutorial-text' },
      },
    },
    'Achievements/Achievement.jbp': {
      Data: {
        $type: 'x, AchievementData',
        Steam: { Name: { m_Key: 'achievement-name' }, Text: { m_Key: 'achievement-text' } },
        XBoxOne: { Name: { m_Key: 'achievement-name' }, Text: { m_Key: 'achievement-text' } },
        PS4: { Name: { m_Key: 'achievement-name' }, Text: { m_Key: 'achievement-text' } },
      },
    },
    'Quests/Quest.jbp': {
      Data: {
        $type: 'x, BlueprintQuest',
        Title: { m_Key: 'quest-title' },
        Description: { m_Key: 'quest-description' },
      },
    },
    'Quests/QuestGroups.jbp': {
      Data: { $type: 'x, BlueprintQuestGroups', Groups: [{ Name: { m_Key: 'group-name' } }] },
    },
    'World/EnterPoint.jbp': {
      Data: { $type: 'x, BlueprintAreaEnterPoint', m_Tooltip: { m_Key: 'world-map-tooltip' } },
    },
    'World/Speaker.jbp': {
      Data: { $type: 'x, CommandStartDialog', SpeakerName: { m_Key: 'speaker-name' } },
    },
  }

  const entries = Object.entries(blueprints).map(([name, value]) => ({ name, data: JSON.stringify(value) }))
  entries.push({ name: 'README.txt', data: 'not a blueprint' })
  await writeFile(blueprintsPath, createZip(entries))
  return { enPath, jaPath, blueprintsPath }
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
})

describe('buildPfWotrData', () => {
  it('extracts only blueprint names with both translations', async () => {
    const data = await buildPfWotrData(await writeFixture())

    expect(data.schemaVersion).toBe(1)
    expect(data.title).toBe('Pathfinder: Wrath of the Righteous')
    expect(data.subtitle).toBe('Eniwder/pathfinder_Japanese_translation')
    expect(data.searchUrl).toBe('https://pathfinderkingmaker.fandom.com/wiki/Special:Search?query={query}')
    expect(data.entries).toEqual(expectedEntries)
  })
})

describe('generatePfWotrData', () => {
  it('writes the generated data to the output path', async () => {
    const paths = await writeFixture()
    const outputPath = path.join(path.dirname(paths.enPath), 'out', 'pf-wotr.json')

    const data = await generatePfWotrData({ ...paths, outputPath })

    expect(JSON.parse(await readFile(outputPath, 'utf8'))).toEqual(data)
  })
})

describe('parseCliArguments', () => {
  it('uses the game installation paths by default', () => {
    expect(parseCliArguments([])).toEqual({
      enPath:
        'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Pathfinder Second Adventure\\Wrath_Data\\StreamingAssets\\Localization\\enGB.json.orig',
      jaPath:
        'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Pathfinder Second Adventure\\Wrath_Data\\StreamingAssets\\Localization\\enGB.json',
      blueprintsPath: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Pathfinder Second Adventure\\blueprints.zip',
      outputPath: path.join(projectRoot, 'data', 'pathfinder-wrath-of-the-righteous-eniwder.json'),
    })
  })

  it('accepts overrides for every path', () => {
    expect(
      parseCliArguments(['--en', 'en.json', '--ja', 'ja.json', '--blueprints', 'bp.zip', '--output', 'out.json']),
    ).toEqual({
      enPath: 'en.json',
      jaPath: 'ja.json',
      blueprintsPath: 'bp.zip',
      outputPath: 'out.json',
    })
  })

  it('rejects an option without a value', () => {
    expect(() => parseCliArguments(['--en'])).toThrow('--en')
  })

  it('rejects an unknown option', () => {
    expect(() => parseCliArguments(['--unknown'])).toThrow('--unknown')
  })
})
