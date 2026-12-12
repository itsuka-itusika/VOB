import { GOBLIN_RACE, isGoblinMode } from "./domain/gameMode.js";
import { Villager } from "./classes.js";
import { randChoice, randInt, clampValue, randFloat } from "./util.js";
import { getPortraitSpriteHtml } from "./data/portraitAtlas.js";
import {
  generateRandomName,
  isNameReserved,
  createRandomVillager,
  assignBodyMindTraits,
  assignHobby,
  determineSpeechType,
  selectPortraitByCharacter
} from "./createVillagers.js";
import { refreshJobTable } from "./domain/jobTables.js";
import { addNonHousePopLimitBonus } from "./domain/buildingState.js";
import {
  ALSEID_PORTRAIT_FILES,
  ARACHNID_PORTRAIT_FILES,
  BABY_FEMALE_PORTRAIT_KEY,
  BABY_MALE_PORTRAIT_KEY,
  CENTAUR_PORTRAIT_FILES,
  CYCLOPS_PORTRAIT_FILES,
  DRYAD_PORTRAIT_FILES,
  EQUINA_PORTRAIT_FILES,
  GOBLIN_PORTRAIT_FILES,
  GORGON_PORTRAIT_FILES,
  HARPY_PORTRAIT_FILES,
  MAENAD_PORTRAIT_FILES,
  NEREID_PORTRAIT_FILES,
  SATYR_PORTRAIT_FILES,
  WOLF_PUP_PORTRAIT_KEY,
  WINGED_PORTRAIT_FILES
} from "./data/portraitPaths.js";
import { getRaiderTypeByType } from "./data/raidData.js";
import { getBaseStat, setBaseStat, setBaseStatsFromEffective, syncEffectiveStats } from "./domain/statLayers.js";
import { IMMATURE_MIND_TRAIT, OLD_WOLF_TRAIT, syncWolfSpeciesTraits, WILD_MIND_TRAIT, YOUNG_WOLF_TRAIT } from "./domain/speciesTraits.js";
import { getRaiderSpeechType, isSpeciesSpeechType } from "./domain/raiderSpeechTypes.js";
import { recordAdulthoodHistory, recordBirthHistory, recordPregnancyHistory } from "./history.js";
import { addRelationship, checkHasRelationship, entryMatchesPerson, getRelationshipEntries, getRelationshipTargetId } from "./relationships.js";
import { getDialogueLine } from "./dialogue/dialogueEngine.js";
import { isSaltPillar } from "./domain/apocalypseRules.js";
import { isCaptive } from "./captives.js";
import { applyFairyBlessing, copySeasonBlessing, FAIRY_RACE } from "./domain/seasonBlessings.js";

const HUMANOID_RACES = new Set(["人間", "ゴブリン", "ハーピー", "半神", "キュクロプス", "ミノタウロス", "翼人", "アルセイド", "ネレイド", "ドライアド", "アラクニド", "エクイナ", "サテュロス", "メナド", "セントール", "妖精", "ゴーゴン"]);
const FEMALE_FIXED_RACES = new Set(["ハーピー", "翼人", "アルセイド", "ネレイド", "ドライアド", "アラクニド", "エクイナ", "メナド", "妖精", "ゴーゴン"]);
const LONG_LIVED_RACES = new Set(["ドライアド", "ネレイド", "アルセイド", "翼人", "妖精"]);
const RACE_BODY_TRAITS = {
  "ゴブリン": ["短躯"],
  "翼人": ["飛行", "光輪"],
  "アルセイド": ["緑の指", "不老"],
  "ネレイド": ["水中呼吸", "不老"],
  "ドライアド": ["緑の指", "光合成"],
  "アラクニド": ["糸吐き"],
  "スフィンクス": ["人面獣身", "飛行"],
  "キュクロプス": ["巨人", "単眼"],
  "ミノタウロス": ["牛頭"],
  "ハーピー": ["飛行", "澄んだ声"],
  "エクイナ": ["健脚"],
  "サテュロス": ["山羊角", "通る声"],
  "メナド": ["山羊角", "澄んだ声"],
  "セントール": ["半人半馬"],
  // 妖精の四風の加護は1つだけ選ぶため、applyRaceBodyTraits で付ける。
  "妖精": ["飛行", "精霊体"],
  "ゴーゴン": ["蛇髪", "邪眼", "目隠し"]
};
const CHILD_ADULT_PORTRAITS_BY_RACE = new Map([
  ["ゴブリン", GOBLIN_PORTRAIT_FILES],
  ["ハーピー", HARPY_PORTRAIT_FILES],
  ["キュクロプス", CYCLOPS_PORTRAIT_FILES],
  ["翼人", WINGED_PORTRAIT_FILES],
  ["アルセイド", ALSEID_PORTRAIT_FILES],
  ["ネレイド", NEREID_PORTRAIT_FILES],
  ["ドライアド", DRYAD_PORTRAIT_FILES],
  ["アラクニド", ARACHNID_PORTRAIT_FILES],
  ["エクイナ", EQUINA_PORTRAIT_FILES],
  ["サテュロス", SATYR_PORTRAIT_FILES],
  ["メナド", MAENAD_PORTRAIT_FILES],
  ["セントール", CENTAUR_PORTRAIT_FILES],
  ["ゴーゴン", GORGON_PORTRAIT_FILES],
  ["狼", Array.from({ length: 6 }, (_, index) => `WOLF${index + 1}.png`)]
]);
const PHYSICAL_STATS = ["str", "vit", "dex", "mag", "chr"];
const MENTAL_STATS = ["int", "ind", "eth", "cou", "sexdr"];
const CHILD_BODY_TRAITS = ["赤子", "幼児", "少年", "少女"];
const CHILD_MIND_TRAITS = ["無垢", "萌芽", "思春期"];
const PREGNANCY_FULL_TERM_MONTHS = 10;
const POSTPARTUM_MONTHS = 3;
const THUNDER_BLESSING_TRAIT = "雷霆の加護";
const HOLY_SPIRIT_BLESSING_TRAIT = "聖霊の加護";
const GOLDEN_RAIN_PREGNANCY_KIND = "goldenRain";
const ANNUNCIATION_PREGNANCY_KIND = "annunciationPainting";
const GENETIC_EXCLUDED_BODY_TRAITS = new Set([
  "火星の加護",
  "飢餓",
  "凍え",
  "疲労",
  "過労",
  "疫病",
  "産褥",
  "中年",
  "老人",
  YOUNG_WOLF_TRAIT,
  OLD_WOLF_TRAIT
]);
const VIRTUAL_THUNDER_FATHER = {
  name: "不明",
  bodyOwner: "不明",
  bodyOwnerId: null,
  race: "半神",
  bodySex: "男",
  bodyTraits: [],
  str: 30,
  vit: 30,
  dex: 30,
  mag: 30,
  chr: 30,
  int: 30,
  ind: 30,
  eth: 30,
  cou: 30,
  sexdr: 40
};
const VIRTUAL_ANNUNCIATION_FATHER = {
  name: "不明",
  bodyOwner: "不明",
  bodyOwnerId: null,
  race: "人間",
  bodySex: "男",
  bodyTraits: [],
  str: 30,
  vit: 30,
  dex: 30,
  mag: 30,
  chr: 30,
  int: 30,
  ind: 30,
  eth: 40,
  cou: 30,
  sexdr: 20
};

function hasTrait(person, trait) {
  return Array.isArray(person?.bodyTraits) && person.bodyTraits.includes(trait);
}

function hasMindTrait(person, trait) {
  return Array.isArray(person?.mindTraits) && person.mindTraits.includes(trait);
}

function addUnique(list, value) {
  if (!list.includes(value)) list.push(value);
}

function removeTraits(list, traits) {
  return Array.isArray(list) ? list.filter(trait => !traits.includes(trait)) : [];
}

function isHumanoid(person) {
  return HUMANOID_RACES.has(normalizeChildRace(person?.race));
}

function normalizeChildRace(race) {
  if (race === "サイクロプス" || race === "巨人") return "キュクロプス";
  return race || "人間";
}

function isFemaleFixedRace(race) {
  return FEMALE_FIXED_RACES.has(normalizeChildRace(race));
}

function isLongLivedRace(race) {
  return LONG_LIVED_RACES.has(normalizeChildRace(race));
}

/**
 * 成長後の値を持つ潜在値。肉体側は身体に、精神側は精神に付く。
 * applyGrowthStats と同じ解決にし、null は「潜在値なし」として扱う。
 */
function resolvePotentialStats(person, key) {
  return person?.[key] !== undefined ? person[key] : person?.potentialStats;
}

/**
 * 遺伝に使う親の能力。育ち切っていない親でも成長後の値を渡すため、潜在値を見る。
 * 潜在値を持たない村人（成人として生成された者など）は現在値をそのまま使う。
 */
function snapshotParentStat(person, potential, stat) {
  const value = Number(potential?.[stat]);
  return value > 0 ? Math.round(value) : (getBaseStat(person, stat) || 1);
}

function snapshotParent(person) {
  const snap = {
    name: person.name,
    id: person.id ?? null,
    bodyOwner: person.bodyOwner || person.name,
    bodyOwnerId: person.bodyOwnerId ?? person.id ?? null,
    race: person.race || "人間",
    bodySex: person.bodySex,
    bodyTraits: Array.isArray(person.bodyTraits)
      ? person.bodyTraits.filter(trait => !GENETIC_EXCLUDED_BODY_TRAITS.has(trait))
      : []
  };
  const bodyPotential = resolvePotentialStats(person, "bodyPotentialStats");
  const mindPotential = resolvePotentialStats(person, "mindPotentialStats");
  PHYSICAL_STATS.forEach(stat => {
    snap[stat] = snapshotParentStat(person, bodyPotential, stat);
  });
  MENTAL_STATS.forEach(stat => {
    snap[stat] = snapshotParentStat(person, mindPotential, stat);
  });
  return snap;
}

