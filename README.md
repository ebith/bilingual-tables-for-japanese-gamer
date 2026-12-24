# [対訳表 | Bilingual Tables for Japanese Gamer](https://bilingual-tables.pages.dev/)

ゲームを日本語で遊びながら英語の攻略情報を調べるための英日対訳表です。  
英語・日本語のどちらでも検索できます。  

## 収録データ

- Baldur's Gate 3
- Dragon Age: Inquisition
- Dragon Age: The Veilguard
- Pathfinder: Kingmaker
- Pathfinder: Wrath of the Righteous ([Eniwder/pathfinder_Japanese_translation](https://github.com/Eniwder/pathfinder_Japanese_translation))

## データ出典

- Baldur's Gate 3: [ebith/baldurs-gate-3-bilingual-table](https://github.com/ebith/baldurs-gate-3-bilingual-table)参照
- Dragon Age: Inquisition: Frosty EditorのBioware localized String Editorで抽出
- Dragon Age: The Veilguard: FrostyToolsuiteのBioware localized String Editorで抽出
- Pathfinder: Kingmaker: [ebith/pathfinderKingmakerBilingualTable](https://github.com/ebith/pathfinderKingmakerBilingualTable)参照
- Pathfinder: Wrath of the Righteous: [scripts/build-pf-wotr-data.ts](scripts/build-pf-wotr-data.ts)でゲームファイルから抽出

## 開発者向け

### セットアップ

```sh
pnpm install
pnpm dev
```

### コマンド

```sh
pnpm build
pnpm test
pnpm lint
pnpm typecheck
pnpm format:check
```

### データの追加

1. `data/<game-id>.json` を追加します。  
2. `pnpm build` で検証し、配信用データを生成します。  
3. コミットしてプッシュします。  

データは次の形式です。  

```json
{
  "schemaVersion": 1,
  "title": "Baldur's Gate 3",
  "searchUrl": "https://bg3.wiki/w/index.php?go=Go&search={query}",
  "updateNote": "2026-03-26 Hotfix #36",
  "entries": [["Fire Amber", "ファイアー・アンバー"]]
}
```

- `schemaVersion`、`title`、`entries` は必須です。  
- `subtitle` は任意で、ゲーム一覧とブラウザタブのタイトルに表示されます。  
- `searchUrl` は任意で、検索URLを設定できます。URLには `{query}` が必須で、`{title}` も使えます。  
- `updateNote` は任意で、フッターの左側に表示されます。  
- `entries` は `["英語", "日本語"]` の配列で、空文字も許可します。  

同じゲームの対訳表を複数収録する場合は、ファイル名を分けて `subtitle` で区別します。  
