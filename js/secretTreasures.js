import { canExchangeBody, doExchange } from "./exchange.js";
import { createRandomVisitorOfType } from "./createVillagers.js";
import { refreshJobTable } from "./domain/jobTables.js";
import { recordDryadFruitHistory, recordMarriageHistory } from "./history.js";
import {
  SERPENT_STAFF_BODY_TRAITS,
  SERPENT_STAFF_MIND_TRAITS,
  formatMiracleStyleOptionLabel,
  openExchangeModal,
  openPanFluteExchangeModal,
  renderMiracleStylePreview,
  showMarriageMiracleModal,
  showMiracleResultModal,
  sortMiracleStyleTargets
} from "./miracles.js";
import { avoidCurrentRaidWithMessengerPass, canAvoidCurrentRaidWithMessengerPass, isMessengerPassBlockedByApocalypse, startRaidEvent } from "./raidStart.js";
import { addRelationship, removeRelationship, addSpouseRelationships, raiseMutualFriendshipTo } from "./relationships.js";
import {
  canUseAnnunciationPaintingOn,
  growPersonToAdultAge,
  scheduleAnnunciationPaintingPregnancy
} from "./reproduction.js";
import { clampValue, round3 } from "./util.js";
import { applyPortraitToElement } from "./data/portraitAtlas.js";
import { updateUI } from "./ui.js";
import { addAcquiredStat, syncEffectiveStats, syncSeasonBlessingStats } from "./domain/statLayers.js";
import { hasActiveBuildingFlag } from "./domain/buildingState.js";
import { MESSENGER_PASS_SECRET_TREASURE_ID } from "./data/tutorialData.js";
import { getCaptives } from "./captives.js";
import { getDialogueLine } from "./dialogue/dialogueEngine.js";
import { getActiveVillagers, getVillagersIncludingSaltPillar, isPetrified, PETRIFIED_TRAIT } from "./domain/apocalypseRules.js";
import { releasePetrification } from "./apocalypse.js";
import { FOUR_LEGGED_TRAIT } from "./domain/speciesTraits.js";
import { checkWishCompletion } from "./wishes.js";
import { GAME_MODE_GOBLIN, GAME_MODE_NORMAL, isGoblinMode } from "./domain/gameMode.js";
import { grantBacchusProtection } from "./earnestPrayer.js";
import { getSummonableLachesisEntries, hasLachesisEntries } from "./lachesisLedger.js";
import { applyLachesisLedger, openLachesisLotModal } from "./lachesisTreasures.js";
import { canUseBookOfTheDeadOn, getReincarnationCandidates, openBookOfTheDeadModal } from "./bookOfTheDead.js";
import { createStatusDetailSelectRow } from "./personStatusDetail.js";
import { getPersonMark, setPersonOptionLabel } from "./personMarks.js";
import { createTargetLabelHeader } from "./targetFilterModal.js";
import { canUseClothoSkeinOn, openClothoSkeinModal } from "./clothoSkein.js";

const SEASON_TRAITS_TO_REMOVE = ["夏", "秋", "冬", "冷夏", "飛蝗", "厳冬"];
const BAD_BODY_TRAITS = ["負傷", "重体", "疲労", "過労", "飢餓", "凍え", "疫病", "産褥", "毒", "危篤"];
const BAD_MIND_TRAITS = ["心労", "抑鬱"];
export const PINECONE_STAFF_SECRET_TREASURE_ID = "pinecone_staff";
export const DRYAD_FRUIT_SECRET_TREASURE_ID = "dryad_fruit";
export const ANNUNCIATION_PAINTING_SECRET_TREASURE_ID = "annunciation_painting";
export const GOBLIN_STATUE_SECRET_TREASURE_ID = "goblin_statue";
export const LACHESIS_LOT_SECRET_TREASURE_ID = "lachesis_lot";
// ラケシスの糸車。旧名「ラケシスの台帳」の頃の保存データを読めるよう、IDは元のまま使う。
export const LACHESIS_LEDGER_SECRET_TREASURE_ID = "lachesis_ledger";
export const BOOK_OF_THE_DEAD_SECRET_TREASURE_ID = "book_of_the_dead";
export const ARCADIA_NECTAR_SECRET_TREASURE_ID = "arcadia_nectar";
export const CLOTHO_SKEIN_SECRET_TREASURE_ID = "clotho_skein";
const SECRET_TREASURE_SELL_PRICES = {
  persephone_statue: 300,
  abundance_horn: 300,
  armless_angel: 200,
  [ANNUNCIATION_PAINTING_SECRET_TREASURE_ID]: 200,
  golden_arrow: 150,
  golden_apple: 150,
  ambrosia: 300,
  nectar: 50,
  strange_calculator: 300,
  serpent_staff: 500,
  chronos_elixir: 500,
  old_priest_statue: 100,
  [DRYAD_FRUIT_SECRET_TREASURE_ID]: 100,
  [PINECONE_STAFF_SECRET_TREASURE_ID]: 50,
  pan_flute: 100,
  grotesque_portrait: 200,
  golden_mask: 500,
  [MESSENGER_PASS_SECRET_TREASURE_ID]: 50,
  [GOBLIN_STATUE_SECRET_TREASURE_ID]: 100,
  [LACHESIS_LOT_SECRET_TREASURE_ID]: 100,
  [LACHESIS_LEDGER_SECRET_TREASURE_ID]: 500,
  [BOOK_OF_THE_DEAD_SECRET_TREASURE_ID]: 200,
  [ARCADIA_NECTAR_SECRET_TREASURE_ID]: 300,
  [CLOTHO_SKEIN_SECRET_TREASURE_ID]: 100
};
const DISABLED_RANDOM_SECRET_TREASURE_IDS = new Set([
  PINECONE_STAFF_SECRET_TREASURE_ID
]);
// 混沌錬金窯でしか作れない秘宝。発見・行商人・冒険者クエストなどの秘宝テーブルには出さない。
const ALCHEMY_ONLY_SECRET_TREASURE_IDS = new Set([
  ARCADIA_NECTAR_SECRET_TREASURE_ID,
  LACHESIS_LEDGER_SECRET_TREASURE_ID
]);

function getVillagers(village, includeSaltPillar = false) {
  return includeSaltPillar ? getVillagersIncludingSaltPillar(village) : getActiveVillagers(village);
}