function snapshotHasBodyTrait(snapshot, trait) {
  return Array.isArray(snapshot?.bodyTraits) && snapshot.bodyTraits.includes(trait);
}

function rollInheritedTraits(data) {
  const mother = data.motherSnapshot;
  const father = data.fatherSnapshot;
  const inherited = [];
  const addIfRolled = (trait) => {
    if (Math.random() < 0.3) inherited.push(trait);
  };

  ["緑の指", "夜目", "澄んだ声", "通る声"].forEach(trait => {
    if (snapshotHasBodyTrait(mother, trait) || snapshotHasBodyTrait(father, trait)) {
      addIfRolled(trait);
    }
  });

  if (data.childSex === "女") {
    ["大地の巫女", "月の巫女", "太陽の巫女", "梟の巫女", "聖女の輝き"].forEach(trait => {
      if (snapshotHasBodyTrait(mother, trait)) {
        addIfRolled(trait);
      }
    });
  } else {
    [
      ["大地の巫女", "大地の加護"],
      ["月の巫女", "月の加護"],
      ["太陽の巫女", "太陽の加護"],
      ["梟の巫女", "梟の加護"]
    ].forEach(([motherTrait, childTrait]) => {
      if (snapshotHasBodyTrait(mother, motherTrait)) {
        addIfRolled(childTrait);
      }
    });
  }

  return inherited;
}

function applyInheritedBodyTraits(child, traits) {
  traits.forEach(trait => addUnique(child.bodyTraits, trait));
  syncEffectiveStats(child);
}

function applyInheritedMindTraits(child, traits) {
  traits.forEach(trait => addUnique(child.mindTraits, trait));
  syncEffectiveStats(child);
}

function applyRaceBodyTraits(character) {
  (RACE_BODY_TRAITS[normalizeChildRace(character?.race)] || [])
    .forEach(trait => addUnique(character.bodyTraits, trait));
  // 加護と、加護に合う顔を選ぶ。子の顔は setChildPortrait が成長段階に合わせて置き直す。
  if (normalizeChildRace(character?.race) === FAIRY_RACE) applyFairyBlessing(character);
  syncWolfSpeciesTraits(character);
  syncEffectiveStats(character);
}

function selectAdultPortraitForChild(child, adult) {
  // 妖精の顔は加護で決まり、applyRaceBodyTraits で選び済み。
  if (normalizeChildRace(child?.race) === FAIRY_RACE) return adult.portraitFile;
  const portraits = CHILD_ADULT_PORTRAITS_BY_RACE.get(normalizeChildRace(child?.race));
  return Array.isArray(portraits) && portraits.length > 0
    ? randChoice(portraits)
    : selectPortraitByCharacter(adult);
}

// 自分が産んだ子が村で未成年（精神年齢16歳未満）の間は、次の子を宿さない。
function hasOwnChildInVillage(village, parent) {
  return getRelationshipEntries(parent).some(entry => {
    if (entry.prefix !== "子") return false;
    const child = village.villagers.find(person => entryMatchesPerson(entry, person));
    if (!child || (Number(child.spiritAge) || 0) >= 16) return false;
    // 配偶者が産んだ子は親として持っていても、本人の出産には数えない。
    const geneticMotherId = getRelationshipTargetId(child, "遺伝母");
    return geneticMotherId == null || geneticMotherId === parent.id || geneticMotherId === parent.bodyOwnerId;
  });
}

function getSpouse(person, village) {
  const spouseId = getRelationshipTargetId(person, "夫") ?? getRelationshipTargetId(person, "妻");
  if (spouseId == null) return null;
  return village.villagers.find(candidate => candidate.id === spouseId) || null;
}

// 重婚では配偶者が複数いる。夫・妻の呼び名は結婚時の肉体で決まり、性転換や肉体交換の後も
// 変わらないため、呼び名ではなく配偶者全員を見て判定する。
function getSpouses(person, village) {
  const spouseIds = getRelationshipEntries(person)
    .filter(entry => entry.prefix === "夫" || entry.prefix === "妻")
    .map(entry => entry.targetId);
  return village.villagers.filter(candidate => spouseIds.includes(candidate.id));
}

/** 子の親として並べる配偶者。父親が今も配偶者ならその人、そうでなければ従来どおり最初の配偶者。 */
function getBirthSpouse(mother, data, village) {
  const fatherId = data.fatherSnapshot?.id;
  return getSpouses(mother, village).find(spouse => fatherId != null && spouse.id === fatherId) ||
    getSpouse(mother, village);
}

function getBuddingStatusLine(character) {
  const maleLines = ["えへへ、きょうもあそぶ？", "ねえねえ、あれなあに？", "ぼく、ちょっとできるよ！", "おそと、いきたいな。"];
  const femaleLines = ["えへへ、きょうもあそぶ？", "ねえねえ、あれなあに？", "わたしもおてつだいする！", "おそと、いきたいな。"];
  return randChoice(character?.spiritSex === "女" ? femaleLines : maleLines);
}

function isPregnancyAge(person, maxAge) {
  const age = Number(person?.bodyAge) || 0;
  return age >= 16 && (isLongLivedRace(person?.race) || age <= maxAge);
}

function canBeMother(person, village) {
  return isHumanoid(person) &&
    !isSaltPillar(person) &&
    person.bodySex === "女" &&
    isPregnancyAge(person, 38) &&
    !hasMindTrait(person, "神聖") &&
    checkHasRelationship(person, "既婚") &&
    !person.pregnancy &&
    !hasTrait(person, "妊娠") &&
    !hasTrait(person, "臨月") &&
    !hasTrait(person, "産褥") &&
    !hasOwnChildInVillage(village, person) &&
    // 翌月の神秘の妊娠を予約済みなら、通常の妊娠で予約を潰さない。
    !hasPendingMysticPregnancy(village, person);
}

function canBeFather(person) {
  return isHumanoid(person) &&
    !isSaltPillar(person) &&
    person.bodySex === "男" &&
    Number(person.bodyAge) >= 12;
}

function canReceiveMysticPregnancy(person) {
  return !isSaltPillar(person) &&
    person.bodySex === "女" &&
    !person.pregnancy &&
    !hasTrait(person, "妊娠") &&
    !hasTrait(person, "臨月") &&
    !hasTrait(person, "産褥");
}

export function canReceiveGoldenRainPregnancy(person) {
  return isHumanoid(person) && canReceiveMysticPregnancy(person) && isPregnancyAge(person, 29);
}

function canReceiveAnnunciationPregnancy(person) {
  return isHumanoid(person) && canReceiveMysticPregnancy(person);
}

// 神秘の妊娠の予約は肉体に紐づく。肉体交換が起きた場合は、その身体を得た人物へ移る。
function getBodyIdentity(person) {
  return person?.bodyOwner || person?.name || "";
}

function getBodyIdentityId(person) {
  return person?.bodyOwnerId ?? person?.id ?? null;
}

function matchesPendingMysticTarget(entry, person) {
  const targetId = entry?.targetBodyOwnerId;
  if (targetId != null) return targetId === getBodyIdentityId(person);
  // ID導入前の保存データ向けの名前ベースの読み替え。
  const target = entry?.targetBodyOwner || entry?.targetName;
  return !!target && target === getBodyIdentity(person);
}

function hasPendingMysticPregnancy(village, person) {
  return Array.isArray(village?.pendingGoldenRainPregnancies) &&
    village.pendingGoldenRainPregnancies.some(entry => matchesPendingMysticTarget(entry, person));
}

export function canUseAnnunciationPaintingOn(person, village) {
  if (!canReceiveAnnunciationPregnancy(person) || hasPendingMysticPregnancy(village, person)) return false;
  const age = Number(person.bodyAge) || 0;
  return age >= 16;
}

function getNextMonthDate(village) {
  const month = Number(village.month) || 1;
  const year = Number(village.year) || 1;
  return month >= 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
}

function isDue(village, due) {
  const year = Number(village.year) || 0;
  const month = Number(village.month) || 0;
  return year > due.year || (year === due.year && month >= due.month);
}

export function scheduleGoldenRainPregnancy(village, mother) {
  if (!village || !mother || !canReceiveGoldenRainPregnancy(mother) || hasPendingMysticPregnancy(village, mother)) return false;
  if (!Array.isArray(village.pendingGoldenRainPregnancies)) {
    village.pendingGoldenRainPregnancies = [];
  }
  const due = getNextMonthDate(village);
  village.pendingGoldenRainPregnancies.push({
    targetBodyOwnerId: getBodyIdentityId(mother),
    targetBodyOwner: getBodyIdentity(mother),
    dueYear: due.year,
    dueMonth: due.month,
    kind: GOLDEN_RAIN_PREGNANCY_KIND
  });
  village.log(`${mother.name}は黄金の雨を浴びました。来月、神秘の妊娠が訪れるかもしれません。`);
  return true;
}

