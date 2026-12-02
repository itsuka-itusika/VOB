# 英語翻訳指示書（下書き）

この文書は、`Village of Bacchus` を英語へ翻訳するときの判断基準です。人の翻訳者にも、AI の翻訳者にも同じ内容で渡します。

- 状態: **下書き**。用語集の訳語はすべて案で、ローカライズ担当者の確認を経ていない。
- 基準の版: ver.1.05（`main` の 2026年12月時点）。
- 第13節「未決定事項」が残っている間は、その項目に関わる箇所を訳す前に、ローカライズ担当者へ確認する。

あわせて読む文書:

- `WORLDVIEW.md`: 世界観、固有の語、現実の宗教名を避ける方針。
- `DIALOGUE_RULES.md`: 口調キーと、セリフを書くときの基準。
- `js/data/dictionaryData.js`: 用語辞典。用語の意味を確かめるときの原本。
- `Readme_en.txt`: 説明書の英語版。ここで使っている訳語は確定扱いとし、ゲーム本体の訳もそれに揃える（第9節）。

## 0. 優先順位

判断が食い違うときは、次の順に従う。

1. ローカライズ担当者の個別の指示。
2. この指示書。
3. 英語の一般的な翻訳の慣習。

この指示書の各原則は原則論であり、ローカライズ担当者が別途指示した場合はそちらに従う。個別の指示は、後の作業者が参照できるよう、この文書の第13節か用語集に書き足す。

## 1. 対象範囲

訳すもの:

- `js/data/` 配下の表示文（セリフ、イベント、秘宝、襲撃、名前以外のデータの説明）。
- `js/data/dictionaryData.js` の説明文。
- ロジックのファイル（`js/*.js`）に直接書かれている、画面やログに出る文。
- `index.html` の表示文。

説明書（`Readme.txt`）には、すでに英語版の `Readme_en.txt` がある。新しく訳し直すのではなく、ゲーム本体の訳語と食い違わないよう、両方を揃える。

訳さないもの:

- コードのコメント、開発用の Markdown 文書（`AGENTS.md`、`ARCHITECTURE.md` など）。
- 内部の識別子（第2節）。
- 村人の名前の一覧（`js/data/nameData.js`）。扱いは第12節を参照。

## 2. 壊してはいけないもの

訳文の中でも、次のものは**原文のまま**残す。

- 差し込み: `${p.name}`、`${target.name}`、`${amount}` など、`${...}` の部分。語順は英語に合わせて動かしてよいが、中身は変えない。
- HTML のタグと属性: `<strong>`、`<br>`、`<span class="...">` など。
- 改行（`\n`）の数と位置。表示の区切りとして使われている。
- 口調キー（`普通Ｍ`、`ゴブリン` など）、イベントのキー（`goldenRain` など）、秘宝の ID、プロパティ名、ファイル名。
- 数値と計算式。「×1.5」「固定666ダメージ」などの数字は変えない。
- 名前を囲む記号《》。黙示録の騎士の名前は英語でも《》で囲む（第6節）。

用語辞典の**見出し（キー）**は、画面の語から検索とリンクに使われている（`js/ui.js`、`js/history.js`）。見出しを訳すと、画面の語と辞典がつながらなくなる。見出しの訳し方は、実装の方式が決まるまで変えない（第13節）。

## 3. 固有名の扱い

原作で元ネタを示唆しながら名前を明記していないものは、訳文でも名前を明記しない。原作で名前が明記されているものは、その名前を使ってよい。

| 原作で名前を明記（訳でも使ってよい） | 原作で名前を伏せている（訳でも伏せる） |
| --- | --- |
| バッカス、ミダス、クピド、クロノス、クロト、ラケシス、アルカディア、ネクタル、アンブロシア、特性「ニケ」、種族名（サテュロス、メナド、ドライアド、ゴーゴンなど） | 冥王妃、狩女神、太陽神、戦女神、地母神、竈女神、戦神、牧神、伝令神、雷霆、告天使、新しき神、四風（北風・西風・南風・東風）、松かさの杖、蛇の巻き付いた杖 |

