# ヴィレッジオブバッカス（Village of Bacchus）

混沌の神バッカスとして村人の人生を導く、ブラウザの村作りSLGです。

- 配布ページ（フリーゲーム夢現）: https://freegame-mugen.jp/simulation/game_15497.html
- 年齢制限: R-15（恋愛・結婚・妊娠出産・誘惑などの表現を含みます）
- 立ち絵・一枚絵に AI 生成イラストを使用しています。
- 遊び方は、説明書の [`Readme.txt`](Readme.txt)（英語版は [`Readme_en.txt`](Readme_en.txt)）を参照してください。

> **ネタバレ注意**: このリポジトリのソースコード、開発用の文書、コミット履歴には、終盤の展開を含むネタバレがあります。まだ遊んでいない人は、先に配布ページから遊ぶことをおすすめします。

English summary: [For modders and translators](#for-modders-and-translators)

## 改造・翻訳について

[利用規約（`LICENSE.md`）](LICENSE.md)の範囲で、作者への連絡や許可なく改造・mod の作成・翻訳ができます。改変物を配布するときは、次の条件を守ってください（第3条）。

1. 無料で配布すること。
2. 原作が本作であること、作者が「いつしか」であること、本作の配布ページを明記すること。
3. 作者による公式のものではないことを明記すること。

作者は、改変物の動作の確認やサポートを行いません（第6条）。

### 受け付けについて

- 改造や翻訳は、このリポジトリをフォークして、各自で自由に進めてください。
- このリポジトリでは、Issue（不具合報告・要望）とプルリクエストを受け付けていません。プルリクエストが送られても取り込みません。
- 不具合の報告や連絡は、利用規約 第8条の連絡先（X、メール）へお願いします。返信や対応はお約束できません。

## 手元で動かす

ビルドや依存関係のインストールは要りません。静的な HTML / CSS / JavaScript だけで動きます。

JavaScript を ES モジュールで読み込んでいるため、`index.html` をファイルとして直接開くと（`file://`）、Chrome や Edge では起動しません。リポジトリの直下で簡易サーバーを立てて開いてください。

```sh
python -m http.server 8000
```

ブラウザで `http://localhost:8000/index.html` を開きます。Python がない場合は、ほかの静的サーバーでも構いません。

## ファイルの構成

| 場所 | 内容 |
| --- | --- |
| `index.html` | 画面の土台。版の表記（タイトルの `ver.x.xx`）もここにある |
| `js/app.js` | ゲームの入口 |
| `js/` | ゲームのロジック |
| `js/data/` | データと文言（襲撃者、イベント、秘宝、名前など） |
| `js/data/dialogue/` | セリフ |
| `js/data/dictionaryData.js` | 用語辞典 |
| `css/styles.css` | 見た目 |
| `images/` | 画像。顔グラは `images/atlas/` のアトラス画像にまとめてある |
| `tools/` | 配布用 zip の作成スクリプト |
| `docs/` | 開発用の文書 |

文言の多くは `js/data/` にありますが、一部はロジックのファイル（`js/*.js`）に直接書かれています。

## 読む文書

| 文書 | 内容 |
| --- | --- |
| [`PROJECT_OVERVIEW.md`](PROJECT_OVERVIEW.md) | ゲーム内容と主要システムの全体像 |
| [`WORLDVIEW.md`](WORLDVIEW.md) | 世界観、勢力、固有の語の方針 |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | ファイルの分け方、状態の持ち方、ターンの進み方 |
| [`DIALOGUE_RULES.md`](DIALOGUE_RULES.md) | セリフと口調のルール |
| [`docs/translation-guide.md`](docs/translation-guide.md) | 他の言語へ翻訳するときの指示書（英語向けの下書き） |
| [`Readme.txt`](Readme.txt) / [`Readme_en.txt`](Readme_en.txt) | 遊び手向けの説明書（ネタバレなし）と更新履歴 |

`AGENTS.md` と `CLAUDE.md` は、作者が AI エージェントと作業するための指示書です（ブランチの運用など）。改造や翻訳をする人が従う必要はありません。フォークで AI エージェントを使う場合、これらのファイルが自動で読み込まれることがあるので、自分の作業に合わせて書き換えてください。

## 注意

- 文字コードは UTF-8、改行は LF です。
- 改造すると、古いセーブデータを読み込めなくなることがあります。セーブの形式（`js/saveLoad.js`、`js/classes.js` の `Village` / `Villager` のフィールド名など）に触れるときは注意してください。
- 版ごとの変更は、`Readme.txt` の「更新履歴」にあります。

## For modders and translators

*Village of Bacchus* is a browser village-building SLG in which you guide the lives of villagers as Bacchus, the god of chaos. The game itself is in Japanese only.

- Play or download: https://freegame-mugen.jp/simulation/game_15497.html (rated R-15; the portraits and illustrations are AI-generated)
- **Spoiler warning**: the source code, development documents, and commit history contain spoilers, including late-game content.
- **Terms**: see [`LICENSE.md`](LICENSE.md). You may modify, mod, and translate the game without asking. If you distribute a modified or translated version, distribute it free of charge, credit the original game, its author (Itsusika / いつしか) and its distribution page, and state that it is not official. The author does not test or support derivative versions.
- **Contributions**: please fork this repository and work on your own copy. This repository does not accept issues or pull requests, and pull requests will not be merged. For bug reports or other contact, use the contact details in Article 8 of [`LICENSE.md`](LICENSE.md) (X or email); a reply is not guaranteed.
- **Running locally**: no build step is needed. Because the scripts are ES modules, opening `index.html` directly from the file system (`file://`) does not work in Chrome or Edge. Serve the repository root with a static server, for example `python -m http.server 8000`, and open `http://localhost:8000/index.html`.
- **Where the text is**: most text is in `js/data/` (lines in `js/data/dialogue/`, glossary in `js/data/dictionaryData.js`); some is written directly in `js/*.js`.
- **Translation guide**: [`docs/translation-guide.md`](docs/translation-guide.md) (in Japanese) describes how to handle names, gender, the glossary, and lines that cannot be translated. Most development documents are in Japanese.
- `AGENTS.md` and `CLAUDE.md` are the author's instructions for AI coding agents. You do not need to follow them, and you can rewrite them for your own fork.
- Keep files in UTF-8 with LF line endings.