export function scheduleAnnunciationPaintingPregnancy(village, mother) {
  if (!village || !mother || !canUseAnnunciationPaintingOn(mother, village)) return false;
  if (!Array.isArray(village.pendingGoldenRainPregnancies)) {
    village.pendingGoldenRainPregnancies = [];
  }
  const due = getNextMonthDate(village);
  village.pendingGoldenRainPregnancies.push({
    targetBodyOwnerId: getBodyIdentityId(mother),
    targetBodyOwner: getBodyIdentity(mother),
    dueYear: due.year,
    dueMonth: due.month,
    kind: ANNUNCIATION_PREGNANCY_KIND
  });
  village.log(`【秘宝】${mother.name}は告天使の絵画から降り注ぐ光を受けました。翌月、神秘の妊娠が訪れます。`);
  return true;
}

function decideChildSex() {
  return Math.random() < 0.5 ? "男" : "女";
}

function decideChildRace(childSex, motherSnapshot, fatherSnapshot, explicitRace = null) {
  if (explicitRace) return normalizeChildRace(explicitRace);
  const motherRace = normalizeChildRace(motherSnapshot?.race);
  if (motherRace === "エクイナ") {
    return childSex === "男" ? "セントール" : "エクイナ";
  }
  if (motherRace === "メナド") {
    return childSex === "男" ? "サテュロス" : "メナド";
  }
  if (childSex === "男" && isFemaleFixedRace(motherSnapshot?.race)) {
    return "人間";
  }
  return motherRace;
}

function decidePregnancyChildRace(childSex, motherSnapshot, fatherSnapshot, options = {}) {
  const raceFatherSnapshot = options.childRaceFatherSnapshot || fatherSnapshot;
  const childRace = decideChildRace(childSex, motherSnapshot, raceFatherSnapshot, options.childRace);
  if (options.humanChildRace && childRace === "人間") {
    return normalizeChildRace(options.humanChildRace);
  }
  return childRace;
}

function inheritStat(mother, father, stat, variance) {
  const base = ((Number(mother[stat]) || 1) + (Number(father[stat]) || 1)) / 2;
  return Math.max(1, Math.round(base * randFloat(1 - variance, 1 + variance)));
}

// 子の素質の性差補正。性別ごとに、この能力を1.12倍する。ハーピーは器用を0.55倍にする。
const SEX_STAT_BONUS_RATE = 1.12;
const SEX_STAT_BONUS_KEYS = {
  "男": ["str", "vit", "cou", "sexdr"],
  "女": ["mag", "chr", "eth"]
};
const HARPY_DEX_RATE = 0.55;

function buildPotentialStats(motherSnapshot, fatherSnapshot, childSex, race) {
  const stats = {};
  PHYSICAL_STATS.forEach(stat => {
    stats[stat] = inheritStat(motherSnapshot, fatherSnapshot, stat, 0.2);
  });
  MENTAL_STATS.forEach(stat => {
    stats[stat] = inheritStat(motherSnapshot, fatherSnapshot, stat, 0.4);
  });

  SEX_STAT_BONUS_KEYS[childSex === "男" ? "男" : "女"].forEach(stat => {
    stats[stat] = Math.round(stats[stat] * SEX_STAT_BONUS_RATE);
  });

  if (race === "ハーピー") {
    stats.dex = Math.max(1, Math.round(stats.dex * HARPY_DEX_RATE));
  }

  [...PHYSICAL_STATS, ...MENTAL_STATS].forEach(stat => {
    stats[stat] = clampValue(stats[stat], 1, 60);
  });
  return stats;
}

function getGrowthRatio(age, stat) {
  const a = clampValue(Number(age) || 0, 0, 16);
  if (stat === "mag" || stat === "chr") {
    return 0.6 + 0.4 * (a / 16);
  }
  if (["dex", "eth", "cou"].includes(stat)) {
    if (a < 4) return 0.1;
    if (a <= 9) return 0.1 + (0.5 * ((a - 4) / 5));
    return 0.6 + (0.4 * ((a - 9) / 7));
  }
  if (a <= 9) {
    return 0.1 + (0.2 * (a / 9));
  }
  return 0.3 + (0.7 * ((a - 9) / 7));
}

function applyGrowthStats(child) {
  const bodyPotential = child.bodyPotentialStats !== undefined ? child.bodyPotentialStats : child.potentialStats;
  const mindPotential = child.mindPotentialStats !== undefined ? child.mindPotentialStats : child.potentialStats;
  if (!bodyPotential && !mindPotential) return;
  const bodyAge = Number(child.bodyAge) || 0;
  const spiritAge = Number(child.spiritAge) || 0;
  const shouldApplyPhysicalGrowth = bodyAge <= 16 || !child.adultBodyReached;
  const shouldApplyMentalGrowth = spiritAge <= 16 || !child.adultMindReached;

  if (bodyPotential && shouldApplyPhysicalGrowth) {
    PHYSICAL_STATS.forEach(stat => {
      setBaseStat(child, stat, Math.max(1, Math.round(bodyPotential[stat] * getGrowthRatio(bodyAge, stat))), { sync: false });
    });
    if (bodyAge >= 16) child.adultBodyReached = true;
  }
  if (mindPotential && shouldApplyMentalGrowth) {
    MENTAL_STATS.forEach(stat => {
      setBaseStat(child, stat, Math.max(1, Math.round(mindPotential[stat] * getGrowthRatio(spiritAge, stat))), { sync: false });
    });
    if (spiritAge >= 16) child.adultMindReached = true;
  }
  syncEffectiveStats(child);
}

function buildAdultTemplate(child, potentialStats) {
  const adult = new Villager(child.name, child.bodySex, 16);
  adult.race = child.race;
  Object.assign(adult, potentialStats);
  setBaseStatsFromEffective(adult);
  adult.spiritAge = 16;
  adult.spiritSex = child.spiritSex;
  assignBodyMindTraits(adult);
  adult.bodyTraits = removeTraits(adult.bodyTraits, ["中年", "老人"]);
  adult.mindTraits = removeTraits(adult.mindTraits, CHILD_MIND_TRAITS);
  copySeasonBlessing(child, adult);
  applyRaceBodyTraits(adult);
  assignHobby(adult);
  adult.portraitFile = selectAdultPortraitForChild(child, adult);
  return adult;
}

function chooseChildMindTrait(child) {
  const s = child;
  const defs = [
    { name: "純真", condition: () => s.eth >= 14 && s.sexdr <= 8 },
    { name: "ませてる", condition: () => s.chr >= 14 && s.sexdr >= 12 },
    { name: "悪ガキ", condition: () => s.spiritSex === "男" && s.eth <= 8 && s.cou >= 12 },
    { name: "悪戯っ子", condition: () => s.dex >= 13 && s.cou >= 11 },
    { name: "優等生", condition: () => s.int >= 14 && s.ind >= 13 && s.eth >= 12 },
    { name: "大人しい", condition: () => s.cou <= 8 && s.eth >= 11 },
    { name: "目立たない", condition: () => s.chr <= 8 && s.cou <= 10 },
    { name: "ガキ大将", condition: () => s.spiritSex === "男" && s.str >= 13 && s.cou >= 14 },
    { name: "麒麟児", condition: () => s.int >= 16 && s.mag >= 15 },
    { name: "ヤンチャ", condition: () => s.cou >= 13 && s.ind <= 10 },
    { name: "問題児", condition: () => s.eth <= 8 && s.ind <= 9 },
    { name: "野生児", condition: () => s.vit >= 14 && s.int <= 9 },
    { name: "メスガキ", condition: () => s.spiritSex === "女" && s.cou >= 13 && s.eth <= 11 },
    { name: "静か", condition: () => s.chr <= 10 && s.cou <= 9 },
    { name: "マイペース", condition: () => s.ind <= 9 && s.eth >= 10 },
    { name: "まじめ", condition: () => s.ind >= 13 && s.eth >= 12 },
    { name: "地味", condition: () => s.chr <= 9 && s.dex <= 11 },
    { name: "堅実", condition: () => s.ind >= 13 && s.cou <= 11 },
    { name: "甘えん坊", condition: () => s.cou <= 9 && s.chr >= 11 },
    { name: "さみしがり", condition: () => s.cou <= 8 && s.eth >= 10 },
    { name: "天真爛漫", condition: () => s.chr >= 13 && s.cou >= 12 && s.eth >= 10 },
    { name: "無邪気", condition: () => s.eth >= 12 && s.int <= 11 },
    { name: "人懐っこい", condition: () => s.chr >= 13 && s.eth >= 10 },
    { name: "お調子者", condition: () => s.chr >= 12 && s.ind <= 10 },
    { name: "ムードメーカー", condition: () => s.chr >= 14 && s.cou >= 12 },
    { name: "にぎやか", condition: () => s.chr >= 12 && s.cou >= 12 },
    { name: "おしゃべり", condition: () => s.chr >= 12 && s.dex >= 11 },
    { name: "人見知り", condition: () => s.cou <= 8 && s.chr <= 12 },
    { name: "臆病", condition: () => s.cou <= 7 },
    { name: "怖がり", condition: () => s.cou <= 8 && s.eth <= 12 },
    { name: "泣き虫", condition: () => s.cou <= 7 && s.chr >= 10 },
    { name: "控えめ", condition: () => s.chr <= 11 && s.eth >= 12 },
    { name: "奥手", condition: () => s.sexdr <= 7 && s.chr >= 10 },
    { name: "無口", condition: () => s.chr <= 8 },
    { name: "目ざとい", condition: () => s.dex >= 13 && s.int >= 11 },
    { name: "物知り", condition: () => s.int >= 14 },
    { name: "しっかり者", condition: () => s.ind >= 14 && s.eth >= 12 },
    { name: "わがまま", condition: () => s.ind <= 8 && s.chr >= 12 },
    { name: "好奇心旺盛", condition: () => s.int >= 12 && s.cou >= 12 },
    { name: "神童", condition: () => s.int >= 16 && s.ind >= 14 }
  ];
  const candidates = defs.filter(def => def.condition()).map(def => def.name);
  return candidates.length > 0 ? randChoice(candidates) : "無邪気";
}