- 「腕の無い天使像」は名前を伏せ、付与する特性は「ニケ」と明記している。この組み合わせを訳でも保つ。
- 伏せている名前を、訳注や説明で補わない。

**自然な英訳が固有名を含んでしまう語**は、その語を避けて描写的に訳す。

| 原作 | 避ける英語 | 理由 |
| --- | --- | --- |
| 戦神の奇跡、効果名「火星の加護」 | Mars | 日本語の「火星」は惑星名だが、英語では軍神の名と同じになる |
| 牧神の管笛 | Pan pipes、panpipes | 牧神パンの名を含む |
| 復活祭 | Easter | 現実の宗教の祝日名 |
| 聖征、聖征軍、聖征騎士団 | Crusade、Crusader | 現実の十字軍。`WORLDVIEW.md` は意図して避けている |
| 異端審問 | the Inquisition（大文字の固有名） | 現実の制度名。小文字の一般語は可 |
| 黙示録 | Revelation、the Book of Revelation | 聖書の書名。Apocalypse は一般語として使ってよい |
| 告天使の絵画 | Annunciation、Gabriel | 現実の宗教画の主題名、天使の名 |
| 松かさの杖 | thyrsus | 原作が伏せている杖の名 |
| 四風の加護 | Boreas、Zephyrus、Notus、Eurus | 原作が伏せている風の神の名 |

判断に迷う語は、第9節の用語集の訳語に従う。用語集にない語は、訳さずに第5節の形式で報告して確認を求める。

## 4. 性別の扱い

人物の性別の表現（代名詞、性別のある名詞）は、原則として**精神の性別**に従う。

1. 代名詞は、できるだけ名前や役割名で置き換える。原文の日本語は代名詞をほとんど使っていないので、多くの文はそのまま名前で書ける。代名詞が避けられない場合は、単数の they など性別を示さない形を優先する。
2. 地の文、ログ、システムの文、用語辞典は、作者の視点なので精神の性別に従う。
3. 本人のセリフ（一人称）は精神の性別に従う。口調も精神で決まっているので一致する。
4. 村人どうしのセリフは精神の性別に従う。村人は肉体と精神のずれを知っている前提とする。
5. 訪問者、襲撃者、奴隷商人など、ずれを知らない**村の外の者**のセリフは、外見（肉体の性別）に従う。
6. **ゲームが肉体の性別で選んで表示する語**は、原文の語をそのまま訳し、翻訳で入れ替えない。
   - 配偶者の「夫」「妻」、家系図の「息子」「娘」「祖父」「祖母」など（`js/relationships.js` が相手の肉体の性別で選ぶ）。
   - 職業名の「神官」「シスター」、「あんま（男）」「あんま（女）」。
   - 種族名の「エクイナ」「セントール」、「メナド」「サテュロス」。
   これらを精神の性別に揃えたい場合は、翻訳ではなくゲーム本体の仕様変更になる。ローカライズ担当者へ報告する。
7. 肉体と精神のずれそのものを描いた文（交換の後の違和感のセリフ、肉体の性別を語る辞典の説明など）は、原文がどちらの性別を語っているかに従う。

## 5. 訳せない文の扱い

方針上（翻訳を行う AI の利用方針、配布先の規約など）翻訳が難しい文は、無理に訳さない。

- その箇所は**原文の日本語のまま残す**。空欄や仮の文にはしない。
- 内容を黙って和らげたり、言い換えたり、注釈や断り書きを足したりしない。部分的に訳して残りを省くこともしない。
- スキップした箇所は、次の形式で一覧にして報告する。

```text
- ファイル: js/data/dialogue/randomEventLines.js
  位置: 行番号、またはキー（例: selfPleasure.normalM）
  原文: （日本語の原文をそのまま）
  理由: 性的内容 / 暴力 / 未成年に関わりうる内容 / その他（具体的に）
```