function randFrom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function pickTwoRandom(items) {
  if (items.length < 2) return [];
  const firstIndex = Math.floor(Math.random() * items.length);
  let secondIndex = Math.floor(Math.random() * (items.length - 1));
  if (secondIndex >= firstIndex) secondIndex += 1;
  return [items[firstIndex], items[secondIndex]];
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getBodyExchangeCandidates(village) {
  return [
    ...getVillagers(village, true),
    ...getCaptives(village),
    ...(Array.isArray(village.visitors) ? village.visitors : []),
    ...(Array.isArray(village.raidEnemies) ? village.raidEnemies : [])
  ].filter(canExchangeBody);
}

function getPanFluteCandidates(village) {
  return getBodyExchangeCandidates(village);
}

function pickPanFlutePairs(village) {
  const outsiders = [
    ...getCaptives(village),
    ...(Array.isArray(village.visitors) ? village.visitors : []),
    ...(Array.isArray(village.raidEnemies) ? village.raidEnemies : [])
  ].filter(canExchangeBody);
  const selected = [];
  if (outsiders.length > 0) selected.push(randFrom(outsiders));

  const remaining = getPanFluteCandidates(village).filter(person => !selected.includes(person));
  selected.push(...shuffled(remaining).slice(0, 6 - selected.length));

  const pairedTargets = shuffled(selected);
  return [
    [pairedTargets[0], pairedTargets[1]],
    [pairedTargets[2], pairedTargets[3]],
    [pairedTargets[4], pairedTargets[5]]
  ];
}

function forceMarriage(a, b, village) {
  removeRelationship(a, "恋人", b);
  removeRelationship(b, "恋人", a);
  addRelationship(a, "既婚");
  addRelationship(b, "既婚");
  addSpouseRelationships(a, b);
  recordMarriageHistory(village, a, b, { source: "秘宝" });
  a.happiness = clampValue(a.happiness + 50, 0, 100);
  b.happiness = clampValue(b.happiness + 50, 0, 100);
  raiseMutualFriendshipTo(a, b, 60);
  village.log(`【秘宝】黄金の矢により${a.name}と${b.name}が結ばれました`);
}

function showSecretTreasureResult(village, title, message, people = [], options = {}) {
  showMiracleResultModal(village, title, message, people, { allowEmpty: true, ...options });
}

/** ゴブリンの彫像: ゴブリンモードと通常のモードを切り替える。彫像そのものは残る。 */
function applyGoblinStatue(village) {
  const toGoblin = !isGoblinMode(village);
  village.gameMode = toGoblin ? GAME_MODE_GOBLIN : GAME_MODE_NORMAL;
  village.log(`【秘宝】ゴブリンの彫像を使いました。${toGoblin ? "ゴブリンモード" : "通常のモード"}になりました`);
  showSecretTreasureResult(
    village,
    "ゴブリンの彫像",
    toGoblin ? "彫像の目に濁った光が灯りました。" : "彫像の目から光が消えました。",
    getVillagers(village),
    { dialogue: { scene: "secretTreasure", key: toGoblin ? "goblinStatueToGoblin" : "goblinStatueToNormal" } }
  );
}

const ARCADIA_NECTAR_PROTECTION_MONTHS = 12;

/** アルカディアの神酒: 村特性「加護」を1年付与する。 */
function applyArcadiaNectar(village) {
  const canceledRaid = grantBacchusProtection(village, ARCADIA_NECTAR_PROTECTION_MONTHS);
  village.log(`【秘宝】アルカディアの神酒を使いました。村特性「加護」を${ARCADIA_NECTAR_PROTECTION_MONTHS}か月付与${canceledRaid ? "、襲撃予約を解除" : ""}`);
  showSecretTreasureResult(
    village,
    "アルカディアの神酒",
    "楽園の神酒の香りが村を包み、バッカスの加護が降りました。",
    getVillagers(village)
  );
}

/** 所持している秘宝を1つ取り除く。対象を別画面で選ぶ秘宝が、選び終えた時に呼ぶ。 */
function consumeSecretTreasureById(village, id) {
  const secretTreasures = ensureSecretTreasures(village);
  // 末尾の1個を取り除き、同じ秘宝が残る時は秘宝画面での並び位置を保つ。
  const index = secretTreasures.findLastIndex(entry => getSecretTreasureDefinition(entry)?.id === id);
  if (index >= 0) secretTreasures.splice(index, 1);
  village.secretTreasures = secretTreasures;
}

function restoreBadStatus(person, village, options = {}) {
  const recovered = [];
  // 石化は月数と行動の戻し方が他の状態異常と違うため、専用の処理で解く。
  if (releasePetrification(person, village)) recovered.push(PETRIFIED_TRAIT);
  const excludedTraits = Array.isArray(options.excludeTraits) ? options.excludeTraits : [];
  const includedBodyTraits = Array.isArray(options.includeBodyTraits) ? options.includeBodyTraits : BAD_BODY_TRAITS;
  const includedMindTraits = Array.isArray(options.includeMindTraits) ? options.includeMindTraits : BAD_MIND_TRAITS;
  person.bodyTraits = Array.isArray(person.bodyTraits) ? person.bodyTraits : [];
  person.mindTraits = Array.isArray(person.mindTraits) ? person.mindTraits : [];

  includedBodyTraits.forEach(trait => {
    if (excludedTraits.includes(trait)) return;
    if (!person.bodyTraits.includes(trait)) return;
    recovered.push(trait);
    person.bodyTraits = person.bodyTraits.filter(item => item !== trait);
    if (trait === "産褥") person.postpartumMonths = 0;
  });

  includedMindTraits.forEach(trait => {
    if (excludedTraits.includes(trait)) return;
    if (!person.mindTraits.includes(trait)) return;
    recovered.push(trait);
    person.mindTraits = person.mindTraits.filter(item => item !== trait);
  });

  if (options.fullHp) person.hp = 100;
  syncEffectiveStats(person);
  refreshJobTable(person, village);
  if (!person.actionTable.includes(person.action)) {
    person.action = person.actionTable.includes("休養") ? "休養" : (person.actionTable[0] || "なし");
  }
  return recovered;
}

function restoreLowVitals(person) {
  const recovered = [];
  if ((Number(person.hp) || 0) <= 33) {
    person.hp = 34;
    recovered.push("体力を34まで回復");
  }
  if ((Number(person.mp) || 0) <= 33) {
    person.mp = 34;
    recovered.push("メンタルを34まで回復");
  }
  return recovered;
}

function applyEverSpring(village) {
  village.villageTraits = (village.villageTraits || []).filter(trait => !SEASON_TRAITS_TO_REMOVE.includes(trait));
  village.apocalypseLocustMonths = null;
  if (!village.villageTraits.includes("春")) village.villageTraits.push("春");
  syncSeasonBlessingStats(village);
  village.log("【秘宝】冥王妃の神像を使いました。村に常春の気配が定着しました");
  showSecretTreasureResult(village, "冥王妃の神像", "村に穏やかな春の気配が定着しました。", getVillagers(village));
}

function applyAbundance(village) {
  village.villageTraits = village.villageTraits || [];
  village.villageTraits.push("豊穣");
  village.log("【秘宝】豊穣の角を使いました。対象生産の成果と醸造の食料獲得2倍を1ヶ月付与");
  showSecretTreasureResult(village, "豊穣の角", "畑と森、水辺と蔵に豊かな気配が満ちました。", getVillagers(village));
}

function applyNike(village) {
  getVillagers(village).forEach(person => {
    person.mindTraits = Array.isArray(person.mindTraits) ? person.mindTraits : [];
    if (!person.mindTraits.includes("ニケ")) {
      person.mindTraits.push("ニケ");
    }
    person.nikeMonths = 0;
    syncEffectiveStats(person);
    refreshJobTable(person, village);
  });
  village.log("【秘宝】腕の無い天使像を使いました。村人全員にニケを付与しました");
  showSecretTreasureResult(village, "腕の無い天使像", "村人たちに勝利を呼ぶ気配が宿りました。", getVillagers(village));
}

function applyAnnunciationPainting(village, target) {
  if (!scheduleAnnunciationPaintingPregnancy(village, target)) return false;
  showSecretTreasureResult(
    village,
    "告天使の絵画",
    `${target.name}のもとへ、絵画の告天使が神秘の受胎を告げました。`,
    [target]
  );
  return true;
}

function canUsePortraitOn(person) {
  return (Number(person?.eth) || 0) >= 2;
}

function applyGrotesquePortrait(village, target) {
  const ethLoss = clampValue(round3((Number(target.eth) || 0) - 1), 0, 100);
  target.mindTraits = Array.isArray(target.mindTraits) ? target.mindTraits : [];
  if (!target.mindTraits.includes("肖像")) {
    target.mindTraits.push("肖像");
  }
  target.portraitEthLoss = ethLoss;
  target.portraitMonths = 0;
  syncEffectiveStats(target);
  refreshJobTable(target, village);
  village.log(`【秘宝】悍ましい肖像画を${target.name}に使いました。倫理-${ethLoss}、魅力+${ethLoss}`);
  showSecretTreasureResult(village, "悍ましい肖像画", `${target.name}の内に暗い美が宿りました。`, [target]);
}

function growToSixteen(person, village) {
  if (!growPersonToAdultAge(person, village, { targetAge: 16, announce: true, source: "クロノスの秘薬" })) return;
  village.log(`【秘宝】クロノスの秘薬により${person.name}は16歳まで成長しました`);
  showSecretTreasureResult(village, "クロノスの秘薬", `${person.name}は急速に成長し、若い姿を得ました。`, [person]);
}

function canUseChronosElixirOn(person) {
  return !Array.isArray(person?.bodyTraits) || !person.bodyTraits.includes(FOUR_LEGGED_TRAIT);
}

function applyPineconeStaff(village, pair) {
  const [personA, personB] = Array.isArray(pair) ? pair : [];
  if (!personA || !personB || personA === personB) return;

  doExchange(personA, personB, village, true, "秘宝");
  village.log(`【秘宝】松かさの杖により${personA.name}と${personB.name}が肉体交換`);
  openExchangeModal(personA, personB, {
    village,
    title: "松かさの杖",
    message: "松かさの杖がきしみ、二人の身体が入れ替わりました。"
  });
}

function showDryadFruitModal(target, line) {
  const overlay = document.getElementById("dryadFruitOverlay");
  const modal = document.getElementById("dryadFruitModal");
  const portrait = document.getElementById("dryadFruitPortrait");
  const name = document.getElementById("dryadFruitName");
  const dialogue = document.getElementById("dryadFruitDialogue");
  if (!overlay || !modal || !portrait || !name || !dialogue) return;

  portrait.setAttribute("aria-label", target.name || "肖像");
  applyPortraitToElement(portrait, target);
  name.textContent = `${target.name}:`;
  dialogue.textContent = line || "森の息吹が、新たな身体に静かに満ちていく。";
  overlay.style.display = "block";
  modal.style.display = "block";
}

export function closeDryadFruitModal() {
  const overlay = document.getElementById("dryadFruitOverlay");
  const modal = document.getElementById("dryadFruitModal");
  if (overlay) overlay.style.display = "none";
  if (modal) modal.style.display = "none";
}

function applyDryadFruit(village, target) {
  const previousRace = target.race || "人間";
  const previousBodyOwner = target.bodyOwner;
  const previousBodyOwnerId = target.bodyOwnerId;
  const dryad = createRandomVisitorOfType(
    "ドライアド",
    getVillagers(village).map(person => person.name)
  );
  if (!dryad) return false;

  doExchange(target, dryad, village, true, "ドライアドの果実", { recordHistory: false });
  target.bodyOwner = previousBodyOwner;
  target.bodyOwnerId = previousBodyOwnerId;
  recordDryadFruitHistory(village, target, { previousRace });
  village.log(`【秘宝】${target.name}がドライアドの果実を食べ、ドライアドの身体になりました`);
  showDryadFruitModal(target, getDialogueLine({
    character: target,
    scene: "secretTreasure",
    key: "dryadFruit"
  }));
  return true;
}

function getPublicBathBonus(village) {
  const flags = village.buildingFlags || {};
  return 5 + (Number(flags.publicBathRecoveryBonus) || 0);
}

function hasUsedOldPriestStatue(village) {
  const flags = village.buildingFlags || {};
  return Boolean(flags.usedOldPriestStatue) || (Number(flags.publicBathRecoveryBonus) || 0) > 0;
}

function hasActivePublicBath(village) {
  return hasActiveBuildingFlag(village, "hasPublicBath", "publicBath");
}

export const SECRET_TREASURES = [
  {
    id: "persephone_statue",
    name: "冥王妃の神像",
    desc: "常春の奇跡と同じ効果。季節系の村特性を取り除き、春に固定する。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.persephone_statue,
    use: applyEverSpring
  },
  {
    id: "abundance_horn",
    name: "豊穣の角",
    desc: "豊穣の奇跡と同じ効果。今月のみ農作業・伐採・狩猟・漁・採集の成果と醸造の食料獲得を2倍にする。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.abundance_horn,
    use: applyAbundance
  },
  {
    id: "armless_angel",
    name: "腕の無い天使像",
    desc: "村人全員に1ヶ月の間、精神特性「ニケ」を付与する。ニケ: 勇気+5。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.armless_angel,
    canUse: (village) => getVillagers(village).length > 0,
    blockedReason: "村人がいません",
    use: applyNike
  },
  {
    id: ANNUNCIATION_PAINTING_SECRET_TREASURE_ID,
    name: "告天使の絵画",
    desc: "村人1名に受胎の奇跡を与える。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[ANNUNCIATION_PAINTING_SECRET_TREASURE_ID],
    target: "villager",
    targetDetailKind: "exchange",
    targetFilter: canUseAnnunciationPaintingOn,
    targetBlockedReason: "人型種族・身体性別が女・肉体年齢16歳以上で、妊娠・産褥中でも妊娠予約中でもない村人が必要です",
    use: (village, target) => applyAnnunciationPainting(village, target)
  },
  {
    id: "golden_arrow",
    name: "黄金の矢",
    desc: "ランダムな村人2名にクピドの奇跡の効果を与える。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.golden_arrow,
    canUse: (village) => getVillagers(village).length >= 2,
    blockedReason: "村人が2名以上必要です",
    use: (village) => {
      const [a, b] = pickTwoRandom(getVillagers(village));
      forceMarriage(a, b, village);
      showMarriageMiracleModal(village, "黄金の矢", [[a, b]], {
        message: "秘宝の力により新たな夫婦が結ばれました。"
      });
    }
  },
  {
    id: "golden_apple",
    name: "黄金の林檎",
    desc: "襲撃を発生させる。襲撃中は使用不可。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.golden_apple,
    canUse: (village) => !village.pendingRaid && !village.villageTraits?.includes("襲撃中") && !(Array.isArray(village.raidEnemies) && village.raidEnemies.length > 0),
    blockedReason: "襲撃中または襲撃予約中は使用できません",
    use: (village) => {
      village.log("【秘宝】黄金の林檎を使いました。襲撃を呼び寄せます");
      closeSecretTreasureModal();
      showSecretTreasureResult(village, "黄金の林檎", "黄金の林檎の甘い香りが災いを呼び、村の外に不穏な影が集まりました。");
      startRaidEvent(village);
    }
  },
  {
    id: MESSENGER_PASS_SECRET_TREASURE_ID,
    name: "伝令神の手形",
    desc: "襲撃発生時に使用できる。使用すると、その襲撃をなかったことにする。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[MESSENGER_PASS_SECRET_TREASURE_ID],
    canUse: canAvoidCurrentRaidWithMessengerPass,
    blockedReason: (village) => isMessengerPassBlockedByApocalypse(village)
      ? "黙示録の第六・第七の災厄では使用できません"
      : "襲撃発生中のみ使用できます",
    use: (village) => avoidCurrentRaidWithMessengerPass(village, { consumeTreasure: false })
  },
  {
    id: "ambrosia",
    name: "アンブロシア",
    desc: "指定した村人1名の体力を100にし、負傷・重体・産褥・毒・石化などの状態異常を解除して行動可能にする。危篤は解除できない。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.ambrosia,
    target: "villager",
    curesPetrification: true,
    targetDetailKind: "body",
    use: (village, target) => {
      const recovered = restoreBadStatus(target, village, { fullHp: true, excludeTraits: ["危篤"] });
      village.log(`【秘宝】アンブロシアを${target.name}に使いました。体力100${recovered.length ? `、${recovered.join("・")}を解除` : ""}`);
      showSecretTreasureResult(village, "アンブロシア", `${target.name}の傷と疲れが癒されました。`, [target]);
    }
  },
  {
    id: "nectar",
    name: "ネクタル",
    desc: "指定した村人1名の体力とメンタルを40回復し、負傷・重体・疲労・過労・疫病・毒・石化・心労・抑鬱を解除する。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.nectar,
    target: "villager",
    curesPetrification: true,
    targetDetailKind: "nectar",
    use: (village, target) => {
      target.hp = clampValue((Number(target.hp) || 0) + 40, 0, 100);
      target.mp = clampValue((Number(target.mp) || 0) + 40, 0, 100);
      const recovered = restoreBadStatus(target, village, {
        includeBodyTraits: ["負傷", "重体", "疲労", "過労", "疫病", "毒"],
        includeMindTraits: ["心労", "抑鬱"]
      });
      village.log(`【秘宝】ネクタルを${target.name}に使いました。体力+40、メンタル+40${recovered.length ? `、${recovered.join("・")}を解除` : ""}`);
      showSecretTreasureResult(village, "ネクタル", `${target.name}の体力と心が癒されました。`, [target]);
    }
  },
  {
    id: "strange_calculator",
    name: "奇妙な計算機械",
    desc: "指定した村人1名の知力を永続的に5上げる。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.strange_calculator,
    target: "villager",
    use: (village, target) => {
      addAcquiredStat(target, "int", 5);
      refreshJobTable(target, village);
      village.log(`【秘宝】奇妙な計算機械を${target.name}に使いました。知力+5`);
      showSecretTreasureResult(village, "奇妙な計算機械", `${target.name}の内に新たな思考の歯車が噛み合いました。`, [target]);
    }
  },
  {
    id: "serpent_staff",
    name: "蛇の巻き付いた杖",
    desc: "指定した村人1名の負傷・重体・産褥・疫病・毒・石化・危篤・失望・絶望などの状態異常と、襲撃の後遺症である隻腕・隻眼・古傷・トラウマを解除し、体力・メンタルが33以下なら34まで回復する。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.serpent_staff,
    target: "villager",
    curesPetrification: true,
    targetDetailKind: "serpentStaff",
    use: (village, target) => {
      const recovered = restoreBadStatus(target, village, {
        includeBodyTraits: SERPENT_STAFF_BODY_TRAITS,
        includeMindTraits: SERPENT_STAFF_MIND_TRAITS
      });
      const vitalRecovered = restoreLowVitals(target);
      if (vitalRecovered.length) refreshJobTable(target, village);
      const details = [
        recovered.length ? `${recovered.join("・")}を解除` : "",
        ...vitalRecovered
      ].filter(Boolean);
      village.log(`【秘宝】蛇の巻き付いた杖を${target.name}に使いました${details.length ? `。${details.join("、")}` : ""}`);
      showSecretTreasureResult(village, "蛇の巻き付いた杖", `${target.name}に杖の力が巡りました。`, [target]);
      // 後遺症が癒えた月に達成を見る。肉体交換で叶えた場合と達成セリフを分けるため、癒した相手を渡す。
      checkWishCompletion(village, { healedIds: [target.id] });
    }
  },
  {
    id: "grotesque_portrait",
    name: "悍ましい肖像画",
    desc: "倫理が2以上の村人1名に使用可能。今月のみ精神特性「肖像」を付与し、倫理を1まで下げ、下がった分だけ魅力を上げる。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.grotesque_portrait,
    target: "villager",
    targetFilter: canUsePortraitOn,
    targetBlockedReason: "倫理が2以上の村人が必要です",
    use: (village, target) => applyGrotesquePortrait(village, target)
  },
  {
    id: "chronos_elixir",
    name: "クロノスの秘薬",
    desc: "時を加速させる秘薬。肉体年齢15または精神年齢15以下の村人に使用可能。該当する年齢を16まで成長させる。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.chronos_elixir,
    target: "childVillager",
    targetFilter: canUseChronosElixirOn,
    targetBlockedReason: "四足歩行を持たない若い村人が必要です",
    use: (village, target) => growToSixteen(target, village)
  },
  {
    id: DRYAD_FRUIT_SECRET_TREASURE_ID,
    name: "ドライアドの果実",
    desc: "村人1名をドライアドの身体にする。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[DRYAD_FRUIT_SECRET_TREASURE_ID],
    target: "villager",
    targetDetailKind: "exchange",
    includeSaltPillar: true,
    use: (village, target) => applyDryadFruit(village, target)
  },
  {
    id: "old_priest_statue",
    name: "老神官の石像",
    desc: "公衆浴場がある時に1回だけ使用可能。公衆浴場の毎月の体力・メンタル回復をそれぞれ+1する。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.old_priest_statue,
    canUse: (village) => hasActivePublicBath(village) && !hasUsedOldPriestStatue(village),
    blockedReason: (village) => {
      if (!hasActivePublicBath(village)) return "公衆浴場が必要です";
      if (hasUsedOldPriestStatue(village)) return "老神官の石像は使用済みです";
      return "使用条件を満たしていません";
    },
    use: (village) => {
      if (!village.buildingFlags) village.buildingFlags = {};
      village.buildingFlags.publicBathRecoveryBonus = (Number(village.buildingFlags.publicBathRecoveryBonus) || 0) + 1;
      village.buildingFlags.usedOldPriestStatue = true;
      village.log(`【秘宝】老神官の石像を使いました。公衆浴場の回復追加量+1（現在+${getPublicBathBonus(village)}）`);
      showSecretTreasureResult(village, "老神官の石像", "公衆浴場に古い祈りが染み込み、湯の癒やしが深まりました。");
    }
  },
  {
    id: PINECONE_STAFF_SECRET_TREASURE_ID,
    name: "松かさの杖",
    desc: "交換の奇跡・強と同じ効果。塩の柱状態を含む村人・捕虜・訪問者・襲撃者から2名を選び、肉体を交換する。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[PINECONE_STAFF_SECRET_TREASURE_ID],
    target: "exchangePair",
    targetDetailKind: "exchange",
    canUse: (village) => getBodyExchangeCandidates(village).length >= 2,
    blockedReason: "村人・捕虜・訪問者・襲撃者の合計が2名以上必要です",
    use: (village, pair) => applyPineconeStaff(village, pair)
  },
  {
    id: "pan_flute",
    name: "牧神の管笛",
    desc: "訪問者や襲撃者を含む村にいる人間6名をランダムに入れ替える。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.pan_flute,
    canUse: (village) => getPanFluteCandidates(village).length > 5,
    blockedReason: "村人・捕虜・訪問者・襲撃者の合計が6名以上必要です",
    use: (village) => {
      const pairs = pickPanFlutePairs(village);
      pairs.forEach(([personA, personB]) => doExchange(personA, personB, village, true, "秘宝"));
      const pairText = pairs.map(([personA, personB]) => `${personA.name}と${personB.name}`).join("、");
      village.log(`【秘宝】牧神の管笛により${pairText}が入れ替わりました`);
      openPanFluteExchangeModal(pairs, {
        title: "牧神の管笛",
        message: "笛の音に導かれ、三つの入れ替わりが村を揺らしました。"
      });
    }
  },
  {
    id: "golden_mask",
    name: "黄金の仮面",
    desc: "使用効果はないが、高く売ることができる秘宝。",
    sellPrice: SECRET_TREASURE_SELL_PRICES.golden_mask,
    canUse: () => false,
    blockedReason: "使用効果はありません"
  },
  {
    id: GOBLIN_STATUE_SECRET_TREASURE_ID,
    name: "ゴブリンの彫像",
    desc: "<strong>使ってもなくならない。</strong>ゴブリンモードのオン・オフを切り替える。出産時に有効なら、父がゴブリンの男児はゴブリンになり、器用・好色の素質は1.5倍、魅力・倫理は0.5倍。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[GOBLIN_STATUE_SECRET_TREASURE_ID],
    consumable: false,
    use: applyGoblinStatue
  },
  {
    id: LACHESIS_LOT_SECRET_TREASURE_ID,
    name: "ラケシスの神籤",
    desc: "ラケシスの運命帳に記された村人を1人選び、訪問者として呼び出す。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[LACHESIS_LOT_SECRET_TREASURE_ID],
    canUse: (village) => getSummonableLachesisEntries(village).length > 0,
    blockedReason: () => hasLachesisEntries()
      ? "呼び出せる村人がいません（すでに村にいるか、同じ名の者がいます）"
      : "ラケシスの運命帳に記された村人がいません",
    use: (village) => {
      closeSecretTreasureModal();
      openLachesisLotModal(village, {
        onSummoned: () => consumeSecretTreasureById(village, LACHESIS_LOT_SECRET_TREASURE_ID)
      });
      return false;
    }
  },
  {
    id: LACHESIS_LEDGER_SECRET_TREASURE_ID,
    name: "ラケシスの糸車",
    desc: "<strong>使ってもなくならない。</strong>村人1名の記録をラケシスの運命帳に紡ぎ込む。記された村人は別の村へ訪問者として現れることがある。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[LACHESIS_LEDGER_SECRET_TREASURE_ID],
    consumable: false,
    target: "villager",
    // 帳簿へ残す相手を見比べて選べるよう、選択欄の横に詳細ステータスを開くボタンを出す。
    use: (village, target) => applyLachesisLedger(village, target)
  },
  {
    id: BOOK_OF_THE_DEAD_SECRET_TREASURE_ID,
    name: "死者の書",
    desc: "妊娠・臨月の村人がいる時使用可能。村を去った者・亡くなった者を胎児へと転生させる。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[BOOK_OF_THE_DEAD_SECRET_TREASURE_ID],
    target: "villager",
    targetFilter: canUseBookOfTheDeadOn,
    targetBlockedReason: "妊娠・臨月で、まだ死者の書を使っていない村人が必要です",
    canUse: (village) => getReincarnationCandidates(village).length > 0,
    blockedReason: "転生させられる故人がいません",
    use: (village, target) => {
      closeSecretTreasureModal();
      openBookOfTheDeadModal(village, target, {
        onChosen: () => consumeSecretTreasureById(village, BOOK_OF_THE_DEAD_SECRET_TREASURE_ID)
      });
      return false;
    }
  },
  {
    id: ARCADIA_NECTAR_SECRET_TREASURE_ID,
    name: "アルカディアの神酒",
    desc: "酒気の霞で村を覆い保護し、村特性「加護」を1年付与する。加護の間は通常襲撃が発生しない。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[ARCADIA_NECTAR_SECRET_TREASURE_ID],
    use: applyArcadiaNectar
  },
  {
    id: CLOTHO_SKEIN_SECRET_TREASURE_ID,
    name: "クロトの糸束",
    desc: "妊娠・臨月の村人がいる時使用可能。生まれてくる子の性別と、双子として生まれるかを定める。",
    sellPrice: SECRET_TREASURE_SELL_PRICES[CLOTHO_SKEIN_SECRET_TREASURE_ID],
    target: "villager",
    targetFilter: canUseClothoSkeinOn,
    targetBlockedReason: "妊娠・臨月の村人が必要です",
    use: (village, target) => {
      closeSecretTreasureModal();
      openClothoSkeinModal(village, target, {
        onChosen: () => consumeSecretTreasureById(village, CLOTHO_SKEIN_SECRET_TREASURE_ID)
      });
      return false;
    }
  }
];

export function grantSecretTreasure(village, id) {
  const definition = SECRET_TREASURES.find(secretTreasure => secretTreasure.id === id || secretTreasure.name === id);
  if (!definition) return null;
  const secretTreasures = ensureSecretTreasures(village);
  secretTreasures.push({ id: definition.id });
  return definition;
}

export function grantRandomSecretTreasure(village, options = {}) {
  const [definition] = pickRandomSecretTreasureDefinitions(1, options);
  if (!definition) return null;
  return grantSecretTreasure(village, definition.id);
}

/** 秘宝テーブルに出る秘宝か。神籤は帳簿に村人が記されている時だけ加わる。 */
function isRandomSecretTreasureCandidate(definition) {
  if (DISABLED_RANDOM_SECRET_TREASURE_IDS.has(definition.id)) return false;
  if (ALCHEMY_ONLY_SECRET_TREASURE_IDS.has(definition.id)) return false;
  if (definition.id === LACHESIS_LOT_SECRET_TREASURE_ID) return hasLachesisEntries();
  return true;
}

/**
 * 秘宝テーブルから秘宝を選ぶ。allowedIds を渡すと、その中だけから選ぶ（イベントごとの品の大きさや見た目の制限）。
 */
export function pickRandomSecretTreasureDefinitions(count = 1, { allowedIds = null } = {}) {
  const candidates = SECRET_TREASURES.filter(definition =>
    isRandomSecretTreasureCandidate(definition) && (!allowedIds || allowedIds.has(definition.id)));
  return shuffled(candidates).slice(0, Math.max(0, Math.floor(Number(count) || 0)));
}

function ensureSecretTreasures(village) {
  if (Array.isArray(village.secretTreasures)) return village.secretTreasures;
  if (Array.isArray(village.treasures)) {
    village.secretTreasures = village.treasures;
    delete village.treasures;
    return village.secretTreasures;
  }
  village.secretTreasures = [];
  return village.secretTreasures;
}

function getSecretTreasureDefinition(entry) {
  const id = typeof entry === "string" ? entry : entry?.id;
  const name = typeof entry === "string" ? entry : entry?.name;
  return SECRET_TREASURES.find(secretTreasure => secretTreasure.id === id || secretTreasure.name === id || secretTreasure.name === name) || null;
}

function getSecretTreasureLabel(entry) {
  const definition = getSecretTreasureDefinition(entry);
  if (definition) return definition.name;
  if (typeof entry === "string") return entry;
  return entry?.name || entry?.id || "不明な秘宝";
}

function getTargetCandidates(village, definition) {
  // 石化を解ける秘宝は、石化した村人も対象に並べる。
  const villagers = definition.curesPetrification
    ? getVillagersIncludingSaltPillar(village).filter(person => getActiveVillagers(village).includes(person) || isPetrified(person))
    : getVillagers(village, definition.includeSaltPillar === true);
  let candidates = [];
  if (definition.target === "childVillager") {
    candidates = villagers.filter(person => (Number(person.bodyAge) || 0) <= 15 || (Number(person.spiritAge) || 0) <= 15);
  } else if (definition.target === "exchangePair") {
    candidates = getBodyExchangeCandidates(village);
  } else if (definition.target === "villager") {
    candidates = villagers;
  }
  if (typeof definition.targetFilter === "function") {
    candidates = candidates.filter(person => definition.targetFilter(person, village));
  }
  return candidates;
}

function isSecretTreasureUsable(village, definition) {
  if (!definition) return false;
  if (definition.canUse && !definition.canUse(village)) return false;
  if (definition.target && getTargetCandidates(village, definition).length === 0) return false;
  return true;
}

function getSecretTreasureBlockedReason(village, definition) {
  if (!definition) return "利用効果が定義されていません";
  if (definition.canUse && !definition.canUse(village)) {
    return typeof definition.blockedReason === "function"
      ? definition.blockedReason(village)
      : definition.blockedReason || "使用条件を満たしていません";
  }
  if (definition.target && getTargetCandidates(village, definition).length === 0) {
    return definition.targetBlockedReason || "対象になる村人がいません";
  }
  return "";
}

function getTargetOptionLabel(person, village) {
  const role = Array.isArray(village.villagers) && village.villagers.includes(person)
    ? "村人"
    : (getCaptives(village).includes(person)
      ? "捕虜"
      : (Array.isArray(village.visitors) && village.visitors.includes(person) ? "訪問者" : "襲撃者"));
  return `${person.name}${getPersonMark(person)}（${role} / 肉体${person.bodyAge ?? "-"}歳 / 精神${person.spiritAge ?? "-"}歳）`;
}

function renderTargetSelect(village, definition, container) {
  container.querySelectorAll(".secret-treasure-target-label").forEach(element => element.remove());
  container.querySelectorAll(".secret-treasure-target-preview").forEach(element => element.remove());
  if (!definition?.target) return;

  const detailKind = definition.targetDetailKind || "";
  const candidates = getTargetCandidates(village, definition);
  // 表示順は奇跡と同じ状態ソート。値は元のcandidates添字のまま保ち、使用処理と互換にする。
  const displayList = sortMiracleStyleTargets(candidates, detailKind)
    .map(person => ({ person, index: candidates.indexOf(person) }));
  const optionLabel = (person) => {
    if (detailKind) return formatMiracleStyleOptionLabel(person, detailKind);
    if (definition.target === "exchangePair") return getTargetOptionLabel(person, village);
    return `${person.name}${getPersonMark(person)}（肉体${person.bodyAge}歳 / 精神${person.spiritAge}歳）`;
  };

  const resolvePerson = value => (value === "" ? null : candidates[Number(value)] || null);
  const selects = [];
  if (definition.target === "exchangePair") {
    ["A", "B"].forEach(suffix => {
      const label = document.createElement("label");
      label.className = "secret-treasure-target-label";
      label.innerHTML = `<select id="secretTreasureTargetSelect${suffix}"></select>`;
      const select = label.querySelector("select");
      label.prepend(createTargetLabelHeader(`対象${suffix}:`, select, resolvePerson, village));
      const emptyOption = document.createElement("option");
      emptyOption.value = "";
      emptyOption.textContent = "(選択)";
      select.appendChild(emptyOption);
      displayList.forEach(({ person, index }) => {
        const option = document.createElement("option");
        option.value = String(index);
        setPersonOptionLabel(option, person, optionLabel);
        select.appendChild(option);
      });
      createStatusDetailSelectRow(select, () => resolvePerson(select.value), village);
      container.appendChild(label);
      selects.push(select);
    });
  } else {
    const label = document.createElement("label");
    label.className = "secret-treasure-target-label";
    label.innerHTML = `<select id="secretTreasureTargetSelect"></select>`;
    const select = label.querySelector("select");
    label.prepend(createTargetLabelHeader("対象を選択:", select, resolvePerson, village));
    displayList.forEach(({ person, index }) => {
      const option = document.createElement("option");
      option.value = String(index);
      setPersonOptionLabel(option, person, optionLabel);
      select.appendChild(option);
    });
    createStatusDetailSelectRow(select, () => resolvePerson(select.value), village);
    container.appendChild(label);
    selects.push(select);
  }

  if (!detailKind) return;

  // 奇跡と同じ選択後プレビュー。未選択の枠は null で渡す。
  const preview = document.createElement("div");
  preview.className = "miracle-preview secret-treasure-target-preview";
  container.appendChild(preview);
  const updatePreview = () => {
    const people = selects.map(select => {
      if (select.value === "") return null;
      return candidates[Number(select.value)] || null;
    });
    if (people.length === 2 && people[0] && people[0] === people[1]) people[1] = null;
    renderMiracleStylePreview(preview, people, detailKind);
  };
  selects.forEach(select => select.addEventListener("change", updatePreview));
  updatePreview();
}

// カード一覧で対象選択中の秘宝。定義idまたはラベルをキーにする。
let selectedTreasureKey = null;

function getSecretTreasureGroupKey(entry) {
  const definition = getSecretTreasureDefinition(entry);
  return definition ? definition.id : getSecretTreasureLabel(entry);
}

/**
 * 同じ秘宝をまとめ、代表エントリと所持数、末尾の所持位置を返す。並びは最初に手に入れた順。
 * 使用・売却では末尾の1個を取り除き、残りがある間はカードの並び位置を動かさない。
 */
function groupSecretTreasures(secretTreasures) {
  const groups = new Map();
  secretTreasures.forEach((entry, index) => {
    const key = getSecretTreasureGroupKey(entry);
    if (!groups.has(key)) {
      groups.set(key, { key, entry, index, count: 0 });
    }
    const group = groups.get(key);
    group.index = index;
    group.count++;
  });
  return [...groups.values()];
}

function createSecretTreasureItem(group, village) {
  const definition = getSecretTreasureDefinition(group.entry);
  const needsTarget = !!definition?.target;
  const isActive = group.key === selectedTreasureKey;
  const usable = isSecretTreasureUsable(village, definition);
  const reason = getSecretTreasureBlockedReason(village, definition);
  const sellPrice = Number(definition?.sellPrice) || 0;

  const div = document.createElement("div");
  div.className = `secret-treasure-item${isActive ? " active" : ""}`;
  div.innerHTML = `
    <div class="secret-treasure-item-header">
      <h4>${getSecretTreasureLabel(group.entry)}</h4>
      ${group.count > 1 ? `<span class="secret-treasure-count">所持数: ${group.count}</span>` : ""}
    </div>
    <div class="secret-treasure-desc">${definition ? definition.desc : "この秘宝はまだ利用効果が定義されていません。"}</div>
    <div class="secret-treasure-price">売却価格: 資金${sellPrice}</div>
    ${reason ? `<div class="secret-treasure-reason">使用不可: ${reason}</div>` : ""}
  `;

  if (isActive && needsTarget && usable) {
    renderTargetSelect(village, definition, div);
  }

  const actions = document.createElement("div");
  actions.className = "secret-treasure-actions";

  const useButton = document.createElement("button");
  useButton.type = "button";
  useButton.disabled = !usable;
  if (needsTarget && !isActive) {
    useButton.textContent = "対象選択";
    useButton.onclick = () => {
      selectedTreasureKey = group.key;
      renderSecretTreasureModal(village);
    };
  } else {
    // 使用そのものを行うボタンだけ金色にする。対象選択や売却のボタンは軽銀のまま。
    useButton.classList.add("secret-treasure-use-button");
    useButton.textContent = "使う";
    useButton.onclick = () => useSecretTreasureAt(village, group.index);
  }
  actions.appendChild(useButton);

  const sellButton = document.createElement("button");
  sellButton.type = "button";
  sellButton.textContent = "売る";
  sellButton.onclick = () => openSecretTreasureSellModal(village, group);
  actions.appendChild(sellButton);

  div.appendChild(actions);
  return div;
}

function renderSecretTreasureModal(village) {
  const content = document.getElementById("secretTreasureContent");
  if (!content) return;

  const secretTreasures = ensureSecretTreasures(village);
  if (secretTreasures.length === 0) {
    content.innerHTML = "<p>所持している秘宝はありません。</p>";
    return;
  }

  content.innerHTML = '<div class="secret-treasure-grid"></div>';
  const grid = content.querySelector(".secret-treasure-grid");
  groupSecretTreasures(secretTreasures).forEach(group => {
    grid.appendChild(createSecretTreasureItem(group, village));
  });
}

export function openSecretTreasureModal(village) {
  if (village.gameOver) {
    village.log("ゲームオーバー→秘宝利用不可");
    return;
  }
  ensureSecretTreasures(village);

  const overlay = document.getElementById("secretTreasureOverlay");
  const modal = document.getElementById("secretTreasureModal");
  if (!overlay || !modal) return;

  renderSecretTreasureModal(village);
  overlay.style.display = "block";
  modal.style.display = "block";
}

export function closeSecretTreasureModal() {
  const overlay = document.getElementById("secretTreasureOverlay");
  const modal = document.getElementById("secretTreasureModal");
  if (overlay) overlay.style.display = "none";
  if (modal) modal.style.display = "none";
}

function useSecretTreasureAt(village, index) {
  const secretTreasures = ensureSecretTreasures(village);
  const definition = getSecretTreasureDefinition(secretTreasures[index]);
  if (!isSecretTreasureUsable(village, definition)) {
    village.log(`【秘宝】${getSecretTreasureBlockedReason(village, definition)}`);
    renderSecretTreasureModal(village);
    return;
  }

  let target = null;
  if (definition.target === "exchangePair") {
    const candidates = getTargetCandidates(village, definition);
    const targetASelect = document.getElementById("secretTreasureTargetSelectA");
    const targetBSelect = document.getElementById("secretTreasureTargetSelectB");
    const personA = targetASelect?.value === "" ? null : candidates[Number(targetASelect?.value)];
    const personB = targetBSelect?.value === "" ? null : candidates[Number(targetBSelect?.value)];
    if (!personA || !personB || personA === personB) {
      village.log("【秘宝】交換する2人を選択してください");
      return;
    }
    target = [personA, personB];
  } else if (definition.target) {
    const candidates = getTargetCandidates(village, definition);
    const targetSelect = document.getElementById("secretTreasureTargetSelect");
    target = candidates[Number(targetSelect?.value || 0)];
    if (!target) {
      village.log("【秘宝】対象を選択してください");
      return;
    }
  }

  if (!window.confirm(`${definition.name}を使いますか？`)) return;
  const result = definition.use(village, target);
  if (result === false) return;
  // 使ってもなくならない秘宝（ゴブリンの彫像・ラケシスの糸車）は所持品に残す。
  if (definition.consumable !== false) secretTreasures.splice(index, 1);
  village.secretTreasures = secretTreasures;
  renderSecretTreasureModal(village);
  updateUI(village);
}

const SELL_OVERLAY_ID = "secretTreasureSellOverlay";
const SELL_MODAL_ID = "secretTreasureSellModal";

function closeSecretTreasureSellModal() {
  document.getElementById(SELL_OVERLAY_ID)?.remove();
  document.getElementById(SELL_MODAL_ID)?.remove();
}

/**
 * 売却画面。売る個数を選ぶと、売却益と売却後の資金を見せる。個数の初期値は1。
 * 同じ秘宝の末尾から取り除くので、残りがあればカードの位置は動かない。
 */
function openSecretTreasureSellModal(village, group) {
  const definition = getSecretTreasureDefinition(group.entry);
  if (!definition) {
    village.log("【秘宝】売却できない秘宝です");
    renderSecretTreasureModal(village);
    return;
  }
  closeSecretTreasureSellModal();
  const price = Number(definition.sellPrice) || 0;
  const max = group.count;

  const overlay = document.createElement("div");
  overlay.id = SELL_OVERLAY_ID;
  overlay.className = "secret-treasure-sell-overlay";
  const modal = document.createElement("div");
  modal.id = SELL_MODAL_ID;
  modal.className = "secret-treasure-sell-modal silver-ledger-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.innerHTML = `
    <div class="modal-header">秘宝の売却</div>
    <dl class="secret-treasure-sell-table">
      <dt>秘宝</dt><dd data-sell-name></dd>
      <dt>所持数</dt><dd>${max}個</dd>
      <dt>売却価格</dt><dd>1個につき資金${price}</dd>
      <dt>売る個数</dt>
      <dd class="secret-treasure-sell-count">
        <button type="button" data-sell-step="-1" aria-label="1個減らす">－</button>
        <input type="number" min="1" max="${max}" step="1" value="1" aria-label="売る個数">
        <button type="button" data-sell-step="1" aria-label="1個増やす">＋</button>
        <button type="button" data-sell-all>すべて</button>
      </dd>
      <dt>売却益</dt><dd data-sell-total></dd>
      <dt>資金</dt><dd data-sell-funds></dd>
    </dl>
    <div class="modal-buttons">
      <button type="button" data-sell-confirm>売却する</button>
      <button type="button" data-sell-cancel>やめる</button>
    </div>
  `;
  modal.querySelector("[data-sell-name]").textContent = definition.name;
  document.body.append(overlay, modal);

  const input = modal.querySelector("input");
  const getCount = () => Math.min(max, Math.max(1, Math.floor(Number(input.value)) || 1));
  const render = () => {
    const count = getCount();
    const funds = Number(village.funds) || 0;
    const total = price * count;
    modal.querySelector("[data-sell-total]").textContent = `資金+${total}（${count}個）`;
    modal.querySelector("[data-sell-funds]").textContent = `${funds} → ${clampValue(funds + total, 0, 99999)}`;
    modal.querySelector('[data-sell-step="-1"]').disabled = count <= 1;
    modal.querySelector('[data-sell-step="1"]').disabled = count >= max;
    modal.querySelector("[data-sell-all]").disabled = count >= max;
  };
  const setCount = count => {
    input.value = String(Math.min(max, Math.max(1, count)));
    render();
  };

  modal.querySelectorAll("[data-sell-step]").forEach(button => {
    button.addEventListener("click", () => setCount(getCount() + Number(button.dataset.sellStep)));
  });
  modal.querySelector("[data-sell-all]").addEventListener("click", () => setCount(max));
  input.addEventListener("input", render);
  input.addEventListener("change", () => setCount(getCount()));
  modal.querySelector("[data-sell-confirm]").addEventListener("click", () => {
    const count = getCount();
    closeSecretTreasureSellModal();
    sellSecretTreasures(village, group.key, definition, count);
  });
  modal.querySelector("[data-sell-cancel]").addEventListener("click", closeSecretTreasureSellModal);
  overlay.addEventListener("click", closeSecretTreasureSellModal);
  render();
  modal.querySelector("[data-sell-confirm]").focus();
}

function sellSecretTreasures(village, groupKey, definition, count) {
  const secretTreasures = ensureSecretTreasures(village);
  let sold = 0;
  for (let index = secretTreasures.length - 1; index >= 0 && sold < count; index--) {
    if (getSecretTreasureGroupKey(secretTreasures[index]) !== groupKey) continue;
    secretTreasures.splice(index, 1);
    sold++;
  }
  if (sold === 0) return;
  const total = (Number(definition.sellPrice) || 0) * sold;
  village.funds = clampValue((Number(village.funds) || 0) + total, 0, 99999);
  village.secretTreasures = secretTreasures;
  village.log(sold === 1
    ? `【秘宝売却】${definition.name}を売却しました。資金+${total}`
    : `【秘宝売却】${definition.name}を${sold}個売却しました。資金+${total}`);
  renderSecretTreasureModal(village);
  updateUI(village);
}