function setChildPortrait(child) {
  if (child.race === "狼") {
    child.portraitFile = child.bodyAge === 0
      ? WOLF_PUP_PORTRAIT_KEY
      : (child.adultPortraitFile || "WOLF1.png");
    return;
  }

  if (child.bodyAge <= 3) {
    child.portraitFile = child.bodySex === "男" ? BABY_MALE_PORTRAIT_KEY : BABY_FEMALE_PORTRAIT_KEY;
  } else if (child.adultPortraitFile) {
    child.portraitFile = child.adultPortraitFile;
  }
}

export function createWolfFoundling(village) {
  const sex = Math.random() < 0.5 ? "男" : "女";
  const wolfType = getRaiderTypeByType("狼");
  const child = createRandomVillager({
    sex,
    minAge: 0,
    maxAge: 0,
    village,
    params: {
      ...wolfType.params,
      race: wolfType.race
    },
    ranges: wolfType.ranges
  });
  child.spiritAge = 0;
  child.spiritSex = sex;
  const exclusiveMindTrait = child.mindTraits[0];
  child.bodyTraits = [randChoice(wolfType.bodyTraits), ...wolfType.forcedBodyTraits, YOUNG_WOLF_TRAIT];
  child.mindTraits = [exclusiveMindTrait, WILD_MIND_TRAIT, IMMATURE_MIND_TRAIT].filter(Boolean);
  child.hobby = randChoice(wolfType.hobbies);
  child.speechType = getRaiderSpeechType(wolfType.type);
  child.portraitFile = WOLF_PUP_PORTRAIT_KEY;
  child.adultPortraitFile = randChoice(wolfType.portraits);
  syncWolfSpeciesTraits(child, { includeWildMindTrait: true });
  syncEffectiveStats(child);
  updateChildGrowthStage(child, village);
  return child;
}

// 親が子へ伝える精神特性。子が思春期になったとき、村にいる親から受け継ぐ。
// 戦いの型は必ず、土地の知恵は半々で伝わる。
const PARENT_TAUGHT_MIND_TRAITS = [
  { trait: "ゴブリン兵法", chance: 1 },
  { trait: "狙撃心得", chance: 1 },
  { trait: "森の知恵", chance: 0.5 },
  { trait: "海の知恵", chance: 0.5 }
];

/** 続柄の母・父のうち、いま村にいる者を返す。 */
function getParentsInVillage(child, village) {
  const villagers = Array.isArray(village?.villagers) ? village.villagers : [];
  const parentEntries = getRelationshipEntries(child)
    .filter(entry => entry.prefix === "母" || entry.prefix === "父");
  if (parentEntries.length === 0) return [];
  return villagers.filter(person => parentEntries.some(entry => entryMatchesPerson(entry, person)));
}

/** 思春期になった子へ、村にいる親の技と知恵を伝える。 */
function teachParentMindTraits(child, village) {
  const parents = getParentsInVillage(child, village);
  if (parents.length === 0) return;

  PARENT_TAUGHT_MIND_TRAITS.forEach(({ trait, chance }) => {
    if (hasMindTrait(child, trait)) return;
    if (!parents.some(parent => hasMindTrait(parent, trait))) return;
    if (chance < 1 && Math.random() >= chance) return;
    addUnique(child.mindTraits, trait);
    village?.log?.(`【伝授】${child.name}は親から${trait}を受け継いだ`);
  });
}

export function updateChildGrowthStage(child, village, { announce = false } = {}) {
  const bodyPotential = child.bodyPotentialStats !== undefined ? child.bodyPotentialStats : child.potentialStats;
  const mindPotential = child.mindPotentialStats !== undefined ? child.mindPotentialStats : child.potentialStats;
  if (!child.potentialStats && !bodyPotential && !mindPotential) {
    if (child.race === "狼") {
      syncWolfSpeciesTraits(child);
      syncEffectiveStats(child);
      setChildPortrait(child);
      refreshJobTable(child, village);
      if (announce) announceWolfMaturity(village, child);
    }
    return;
  }

  applyGrowthStats(child);

  // 狼の体は人の子の成長段階を踏まない。人の精神が入っていても赤子・幼児などを付けず、
  // 以前の処理で付いたものはここで外す。
  if (child.race === "狼") {
    child.bodyTraits = removeTraits(child.bodyTraits, CHILD_BODY_TRAITS);
  } else if (child.bodyAge <= 3) {
    child.bodyTraits = removeTraits(child.bodyTraits, CHILD_BODY_TRAITS);
    addUnique(child.bodyTraits, "赤子");
  } else if (child.bodyAge <= 9) {
    child.bodyTraits = removeTraits(child.bodyTraits, ["赤子", "少年", "少女"]);
    addUnique(child.bodyTraits, "幼児");
  } else if (child.bodyAge <= 15) {
    child.bodyTraits = removeTraits(child.bodyTraits, ["赤子", "幼児"]);
    addUnique(child.bodyTraits, child.bodySex === "男" ? "少年" : "少女");
  } else {
    const currentBodyTraits = removeTraits(child.bodyTraits, CHILD_BODY_TRAITS);
    child.bodyTraits = [...new Set([...(child.adultBodyTraits || []), ...currentBodyTraits])];
  }

  // 狼の精神は人の子の成長段階を踏まない。人の子の身体へ入っても、無垢・萌芽・思春期と
  // 子どもの特性を付けず、趣味も消さない。以前の処理で付いたものはここで外す。
  // 狼の精神は潜在能力を持たないため、口調が狼でも精神側の潜在能力があれば、
  // 狼の体にいた間に口調を書き換えられた人の精神として扱う。
  const isWolfSpirit = child.speechType === "狼" && !mindPotential;
  if (isWolfSpirit) {
    child.mindTraits = removeTraits(child.mindTraits, [...CHILD_MIND_TRAITS, child.childMindTrait].filter(Boolean));
  } else if (child.spiritAge <= 3) {
    child.mindTraits = removeTraits(child.mindTraits, CHILD_MIND_TRAITS);
    addUnique(child.mindTraits, "無垢");
    child.hobby = "";
  } else if (child.spiritAge <= 9) {
    child.mindTraits = removeTraits(child.mindTraits, ["無垢", "思春期"]);
    addUnique(child.mindTraits, "萌芽");
    if (!child.childMindTrait) {
      child.childMindTrait = chooseChildMindTrait(child);
    }
    addUnique(child.mindTraits, child.childMindTrait);
    child.hobby = "";
  } else if (child.spiritAge <= 15) {
    const wasAdolescent = hasMindTrait(child, "思春期");
    child.mindTraits = removeTraits(child.mindTraits, ["無垢", "萌芽"]);
    addUnique(child.mindTraits, "思春期");
    child.hobby = "";
    // 思春期に入った月だけ伝授を見る。毎月引き直すと確率つきの特性が必ず付いてしまう。
    if (!wasAdolescent) teachParentMindTraits(child, village);
  } else {
    const childTraitsToRemove = [...CHILD_MIND_TRAITS];
    if (child.childMindTrait) childTraitsToRemove.push(child.childMindTrait);
    const currentMindTraits = removeTraits(child.mindTraits, childTraitsToRemove);
    child.mindTraits = [...new Set([...(child.adultMindTraits || []), ...currentMindTraits])];
    // 成人時の予定趣味は未設定時だけ使い、成人後のイベントで得た趣味を維持する。
    child.hobby = child.hobby || child.adultHobby || "";
  }

  // 狼・ゴブリン・ハーピーの口調は精神側に残る種族口調。子どもの身体へ入った獣を
  // 成長させても、身体側の種族から人間の口調へ書き換えない。
  // 口調は精神の特性と性別だけで決め、狼の体に入った人の精神を狼の口調にしない。
  const keepsSpeciesSpeech = child.speechType === "狼" ? isWolfSpirit : isSpeciesSpeechType(child.speechType);
  // 死者の書で大人の精神のまま転生した者は、前世の口調を保つ。
  const keepsInheritedSpeech = child.reincarnatedFromId != null && Number(child.spiritAge) > 16;
  if (!keepsSpeciesSpeech && !keepsInheritedSpeech) {
    child.speechType = determineSpeechType({
      spiritSex: child.spiritSex,
      bodySex: child.bodySex,
      mindTraits: child.mindTraits
    });
  }
  syncWolfSpeciesTraits(child);
  syncEffectiveStats(child);
  setChildPortrait(child);
  refreshJobTable(child, village);

  if (announce) {
    if (child.bodyAge === 4 || child.spiritAge === 4) {
      village.log(`${child.name}は幼児期に入りました`);
    } else if (child.bodyAge === 10 || child.spiritAge === 10) {
      village.log(`${child.name}は少年期に入りました`);
    } else if (child.bodyAge === 16 || child.spiritAge === 16) {
      village.log(`${child.name}は成人しました`);
    }
    if (child.race === "狼") {
      announceWolfMaturity(village, child);
    } else if (child.spiritAge === 16 && !child.adultModalShown) {
      recordAdulthoodHistory(village, child);
      child.adultModalShown = true;
      showAdultModal(village, child);
    }
  }
}