用語集にない語で判断できなかったものも、同じ形式で報告する（理由は「用語未定」とする）。

## 6. 《支配》の表記

黙示録の騎士《支配》の名前は、英語では **Alignment** と表記する（カタカナではなく英語の綴り）。

- 騎士の名前（《支配》、白き騎士・支配 など）は 《Alignment》 にする。
- 《支配》自身のセリフで、自らの理念を語る「支配」も Alignment にする。
  - 例:「支配は慈悲である。抗う自由さえ、ここで終わる。」→ "Alignment is mercy. Even the freedom to resist ends here."
- それ以外の文の一般的な「支配」（「異端の村は支配される」など）は、文脈に合った語（rule、dominion など）で訳す。
- 他の騎士は《War》《Famine》《Pestilence》とする。聖書の四騎士の型から一騎だけ外れるのは意図的なものとして扱い、揃えない。

## 7. 口調の書き分け

口調は**精神**で決まる（`DIALOGUE_RULES.md`）。英語には日本語の文末の性差がないので、口調の違いは語彙、文の長さ、丁寧さ、言いよどみで表す。性別を示すための語（"girly" な感嘆詞など）を足して、精神の性別を強調しない。

| 口調キー | 英語での書き分けの方針（案） |
| --- | --- |
| 普通Ｍ / 普通Ｆ | 平易で中立。癖を付けない |
| 丁寧Ｍ / 丁寧Ｆ | 丁寧で整った文。短縮形を避ける |
| 強気Ｍ / 強気Ｆ | 言い切りが強く、自信のある短い文 |
| 乱暴 | 粗野。短縮形、くだけた語、命令形 |
| お調子者 | 軽口。冗談めかした言い回し、くだけた相づち |
| 陰気 | 沈んだ調子。言いよどみ、自嘲 |
| クールＭ / クールＦ | 簡潔で感情を出さない |
| お嬢様 | 上品で古風な言い回し。ただし現代の上流階級の決まり文句に寄せすぎない |
| 快活 | 明るく弾む文。感嘆を多めに |
| 内気 | ためらい（…）、遠慮がちな言い回し |
| 蓮っ葉 | 世慣れた、ざっくばらんな言い方 |
| おっとり | ゆったりした、柔らかい言い方 |
| ぶりっこ | 甘えた言い方。原文の「♪」「〜」は残してよい |
| ギャル風 | くだけた若者言葉。ただしネットの俗語や現代の流行語は使わない |
| 中性的 | 落ち着いた、性別を感じさせない言い方 |
| 老人 | 年配らしい古風な言い回し |
| 赤子 | 喃語、泣き声、寝息としぐさの説明だけ。意味のある単語を足さない |
| 男児 / 女児 | 短く素朴な子供の言葉 |
| 狼 | 鳴き声と唸り声。必要な場合だけ括弧で行動を補う |
| ゴブリン | 粗野。一人称は I。原文の語尾「ゴブ」は、英語でも語尾の口癖として残す（表記は第13節で決める）。くどくしない |
| ハーピー | 粗暴で素っ気ない。短い言い切り |
| スフィンクス | 落ち着いた分析と、人を試すような面白がり。謎、問い、長い時間の語 |
| ミノタウロス | 口数が少なく、重く短い。ときどき鼻を鳴らす音を入れる |
| 翼人盗賊 | 乱暴に近く、美しく強い体を自慢する |

ハーピー、スフィンクス、ミノタウロス、ゴブリンの口調の文には、原文と同じく、その種族の体を前提にした描写を足さない。肉体交換で別の体に入ることがあるため。

## 8. 文体と世界観の語彙

- 原文の方針と同じく、現代的すぎる語彙、ネットの俗語、メタ表現は使わない。村、祭、畑、祈り、魔素、神、奇跡などの語彙に寄せる。
- ログと用語辞典の文は、原文と同じく**淡々とした記録の文体**にする。異常な出来事でも、驚きや説明を足さない。
- 原文が説明していない由来や意味を、訳文で説明しない（第3節）。
- セリフは説明文ではなく、本人の発話として訳す。