/**
 * 子どもを一気に成人の年齢まで進める。肉体と精神の両方を動かす。
 * 潜在能力を持たない村人には成長段階が働かないため、子ども特性だけを外す。
 * 進めるものが無い場合は false を返す。
 */
export function growPersonToAdultAge(person, village, { targetAge = 16, announce = false, source = "" } = {}) {
  if (!person) return false;
  const oldBodyAge = Number(person.bodyAge) || 0;
  const oldSpiritAge = Number(person.spiritAge) || 0;
  if (oldBodyAge > 15 && oldSpiritAge > 15) return false;

  const age = Math.max(16, Math.floor(Number(targetAge) || 16));
  const hasPotential = !!(person.potentialStats || person.bodyPotentialStats || person.mindPotentialStats);
  // クロノスの秘薬や時空のうねりで精神が思春期を飛ばす場合、成長段階の処理では
  // 伝授が走らない。飛ばしたときだけ、ここで1度だけ判定する。
  const skipsAdolescence = oldSpiritAge <= 15 && !hasMindTrait(person, "思春期");

  // 秘宝や怪異による成人は専用の文面で残す。成長処理の通常の成人記録より先に残し、
  // 同じ人物の成人記録として後の記録は重複除外させる。
  if (source && oldSpiritAge <= 15 && person.race !== "狼") recordAdulthoodHistory(village, person, { source });
  if (oldBodyAge <= 15) person.bodyAge = age;
  if (oldSpiritAge <= 15) person.spiritAge = age;
  updateChildGrowthStage(person, village, { announce });
  if (skipsAdolescence) teachParentMindTraits(person, village);
  syncWolfSpeciesTraits(person);
  if (!hasPotential) {
    person.bodyTraits = removeTraits(person.bodyTraits, CHILD_BODY_TRAITS);
    person.mindTraits = removeTraits(person.mindTraits, CHILD_MIND_TRAITS);
  }
  syncEffectiveStats(person);
  refreshJobTable(person, village);
  return true;
}

export function matureBodyToAdultOnly(character, village) {
  if (!character || Number(character.bodyAge) >= 16) return false;

  character.bodyAge = 16;

  const bodyPotential = character.bodyPotentialStats !== undefined
    ? character.bodyPotentialStats
    : character.potentialStats;
  if (bodyPotential) {
    PHYSICAL_STATS.forEach(stat => {
      setBaseStat(character, stat, Math.max(1, Math.round(bodyPotential[stat] * getGrowthRatio(16, stat))), { sync: false });
    });
  }
  character.adultBodyReached = true;
  syncEffectiveStats(character);

  const currentBodyTraits = removeTraits(character.bodyTraits, CHILD_BODY_TRAITS);
  character.bodyTraits = [...new Set([...(character.adultBodyTraits || []), ...currentBodyTraits])];
  syncWolfSpeciesTraits(character);
  syncEffectiveStats(character);

  if (!character.adultPortraitFile) {
    character.adultPortraitFile = selectPortraitByCharacter(character);
  }
  setChildPortrait(character);
  refreshJobTable(character, village);
  return true;
}

export function handleBirthAndPostpartum(village) {
  // 捕虜も村の中にいるため、妊娠と産褥は村人と同じように進める。
  const residents = [...village.villagers, ...(Array.isArray(village.captives) ? village.captives : [])];
  residents.forEach(person => {
    if (isSaltPillar(person)) return;
    if (Number(person.postpartumMonths) > 0) {
      person.postpartumMonths -= 1;
      if (person.postpartumMonths <= 0 && hasTrait(person, "産褥")) {
        person.bodyTraits = person.bodyTraits.filter(trait => trait !== "産褥");
        syncEffectiveStats(person);
        village.log(`${person.name}は産褥から回復しました`);
      }
    }
  });

  residents.forEach(mother => {
    if (!mother.pregnancy) return;
    if (isSaltPillar(mother)) return;

    mother.pregnancy.months = (Number(mother.pregnancy.months) || 0) + 1;
    if (mother.pregnancy.months >= 8) {
      const wasFullTerm = hasTrait(mother, "臨月");
      mother.bodyTraits = mother.bodyTraits.filter(trait => trait !== "妊娠");
      addUnique(mother.bodyTraits, "臨月");
      if (!mother.pregnancy.fullTermApplied) {
        syncEffectiveStats(mother);
        mother.pregnancy.fullTermApplied = true;
      }
      if (!wasFullTerm) {
        village.log(`${mother.name}は臨月に入りました`);
      }
    } else if (mother.pregnancy.months < 8) {
      addUnique(mother.bodyTraits, "妊娠");
    }

    if (mother.pregnancy.months >= PREGNANCY_FULL_TERM_MONTHS) {
      giveBirth(village, mother);
    }
  });
}

export function handlePregnancyChecks(village) {
  processPregnancyChecks(village);
}

export function handlePendingMysticPregnancies(village) {
  processPendingGoldenRainPregnancies(village);
}

export function handlePregnancyAndBirth(village) {
  handleBirthAndPostpartum(village);
  handlePendingMysticPregnancies(village);
  handlePregnancyChecks(village);
}

function processPregnancyChecks(village) {
  village.villagers.forEach(mother => {
    if (!canBeMother(mother, village)) return;
    const fathers = getSpouses(mother, village).filter(canBeFather);
    if (fathers.length === 0) return;
    const father = fathers.length > 1 ? randChoice(fathers) : fathers[0];

    const baseChance = ((Number(mother.sexdr) || 0) / 30) * ((Number(father.sexdr) || 0) / 30);
    const chance = clampValue(baseChance * 0.5, 0.05, 0.5);
    if (Math.random() <= chance) {
      startPregnancy(village, mother, father);
    }
  });
}

function processPendingGoldenRainPregnancies(village) {
  if (!Array.isArray(village.pendingGoldenRainPregnancies)) {
    village.pendingGoldenRainPregnancies = [];
    return;
  }

  const remaining = [];
  village.pendingGoldenRainPregnancies.forEach(entry => {
    const isAnnunciation = entry?.kind === ANNUNCIATION_PREGNANCY_KIND;
    const due = { year: Number(entry.dueYear) || 0, month: Number(entry.dueMonth) || 0 };
    if (!isDue(village, due)) {
      remaining.push(entry);
      return;
    }

    const mother = village.villagers.find(person => matchesPendingMysticTarget(entry, person));
    // 対象が死亡・離脱していれば予約ごと消える。判定関数へ渡す前に外す。
    if (!mother) return;
    if (isSaltPillar(mother)) {
      remaining.push(entry);
      return;
    }
    const canReceive = isAnnunciation
      ? canReceiveAnnunciationPregnancy(mother)
      : canReceiveGoldenRainPregnancy(mother);
    if (!canReceive) {
      const sourceName = isAnnunciation ? "告天使の絵画の光" : "黄金の雨の兆し";
      village.log(`${mother.name}への${sourceName}は、妊娠には至りませんでした。`);
      return;
    }

    if (isAnnunciation) {
      startPregnancy(village, mother, null, {
        fatherSnapshot: VIRTUAL_ANNUNCIATION_FATHER,
        humanChildRace: "半神",
        inheritedMindTraits: [HOLY_SPIRIT_BLESSING_TRAIT],
        geneticFatherUnknown: true,
        source: "告天使の絵画"
      });
    } else {
      startPregnancy(village, mother, null, {
        fatherSnapshot: VIRTUAL_THUNDER_FATHER,
        childRaceFatherSnapshot: { race: "人間" },
        humanChildRace: "半神",
        inheritedBodyTraits: [THUNDER_BLESSING_TRAIT],
        geneticFatherUnknown: true,
        source: "黄金の雨"
      });
    }
  });

  village.pendingGoldenRainPregnancies = remaining;
}

// 双子。妊娠した時に決めて pregnancy.twin に持ち、出産するまで明かさない。
export const TWIN_TYPE_IDENTICAL = "identical";
export const TWIN_TYPE_FRATERNAL = "fraternal";
const TWIN_IDENTICAL_CHANCE = 0.03;
const TWIN_FRATERNAL_CHANCE = 0.02;
// 転生した双子の名は、前世の名に全角の通し番号を付ける（スミス１、スミス２）。
const TWIN_NAME_NUMBERS = ["１", "２"];

function rollTwinType() {
  const roll = Math.random();
  if (roll < TWIN_IDENTICAL_CHANCE) return TWIN_TYPE_IDENTICAL;
  if (roll < TWIN_IDENTICAL_CHANCE + TWIN_FRATERNAL_CHANCE) return TWIN_TYPE_FRATERNAL;
  return "";
}

/** 子1人分の生まれ持つもの（性別・種族・素質・受け継ぐ特性）を決める。 */
function rollChildGenetics(motherSnapshot, fatherSnapshot, options = {}) {
  const childSex = options.forcedChildSex || decideChildSex();
  const childRace = decidePregnancyChildRace(childSex, motherSnapshot, fatherSnapshot, options);
  return {
    childSex,
    childRace,
    potentialStats: buildPotentialStats(motherSnapshot, fatherSnapshot, childSex, childRace),
    inheritedBodyTraits: [
      ...rollInheritedTraits({ motherSnapshot, fatherSnapshot, childSex }),
      ...(Array.isArray(options.inheritedBodyTraits) ? options.inheritedBodyTraits : [])
    ],
    inheritedMindTraits: Array.isArray(options.inheritedMindTraits)
      ? [...new Set(options.inheritedMindTraits)]
      : []
  };
}

/**
 * 双子の2人目の情報。一卵性は1人目と同じものを持つため種類だけを残す。
 * 二卵性は別に抽選し、神秘の妊娠の半神と加護は1人目だけが受ける。
 */
function rollTwinData(twinType, motherSnapshot, fatherSnapshot, options) {
  if (twinType === TWIN_TYPE_IDENTICAL) return { type: TWIN_TYPE_IDENTICAL };
  const ordinaryOptions = {
    ...options,
    humanChildRace: null,
    inheritedBodyTraits: [],
    inheritedMindTraits: []
  };
  return {
    type: TWIN_TYPE_FRATERNAL,
    ...rollChildGenetics(motherSnapshot, fatherSnapshot, ordinaryOptions)
  };
}

// 受け継ぐ特性のうち性別で形が変わるもの。母の巫女の力は、女児には巫女、男児には加護として出る。
const PRIESTESS_TO_BLESSING_TRAITS = [
  ["大地の巫女", "大地の加護"],
  ["月の巫女", "月の加護"],
  ["太陽の巫女", "太陽の加護"],
  ["梟の巫女", "梟の加護"]
];
const FEMALE_ONLY_INHERITED_TRAITS = ["聖女の輝き"];

function convertInheritedTraitsForSex(traits, newSex) {
  return (Array.isArray(traits) ? traits : [])
    .map(trait => {
      const pair = PRIESTESS_TO_BLESSING_TRAITS.find(([priestess, blessing]) => trait === priestess || trait === blessing);
      if (!pair) return trait;
      return newSex === "男" ? pair[1] : pair[0];
    })
    .filter(trait => newSex === "女" || !FEMALE_ONLY_INHERITED_TRAITS.includes(trait));
}

/** 神秘の妊娠で宿った子か。人間として生まれるなら半神になる。 */
function hasDivineBlessing(genetics) {
  return (genetics.inheritedBodyTraits || []).includes(THUNDER_BLESSING_TRAIT) ||
    (genetics.inheritedMindTraits || []).includes(HOLY_SPIRIT_BLESSING_TRAIT);
}

/**
 * 胎児の性別を付け替える。いまの素質から性差補正を外して新しい性別の補正をかけ、
 * 種族（母の種族と性別で決まる）と、性別で形が変わる受け継ぐ特性も合わせる。
 */
function changeFetusSex(genetics, newSex, data) {
  if (!genetics.potentialStats || genetics.childSex === newSex) return { ...genetics, childSex: newSex };
  let childRace = decideChildRace(newSex, data.motherSnapshot, data.fatherSnapshot);
  if (childRace === "人間" && hasDivineBlessing(genetics)) childRace = "半神";
  const stats = { ...genetics.potentialStats };
  (SEX_STAT_BONUS_KEYS[genetics.childSex] || []).forEach(stat => {
    stats[stat] = Math.round(stats[stat] / SEX_STAT_BONUS_RATE);
  });
  SEX_STAT_BONUS_KEYS[newSex].forEach(stat => {
    stats[stat] = Math.round(stats[stat] * SEX_STAT_BONUS_RATE);
  });
  if (genetics.childRace === "ハーピー" && childRace !== "ハーピー") stats.dex = Math.round(stats.dex / HARPY_DEX_RATE);
  if (genetics.childRace !== "ハーピー" && childRace === "ハーピー") stats.dex = Math.round(stats.dex * HARPY_DEX_RATE);
  [...PHYSICAL_STATS, ...MENTAL_STATS].forEach(stat => {
    stats[stat] = clampValue(stats[stat], 1, 60);
  });
  return {
    ...genetics,
    childSex: newSex,
    childRace,
    potentialStats: stats,
    inheritedBodyTraits: convertInheritedTraitsForSex(genetics.inheritedBodyTraits, newSex)
  };
}

function isChildSex(value) {
  return value === "男" || value === "女";
}

function pickFetusGenetics(data) {
  const { childSex, childRace, potentialStats, inheritedBodyTraits, inheritedMindTraits } = data;
  return { childSex, childRace, potentialStats, inheritedBodyTraits, inheritedMindTraits };
}

/**
 * 秘宝「クロトの糸束」。お腹の子の性別と、双子かどうかを定める。
 * いまの胎児をもとに性別を付け替え、二卵性の2人目はすでにいればそれを、いなければ新たに作る。
 * twinType: "" は双子にしない、TWIN_TYPE_IDENTICAL / TWIN_TYPE_FRATERNAL は双子にする。
 * secondChildSex: 二卵性の2人目の性別。省くと1人目と同じにする。
 */
export function applyClothoFate(mother, { childSex, twinType = "", secondChildSex = childSex }) {
  const data = mother?.pregnancy;
  if (!data || !isChildSex(childSex)) return false;
  if (twinType === TWIN_TYPE_FRATERNAL && !isChildSex(secondChildSex)) return false;
  Object.assign(data, changeFetusSex(pickFetusGenetics(data), childSex, data));
  if (twinType === TWIN_TYPE_IDENTICAL) {
    data.twin = { type: TWIN_TYPE_IDENTICAL };
  } else if (twinType === TWIN_TYPE_FRATERNAL) {
    const { type, ...existing } = data.twin?.type === TWIN_TYPE_FRATERNAL ? data.twin : {};
    const second = existing.potentialStats
      ? existing
      : rollChildGenetics(data.motherSnapshot, data.fatherSnapshot, { forcedChildSex: secondChildSex });
    data.twin = { type: TWIN_TYPE_FRATERNAL, ...changeFetusSex(second, secondChildSex, data) };
  } else {
    delete data.twin;
  }
  return true;
}

function startPregnancy(village, mother, father, options = {}) {
  const motherSnapshot = snapshotParent(mother);
  const fatherSnapshot = options.fatherSnapshot || snapshotParent(father);
  const { childSex, childRace, potentialStats, inheritedBodyTraits, inheritedMindTraits } =
    rollChildGenetics(motherSnapshot, fatherSnapshot, options);
  const twinType = rollTwinType();

  mother.pregnancy = {
    months: 0,
    motherName: mother.name,
    geneticFatherName: father?.name || null,
    geneticFatherUnknown: !!options.geneticFatherUnknown,
    motherSnapshot,
    fatherSnapshot,
    childRace,
    childSex,
    potentialStats,
    inheritedBodyTraits,
    inheritedMindTraits,
    fullTermApplied: false,
    ...(twinType ? { twin: rollTwinData(twinType, motherSnapshot, fatherSnapshot, options) } : {})
  };
  addUnique(mother.bodyTraits, "妊娠");
  recordPregnancyHistory(village, mother, father, {
    geneticFatherUnknown: !!options.geneticFatherUnknown,
    source: options.source || (options.geneticFatherUnknown ? "神秘の妊娠" : "妊娠")
  });
  village.log(`${mother.name}が妊娠しました`);
  showPregnancyModal(village, mother, father);
}

/**
 * 出産直後の母体の変化。命名を待つ間に肉体交換が起きると身体側の妊娠が相手へ移り、
 * 同じ妊娠から二度出産してしまうため、身体に関わる分はここで確定させる。
 */
function applyPostpartumToMother(mother) {
  mother.pregnancy = null;
  mother.bodyTraits = mother.bodyTraits.filter(trait => trait !== "妊娠" && trait !== "臨月");
  mother.hp = Math.floor(mother.hp * 0.25);
  addUnique(mother.bodyTraits, "産褥");
  mother.postpartumMonths = POSTPARTUM_MONTHS;
  syncEffectiveStats(mother);
  mother.action = "療養";
  mother.actionTable = ["療養"];
}

function giveBirth(village, mother) {
  const data = mother.pregnancy;
  if (!data) return;

  // 命名が決まるまで村へは加えない。母体の変化だけは先に確定させる。
  applyPostpartumToMother(mother);
  const twinType = getTwinType(data);
  if (twinType) {
    giveTwinBirth(village, mother, data, twinType);
    return;
  }
  const child = createNewbornChild(village, data);
  // 死者の書で魂を宿した子は、名前が使える限り前世の名を受け継ぐ。
  const inheritedName = data.reincarnation?.name && !getChildNameError(data.reincarnation.name, village)
    ? data.reincarnation.name
    : "";
  const childLine = data.reincarnation
    ? getDialogueLine({ character: child, scene: "reincarnation", key: "birth" })
    : "";
  showBirthModal(village, mother, getBirthSpouse(mother, data, village), child, childName => {
    finalizeBirth(village, mother, data, child, childName);
  }, { inheritedName, childLine });
}

function getTwinType(data) {
  const type = data?.twin?.type;
  return type === TWIN_TYPE_IDENTICAL || type === TWIN_TYPE_FRATERNAL ? type : "";
}

/** 2人目の生まれ持つもの。一卵性は1人目と同じ、二卵性は妊娠時に別に決めたもの。 */
function getSecondTwinData(data, twinType) {
  if (twinType === TWIN_TYPE_IDENTICAL) return data;
  const { type, ...genetics } = data.twin;
  return { ...data, ...genetics };
}

/**
 * 転生した双子の名。前世の名に通し番号を付ける。前世の名が使えない時や、
 * 番号付きの名がすでに使われている時は空にして、通常の命名に任せる。
 */