## 9. 用語集（案）

9.0 の語は確定、9.1 以降はすべて案。案の語は、ローカライズ担当者の確認後に 9.0 へ移す。

### 9.0 確定（`Readme_en.txt` で使用済み）

説明書の英語版で、すでにこの訳語を使っている。ゲーム本体もこれに揃える。

| 原文 | 英語 |
| --- | --- |
| 魔素 | mana |
| 体力 / メンタル / 幸福度 | Stamina / Mental / Happiness |
| 筋力 / 耐久 / 器用 / 魔力 / 魅力 | Strength / Endurance / Dexterity / Magic / Charm |
| 知力 / 勤勉 / 倫理 / 勇気 / 好色 | Intelligence / Diligence / Ethics / Courage / Lust |
| 肉体性別 / 精神性別 | body sex / mind sex |
| 秘宝 | treasure |
| 交換の奇跡 / 交換の奇跡・強 | Miracle of Exchange / Greater Miracle of Exchange |
| 癒しの奇跡 / 酒杯の奇跡 / 宴会の奇跡 / 狂宴の奇跡 | Healing / Wine Cup / Banquet / Revelry（いずれも「〜 miracle」の形で使う） |
| 巫女 / 太陽の巫女 | Shrine maiden / Sun Shrine Maiden |
| 神官・シスター | Priest / Sister |
| 不殺 / 文明忌避 / 狂信 / 酒豪 / 繊細な指 | No Killing / Shuns Civilization / Fanatic / Heavy Drinker / Delicate Fingers |
| 村史 / 個人記録 / 家系図 / 台帳 | village chronicle / personal record / Family Tree / ledger |
| 用語検索 | glossary search |
| 作戦会議 / 迎撃開始 | War Council / Start Defense |
| 迎撃 / 籠城 / 射撃 / 火砲 / 罠作成 | Intercept / Hold Out / Shoot / Cannon / Trap Making |
| 営倉 / 牢獄 / 櫓 / 木柵 / 魔導工廠 | guardhouse / prison / watchtower / wooden palisade / magic arsenal |
| 虜囚 / 荒廃 | Imprisoned / ruin |
| 自動割り振り / 固定 | Auto-assign / Lock |

行動（仕事）の名前も `Readme_en.txt` の「Action aptitudes」の表（Farming、Hunting、Foraging、Piecework など）に揃える。

### 9.1 資源と仕組み

| 原文 | 英語（案） |
| --- | --- |
| 食料 / 資材 / 資金 | Food / Materials / Funds |
| 神威 | Divine Might |
| 技術 / 治安 / 名声 | Tech / Security / Fame |
| 規模 | Village Scale |
| 名もなき小集落 | Nameless Hamlet |
| 小さな開拓村 | Small Frontier Village |
| 辺境の村 | Border Village |
| 旅人の立ち寄る村 | Wayfarers' Stop |
| 豊かな村 | Rich Village |
| 繁栄した郷村 | Prosperous Township |
| 自治集落 | Autonomous Settlement |
| 奇跡 | Miracle |
| 過去帳 | Register of the Departed |

規模称号の英語は、画像のファイル名（`images/village-scale-0X-*.webp`）の英語と揃うよう選んである。

### 9.2 信仰と勢力

| 原文 | 英語（案） |
| --- | --- |
| 新しき神 | the New God |
| 古き神 | the Old Gods |
| 異端 / 異端審問 / 異端審問官 | Heresy / heresy inquiry / Inquisitor |
| 聖征 / 聖征軍 / 聖征騎士団 | Holy Campaign / Holy Host / Knights of the Holy Campaign |
| 巡礼騎士団 | Pilgrim Knights |
| 聖騎士 / 聖女 | Holy Knight / Holy Maiden |
| 礼拝堂 | Chapel |
| 復活祭 | Festival of Rising |
| 夏至祭 / 収穫祭 / 星霜祭 / 新年祭 | Midsummer Festival / Harvest Festival / Starfrost Festival / New Year Festival |