function getTwinInheritedNames(data, village) {
  const baseName = data.reincarnation?.name || "";
  if (!baseName || !CHILD_NAME_PATTERN.test(baseName)) return ["", ""];
  return TWIN_NAME_NUMBERS.map(number => {
    const name = `${baseName}${number}`;
    return isNameReserved(name, village) ? "" : name;
  });
}

/** 双子の出産。2人を続けて名付け、1人ずつ村へ加える。産褥は1回だけ。 */
function giveTwinBirth(village, mother, data, twinType) {
  const first = createNewbornChild(village, data);
  const secondData = getSecondTwinData(data, twinType);
  const second = createNewbornChild(village, secondData);
  if (twinType === TWIN_TYPE_IDENTICAL) {
    // 同じ身体に育つため、大人の身体特性と顔も1人目にそろえる。
    second.adultBodyTraits = [...(first.adultBodyTraits || [])];
    second.adultPortraitFile = first.adultPortraitFile;
    copySeasonBlessing(first, second);
    syncEffectiveStats(second);
  }

  const spouse = getBirthSpouse(mother, data, village);
  const inheritedNames = getTwinInheritedNames(data, village);
  const childLineFor = child => data.reincarnation
    ? getDialogueLine({ character: child, scene: "reincarnation", key: "twinBirth" })
    : "";
  // 二卵性の2人目は神秘の子ではない（半神と加護は1人目だけ）。遺伝父が不明なのは変わらない。
  const secondIsOrdinary = twinType === TWIN_TYPE_FRATERNAL;
  [[first, data, false], [second, secondData, secondIsOrdinary]].forEach(([child, childData, ordinary], index) => {
    showBirthModal(village, mother, spouse, child, childName => {
      finalizeBirth(village, mother, childData, child, childName, { twinType, ordinaryMysticTwin: ordinary });
    }, {
      inheritedName: inheritedNames[index],
      childLine: childLineFor(child),
      twin: { type: twinType, index }
    });
  });
}

/** 赤子を名前なしで生成する。名前と bodyOwner は命名確定時に入れる。 */
// 出産時のモードと妊娠時の父の肉体で判定する。双子で共有する妊娠データは変更しない。
const GOBLIN_SON_RATES = { dex: 1.5, chr: 0.5, eth: 0.5, sexdr: 1.5 };

function createNewbornChild(village, data) {
  const child = new Villager("", data.childSex, 0);
  child.race = normalizeChildRace(data.childRace);
  child.spiritAge = 0;
  child.spiritSex = data.childSex;
  child.potentialStats = { ...data.potentialStats };
  if (isGoblinMode(village) && data.childSex === "男" && data.fatherSnapshot?.race === GOBLIN_RACE) {
    child.race = GOBLIN_RACE;
    for (const [stat, rate] of Object.entries(GOBLIN_SON_RATES)) {
      child.potentialStats[stat] = clampValue(Math.round(child.potentialStats[stat] * rate), 1, 60);
    }
  }
  child.bodyPotentialStats = { ...child.potentialStats };
  child.mindPotentialStats = { ...child.potentialStats };
  const reincarnation = data.reincarnation || null;
  Object.assign(child, child.potentialStats);
  setBaseStatsFromEffective(child);
  child.bodyTraits = ["赤子"];
  child.mindTraits = ["無垢"];
  applyRaceBodyTraits(child);
  applyInheritedBodyTraits(child, data.inheritedBodyTraits || []);
  if (!reincarnation) applyInheritedMindTraits(child, data.inheritedMindTraits || []);
  child.hobby = "";
  child.hp = 100;
  child.mp = 100;
  child.happiness = 50;

  const adult = buildAdultTemplate(child, child.potentialStats);
  child.adultBodyTraits = adult.bodyTraits;
  child.adultMindTraits = adult.mindTraits;
  child.adultHobby = adult.hobby;
  child.adultPortraitFile = adult.portraitFile;
  // 死者の書: 意識を保ったまま転生した精神を、生まれた身体へ宿す。
  if (reincarnation) applyReincarnatedSpirit(child, reincarnation);
  updateChildGrowthStage(child, village);
  return child;
}

/**
 * 死者の書で宿った精神を赤子へ写す。精神性別・精神年齢・口調・精神ステータス・精神特性・趣味は故人のまま。
 * 育ち切っていない子どもの精神だけが伸びしろを持ち、それ以外は生まれた時点で完成した値になる。
 */
function applyReincarnatedSpirit(child, reincarnation) {
  child.reincarnatedFromId = reincarnation.departedId;
  // 旧形式の予約（精神年齢を持たない）は、成人した精神として扱う。
  child.spiritAge = Number(reincarnation.spiritAge ?? 16) || 0;
  child.spiritSex = reincarnation.spiritSex || child.spiritSex;
  child.hobby = reincarnation.hobby || "";
  child.mindTraits = [...(reincarnation.mindTraits || [])];
  child.childMindTrait = reincarnation.childMindTrait || "";
  child.adultMindTraits = [...(reincarnation.adultMindTraits || [])];
  child.adultHobby = reincarnation.adultHobby || "";
  child.adultMindReached = !!reincarnation.adultMindReached;
  child.mindPotentialStats = reincarnation.mindPotentialStats ? { ...reincarnation.mindPotentialStats } : null;
  const base = reincarnation.mentalBase || reincarnation.mentalStats || {};
  const acquired = reincarnation.mentalAcquired || {};
  MENTAL_STATS.forEach(stat => {
    setBaseStat(child, stat, Number(base[stat]) || 0, { sync: false });
    child.acquiredStatMods[stat] = Number(acquired[stat]) || 0;
  });
  child.speechType = reincarnation.speechType || determineSpeechType(child);
  syncEffectiveStats(child);
}

/** 命名確定後の出産処理。ここで初めて子が村へ加わる。 */
function finalizeBirth(village, mother, data, child, childName, { twinType = "", ordinaryMysticTwin = false } = {}) {
  child.name = childName;
  child.bodyOwner = childName;
  child.bodyOwnerId = child.id;

  addRelationship(child, "母", mother);
  addRelationship(mother, "子", child);
  // 遺伝上の親は妊娠時点の肉体の持ち主。既に村を去っていることもあるためスナップショットで持つ。
  addRelationship(child, "遺伝母", {
    id: data.motherSnapshot?.bodyOwnerId ?? null,
    name: data.motherSnapshot?.bodyOwner || data.motherSnapshot?.name || "不明"
  });
  addRelationship(child, "遺伝父", data.geneticFatherUnknown
    ? { id: null, name: "不明" }
    : {
      id: data.fatherSnapshot?.bodyOwnerId ?? null,
      name: data.fatherSnapshot?.bodyOwner || data.fatherSnapshot?.name || "不明"
    });

  const spouse = getBirthSpouse(mother, data, village);
  if (spouse) {
    const spouseParentPrefix = spouse.bodySex === "女" ? "母" : "父";
    addRelationship(child, spouseParentPrefix, spouse);
    addRelationship(spouse, "子", child);
  }

  mother.happiness = clampValue(mother.happiness + 50, 0, 100);

  if (spouse) {
    spouse.happiness = clampValue(spouse.happiness + 30, 0, 100);
  }

  addNonHousePopLimitBonus(village, 1);
  village.villagers.push(child);
  recordBirthHistory(village, mother, child, {
    spouse,
    geneticFatherUnknown: !!data.geneticFatherUnknown,
    ordinaryMysticTwin,
    twin: !!twinType
  });
  village.log(`${mother.name}が${child.name}を出産しました。人口上限+1`);
  if (data.reincarnation) {
    // 生後1年の専用会話のため、転生して生まれた月を残す。
    child.reincarnatedAt = (Number(village.year) || 0) * 12 + (Number(village.month) || 1) - 1;
    village.log(`${child.name}は${data.reincarnation.name}の意識を保ったまま生まれました`);
  }
}

export function getReproductiveStatusLine(character) {
  if (hasTrait(character, "臨月")) {
    return getDialogueLine({ character, scene: "reproduction", key: "fullTermConversation" });
  }
  if (hasTrait(character, "妊娠")) {
    return getDialogueLine({ character, scene: "reproduction", key: "pregnantConversation" });
  }
  if (hasTrait(character, "産褥")) {
    return getDialogueLine({ character, scene: "reproduction", key: "postpartumConversation" });
  }
  if (hasMindTrait(character, "無垢") || hasMindTrait(character, "萌芽")) {
    return getDialogueLine({ character, scene: "status", key: "healthy" });
  }
  return null;
}

function getPregnancyNoticeLine(character, role, partner) {
  const key = role === "mother" ? "pregnancyNoticeParent" : "pregnancyNoticePartner";
  return getDialogueLine({
    character,
    scene: "reproduction",
    key,
    context: { partner }
  }) || "";
}

const reproductionModalQueue = [];
let isShowingReproductionModal = false;
const afterReproductionModalQueue = [];

/** 妊娠・出産・成人モーダルの表示中か。月初イベントの待機判定に使う。 */
export function isReproductionModalOpen() {
  return isShowingReproductionModal;
}

function enqueueReproductionModal(renderModal) {
  if (typeof document === "undefined") return;
  reproductionModalQueue.push(renderModal);
  if (isShowingReproductionModal) return;
  showNextReproductionModal();
}

/**
 * 妊娠・出産・成人のモーダルを閉じ終えてから処理を回す。
 * 生まれた子は命名が決まるまで村にいないため、保存などは命名の後まで待たせる。
 */
export function runAfterReproductionModals(callback) {
  if (!isShowingReproductionModal && reproductionModalQueue.length === 0) {
    callback();
    return;
  }
  afterReproductionModalQueue.push(callback);
}

function showNextReproductionModal() {
  const renderModal = reproductionModalQueue.shift();
  if (!renderModal) {
    isShowingReproductionModal = false;
    afterReproductionModalQueue.splice(0).forEach(callback => callback());
    return;
  }
  isShowingReproductionModal = true;
  renderModal(() => {
    isShowingReproductionModal = false;
    showNextReproductionModal();
  });
}

function closeQueuedReproductionModal(village, overlay, modal, onClosed) {
  overlay.remove();
  modal.remove();
  import("./ui.js").then(module => module.updateUI(village));
  onClosed();
}

function showPregnancyModal(village, mother, father) {
  enqueueReproductionModal(onClosed => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9998;";
    const modal = document.createElement("div");
    modal.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;padding:20px;max-width:560px;width:calc(100% - 32px);border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,0.35);z-index:9999;";
    modal.innerHTML = `
      <h2>妊娠</h2>
      <p>${mother.name}が妊娠しました。</p>
      ${renderPortraitLine(mother, getPregnancyNoticeLine(mother, "mother", father))}
      ${father ? renderPortraitLine(father, getPregnancyNoticeLine(father, "father", mother)) : ""}
      <button type="button" data-close-reproduction-modal>閉じる</button>
    `;
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    modal.querySelector("[data-close-reproduction-modal]").onclick = () => {
      closeQueuedReproductionModal(village, overlay, modal, onClosed);
    };
  });
}

/**
 * 狼は精神年齢1歳で「未成熟」が外れ、一人前として扱われる。
 * 人間の成人と同じ節目なので、同じ形の告知モーダルを出す。
 */
function announceWolfMaturity(village, child) {
  if (!village || child?.race !== "狼") return;
  if ((Number(child.spiritAge) || 0) !== 1 || child.adultModalShown) return;

  village.log(`${child.name}は一人前になりました`);
  recordAdulthoodHistory(village, child, { source: "成長", label: "成狼" });
  child.adultModalShown = true;
  showAdultModal(village, child, {
    title: "一人前",
    message: `${child.name}は一人前になりました。`
  });
}

function getAdultLine(character) {
  return getDialogueLine({ character, scene: "reproduction", key: "adult" }) || "";
}

function showAdultModal(village, character, { title = "成人", message = "" } = {}) {
  const bodyText = message || `${character.name}が成人しました。`;
  enqueueReproductionModal(onClosed => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9998;";
    const modal = document.createElement("div");
    modal.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;padding:20px;max-width:560px;width:calc(100% - 32px);border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,0.35);z-index:9999;";
    modal.innerHTML = `
      <h2>${title}</h2>
      <p>${bodyText}</p>
      ${renderPortraitLine(character, getAdultLine(character))}
      <button type="button" data-close-reproduction-modal>閉じる</button>
    `;
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    modal.querySelector("[data-close-reproduction-modal]").onclick = () => {
      closeQueuedReproductionModal(village, overlay, modal, onClosed);
    };
  });
}

function getBirthLine(character, role, { twins = false } = {}) {
  if (!character) return "";
  const key = role === "母"
    ? (twins ? "birthParentTwins" : "birthParent")
    : (twins ? "birthPartnerTwins" : "birthPartner");
  return getDialogueLine({
    character,
    scene: "reproduction",
    key,
    context: { roleLabel: role }
  }) || "";
}

const CHILD_NAME_MAX_LENGTH = 8;
// 関係文字列とログが名前をそのまま埋め込むため、使える文字を絞る。
const CHILD_NAME_PATTERN = /^[0-9A-Za-z０-９\u3041-\u3096\u30A1-\u30FA\u30FC\u4E00-\u9FFF々・＝]+$/;

/** 未命名の赤子の呼び名 */
function getUnnamedChildLabel(child) {
  return child.bodySex === "男" ? "男の子" : "女の子";
}

/** オートネームの候補。確定するまで使用済みには登録しない。 */
function rollChildName(village, child, excludedName = "") {
  return generateRandomName(child.bodySex, {
    existingNames: [excludedName].filter(Boolean),
    village
  });
}

/** プレイヤーが入力した名前の可否。使えない場合は理由を返す。 */
function getChildNameError(name, village) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return "名を入力してください。";
  if ([...trimmed].length > CHILD_NAME_MAX_LENGTH) return `名は${CHILD_NAME_MAX_LENGTH}文字までです。`;
  if (!CHILD_NAME_PATTERN.test(trimmed)) return "使えるのは かな・カタカナ・漢字・英数字・「ー」「・」「＝」だけです。";
  if (/の(母|父|息子|娘)$/.test(trimmed)) return "「〜の母」「〜の娘」などで終わる名は、続柄と紛れるため使えません。";
  if (trimmed === "既婚") return "その名は使えません。";
  const taken = isNameReserved(trimmed, village);
  if (taken) return "同じ名の者がすでにいます。";
  return "";
}

function getBirthMessage(village, mother, child, twin) {
  const childLabel = child.bodySex === "男" ? "男児" : "女児";
  const captiveNote = isCaptive(mother, village) ? "子は村で育てられることになりました。" : "";
  if (!twin) return `${mother.name}が${childLabel}を産みました。${captiveNote}`;
  if (twin.index === 0) {
    const twinLabel = twin.type === TWIN_TYPE_IDENTICAL ? "一卵性" : "二卵性";
    return `${mother.name}が${twinLabel}の双子を産みました。一人目は${childLabel}です。${captiveNote}`;
  }
  return twin.type === TWIN_TYPE_IDENTICAL
    ? `二人目は${childLabel}です。一人目と瓜二つの顔立ちをしています。`
    : `二人目は${childLabel}です。`;
}

/** twin: 双子の時の { type, index }。2人目の画面では親のひと言を省く。 */
function showBirthModal(village, mother, father, child, onNamed, { inheritedName = "", childLine = "", twin = null } = {}) {
  const showParents = !twin || twin.index === 0;
  enqueueReproductionModal(onClosed => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9998;";
    const modal = document.createElement("div");
    modal.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;padding:20px;max-width:520px;width:calc(100% - 32px);border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,0.35);z-index:9999;";
    modal.innerHTML = `
      <h2>${twin ? "双子の出産" : "出産"}</h2>
      <p>${getBirthMessage(village, mother, child, twin)}</p>
      ${showParents ? renderPortraitLine(mother, getBirthLine(mother, "母", { twins: !!twin })) : ""}
      ${showParents && father ? renderPortraitLine(father, getBirthLine(father, "父", { twins: !!twin })) : ""}
      ${renderPortraitLine(child, childLine || "……すやすや眠っている。", getUnnamedChildLabel(child))}
      ${inheritedName ? `
      <div data-birth-inherit>
        <p>この子は前世の名「${inheritedName}」を受け継いでいます。</p>
        <button type="button" data-inherit-name>名を受け継ぐ</button>
      </div>` : ""}
      <div data-birth-choice ${inheritedName ? "hidden" : ""}>
        <button type="button" data-name-child>バッカスが命名する</button>
        <button type="button" data-leave-name>村人に任せる</button>
      </div>
      <div data-birth-naming hidden>
        <input type="text" data-child-name maxlength="${CHILD_NAME_MAX_LENGTH}" style="width:12em;">
        <button type="button" data-auto-name>自動命名</button>
        <button type="button" data-confirm-name>決定</button>
        <p data-name-error style="color:#b3261e;margin:6px 0 0;" hidden></p>
      </div>
    `;
    document.body.appendChild(overlay);
    document.body.appendChild(modal);

    const choiceArea = modal.querySelector("[data-birth-choice]");
    const namingArea = modal.querySelector("[data-birth-naming]");
    const nameInput = modal.querySelector("[data-child-name]");
    const errorText = modal.querySelector("[data-name-error]");

    const decideName = name => {
      // 先に村へ加えてから閉じる。次の出産モーダルが同じ名前を候補に出さないため。
      onNamed(name);
      closeQueuedReproductionModal(village, overlay, modal, onClosed);
    };

    modal.querySelector("[data-leave-name]").onclick = () => {
      decideName(rollChildName(village, child));
    };
    const inheritButton = modal.querySelector("[data-inherit-name]");
    if (inheritButton) inheritButton.onclick = () => decideName(inheritedName);
    modal.querySelector("[data-name-child]").onclick = () => {
      choiceArea.hidden = true;
      namingArea.hidden = false;
      nameInput.focus();
    };
    // 押すたびに、今入っている名前とは別の候補を入れる。
    modal.querySelector("[data-auto-name]").onclick = () => {
      nameInput.value = rollChildName(village, child, nameInput.value.trim());
      errorText.hidden = true;
      nameInput.focus();
    };
    modal.querySelector("[data-confirm-name]").onclick = () => {
      const name = nameInput.value.trim();
      const error = getChildNameError(name, village);
      if (error) {
        errorText.textContent = error;
        errorText.hidden = false;
        nameInput.focus();
        return;
      }
      decideName(name);
    };
  });
}

function renderPortraitLine(character, line, displayName = "") {
  return `
    <div style="display:grid;grid-template-columns:72px 1fr;gap:12px;margin:12px 0;align-items:center;">
      ${getPortraitSpriteHtml(character, { size: 72, alt: displayName || character.name, extraStyle: "border:1px solid #ddd;background-color:#f0f0f0;" })}
      <p><strong>${displayName || character.name}</strong>: ${line}</p>
    </div>
  `;
}