### 9.3 黙示録

| 原文 | 英語（案） |
| --- | --- |
| 黙示録 | the Apocalypse |
| 七つの災厄 | the Seven Calamities |
| 第一の角笛が吹かれた | The First Horn Sounds |
| 黙示録の四騎士 | the Four Horsemen of the Apocalypse |
| 《飢餓》《疫病》《戦争》《支配》 | 《Famine》《Pestilence》《War》《Alignment》 |
| 光の柱 / 曝露 | Pillar of Light / Exposure |
| 裁きの光 | Light of Judgment |
| 塩の柱 | Pillar of Salt |
| バッカスの黄金像 | Golden Statue of Bacchus |

### 9.4 奇跡

交換・癒し・酒杯・宴会・狂宴の奇跡は 9.0 で確定している。

| 原文 | 英語（案） |
| --- | --- |
| 豊穣の奇跡 | Miracle of Abundance |
| マナの奇跡 | （第13節で決める） |
| クピドの奇跡 | Miracle of Cupid |
| 清拭の奇跡 | Miracle of Cleansing |
| 戦神の奇跡、火星の加護 | Miracle of the War God, Blessing of the Red Star |
| 竈女神の奇跡 | Miracle of the Hearth Goddess |
| 常春の奇跡 / 旅人の奇跡 / 出立の奇跡 | Miracle of Eternal Spring / Miracle of the Wayfarer / Miracle of Departure |
| ミダスの奇跡 / 市場の奇跡 / 雷霆の奇跡 | Miracle of Midas / Miracle of the Market / Miracle of the Thunderbolt |
| 騒擾の奇跡 / 稀人の奇跡 | Miracle of Tumult / Miracle of Rare Guests |

### 9.5 秘宝

| 原文 | 英語（案） |
| --- | --- |
| 松かさの杖 | Pinecone Staff |
| 牧神の管笛 | Pipes of the Shepherd God |
| 豊穣の角 | Horn of Plenty |
| 黄金の林檎 / 黄金の矢 / 黄金の仮面 | Golden Apple / Golden Arrow / Golden Mask |
| 伝令神の手形 | Herald God's Pass |
| 蛇の巻き付いた杖 | Serpent-Wound Staff |
| クロノスの秘薬 | Elixir of Chronos |
| クロトの糸束 / ラケシスの糸車 / ラケシスの神籤 | Clotho's Skein / Lachesis's Spinning Wheel / Lachesis's Lot |
| 冥王妃の神像 | Statue of the Underworld Queen |
| 腕の無い天使像 | Armless Angel Statue |
| 告天使の絵画 | Painting of the Heralding Angel |
| 死者の書 | Book of the Dead |
| 悍ましい肖像画 | Hideous Portrait |
| 奇妙な計算機械 | Strange Calculating Machine |
| 老神官の石像 | Stone Statue of the Old Priest |
| ドライアドの果実 / ゴブリンの彫像 | Dryad's Fruit / Goblin Statuette |
| アルカディアの神酒 | Divine Wine of Arcadia |
| アンブロシア / ネクタル | Ambrosia / Nectar |
| 混沌錬金窯 | Chaos Alchemy Kiln |

### 9.6 種族

| 原文 | 英語（案） |
| --- | --- |
| 人間 / 半神 | Human / Demigod |
| 翼人 | Wingfolk |
| アルセイド / ネレイド / ドライアド | Alseid / Nereid / Dryad |
| アラクニド | （第13節で決める） |
| 妖精 / ゴーゴン / マンティコア | Fairy / Gorgon / Manticore |
| エクイナ / セントール | Equina / Centaur |
| サテュロス / メナド | Satyr / Maenad |
| ゴブリン / ハーピー / キュクロプス / ミノタウロス / スフィンクス / 狼 | Goblin / Harpy / Cyclops / Minotaur / Sphinx / Wolf |
| 黙示録の騎士 | Horseman of the Apocalypse |

### 9.7 特性（抜粋）

| 原文 | 英語（案） |
| --- | --- |
| 光輪 / 飛行 / 神聖 | Halo / Flight / Sanctity |
| 光合成 / 緑の指 | Photosynthesis / Green Fingers |
| 精霊体 | Spirit Body |
| 北風の加護 / 西風の加護 / 南風の加護 / 東風の加護 | Blessing of the North Wind / West Wind / South Wind / East Wind |
| 月の巫女 / 梟の巫女 / 大地の巫女 | Moon Shrine Maiden / Owl Shrine Maiden / Earth Shrine Maiden（9.0 の Sun Shrine Maiden に揃える） |
| 石化 / 邪眼 / 蛇髪 | Petrification / Evil Eye / Serpent Hair |
| 半人半馬 / 健脚 / 糸吐き | Half-Horse / Fleet-Footed / Silk Spinner |

## 10. ネタバレの方針

説明書（`Readme.txt` と英語版の `Readme_en.txt`）は、未プレイの人が先に読む前提で、終盤の内容（黙示録、黄金像、七つの災厄の後など）を伏せている。説明書を直すときも同じ方針を守り、伏せている内容を補わない。ゲーム本体の文は、この方針の対象外とする。

## 11. 画面への収まり

英語は日本語より長くなりやすい。ボタン、表の欄、モーダルの見出しで文字があふれる場合は、意味を落とさない範囲で略す。略し方に迷う語は報告する。訳した後は、ブラウザで主要な画面（村人一覧、奇跡、秘宝、襲撃の作戦会議、用語辞典）を開いて、はみ出しを確認する。

## 12. 人名

- 村人、訪問者、襲撃者の名前の一覧（`js/data/nameData.js`）の扱いは、第13節で決める。
- 子の命名の入力は、現在「かな・カタカナ・漢字・英数字」に限られている。英語版では入力の規則の見直しが必要になる。これは翻訳ではなく実装の作業として扱う。

## 13. 未決定事項

| 項目 | 決めること |
| --- | --- |
| 用語辞典の見出し | 見出しを英語にするか。英語にする場合、画面の語と辞典をつなぐ実装をどうするか（第2節） |
| マナの奇跡 | 食料を得る奇跡なので、聖書の Manna と読める。Mana にするか、Manna にするか、別の語にするか |
| アラクニド | 英語の arachnid はクモ類全般の学名と同じ。そのまま使うか、別の語にするか |
| 稀人の奇跡 | 「稀人（まれびと）」は日本の民俗学の語（異界から訪れる来訪神）。Rare Guests のように意味で訳すか、Marebito と音で移すか |
| ゴブリンの口癖「ゴブ」 | 英語での表記（例: "...gob."）と頻度 |
| 人名 | 音を移すか、英語圏の名前に置き換えるか、そのまま使うか |
| 《支配》以外の言語 | 英語以外の言語で Alignment をどう表記するか |
| 性別で選ばれる呼び名 | 夫／妻などを、英語版でも肉体の性別で選ぶままにするか（第4節の6） |
| 奇跡の名前の形 | `Readme_en.txt` は "Miracle of Exchange" と "the Healing and Wine Cup miracles" の二つの形を使っている。画面の奇跡名をどちらの形に統一するか |

## 14. 作業後の確認

- [ ] `${...}`、HTML のタグ、改行が原文と同じ数だけ残っている。
- [ ] 変更した JavaScript のファイルが `node --check` を通る。
- [ ] 第3節で伏せた名前が、訳文と訳注のどこにも出ていない。
- [ ] 第3節の「避ける英語」が使われていない。
- [ ] 代名詞と性別のある名詞が、第4節に沿っている。
- [ ] スキップした箇所を第5節の形式で報告した。
- [ ] 《Alignment》の表記が第6節に沿っている。
- [ ] 用語集にない語を勝手に訳さず、報告した。
- [ ] ブラウザで主要な画面を開き、文字のはみ出しがない。
