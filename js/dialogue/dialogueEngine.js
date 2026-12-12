import {
  getToneLookupKeys,
  getSpecialDialogueToneFallbackLines,
  getSpecialToneLookupKeys,
  isChildlikeDialogueTone,
  isSpecialDialogueTone,
  normalizeDialogueTone,
  resolveDialogueTone,
  resolveStoredSpeechType,
  uniqueKeys
} from "../data/dialogue/toneProfiles.js";
import { PERSONALITY_LINES, PERSONALITY_TOPICS } from "../data/dialogue/personalityLines.js";
import { LAZY_LINES, STATUS_LINES } from "../data/dialogue/statusLines.js";
import { SEASONAL_LINES } from "../data/dialogue/seasonLines.js";
import { CONDITION_LINES } from "../data/dialogue/conditionLines.js";
import { JOB_LINES } from "../data/dialogue/jobLines.js";
import { REPRODUCTION_LINES } from "../data/dialogue/reproductionLines.js";
import { EXCHANGE_SITUATION_LINES } from "../data/dialogue/exchangeSituationLines.js";
import { SECRET_TREASURE_LINES } from "../data/dialogue/secretTreasureLines.js";
import { LACHESIS_LINES } from "../data/dialogue/lachesisLines.js";
import { REINCARNATION_LINES } from "../data/dialogue/reincarnationLines.js";
import { MIRACLE_RESULT_LINES, RARE_GUEST_LINES, THUNDERBOLT_RAIDER_LINES } from "../data/dialogue/miracleLines.js";
import { TUTORIAL_LINES } from "../data/dialogue/tutorialLines.js";
import {
  getGoblinVillageVisitorLine,
  getYoungFemaleVillageVisitorLines,
  isYoungFemaleMajorityVillage,
  getVisitorLineKey,
  VISITOR_APOCALYPSE_GENERIC_LINES,
  VISITOR_APOCALYPSE_LINES,
  VISITOR_GENERIC_LINES,
  VISITOR_JOIN_GENERIC_LINES,
  VISITOR_JOIN_LINES,
  VISITOR_LINES
} from "../data/dialogue/visitorLines.js";
import {
  BUDDING_EVENT_LINES,
  EVENT_LINES_BY_SPEECH_TYPE,
  INFANT_EVENT_LINES,
  SPEECH_TYPE_LINE_FALLBACKS,
  SPEECH_TYPE_TONES,
  createRandomEventFallbackLines,
  expandEventVillagerLines,
  findLineByKeys
} from "../data/dialogue/randomEventLines.js";
import {
  BODY_RETURN_REACTION_LINES,
  BODY_EXCHANGE_SOURCE_RACE_LINES,
  BODY_EXCHANGE_REACTION_LINES,
  DEMIHUMAN_KNIGHT_HUMAN_BODY_LINES,
  SLAVE_EXCHANGE_LINES,
  SLAVE_TRADER_EXCHANGE_LINES
} from "../data/dialogue/exchangeLines.js";
import {
  FREED_SLAVE_JOIN_LINES,
  FREED_SLAVE_LINES,
  SLAVE_LINES,
  SLAVE_PURCHASE_JOIN_LINES,
  SLAVE_TRADER_EXCHANGED_LINES,
  SLAVE_TRADER_PITCH_LINES,
  SLAVE_TRADER_SALE_LINES,
  SLAVE_TRADER_SALE_LINES_BY_TYPE,
  SLAVE_TRADER_SOLD_LINES
} from "../data/dialogue/slaveTradeLines.js";
import { findTradedSlave, isEnslaved, isSlaveOf } from "../domain/slaveTrade.js";
import {
  CAPTIVE_JOIN_LINES,
  filterLinesForBody,
  CAPTIVE_RELEASE_LINES,
  FORMER_CAPTIVE_LINES
} from "../data/dialogue/captiveLines.js";
import { isApocalypseActive, isSaltPillar, SALT_PILLAR_TRAIT } from "../domain/apocalypseRules.js";
import { isGoblinMajorityVillage } from "../domain/gameMode.js";
import { FORMER_CAPTIVE_ADJUSTMENT_MONTHS } from "../captives.js";

export { resolveDialogueTone, resolveStoredSpeechType } from "../data/dialogue/toneProfiles.js";

export const CONVERSATION_PRIORITY = {
  NORMAL: 1,
  SEVERE: 2,
  EMERGENCY: 3,
  CRITICAL: 4
};

const SEASON_TRAITS = ["春", "夏", "秋", "冬"];
const NON_HUMANOID_EXCHANGE_RACES = new Set(["狼", "スフィンクス", "マンティコア"]);

const BODY_CONDITION_CANDIDATES = [
  { trait: "危篤", scene: "condition", key: "critical", priority: CONVERSATION_PRIORITY.CRITICAL },
  { trait: "負傷", scene: "condition", key: "injured", priority: CONVERSATION_PRIORITY.SEVERE },
  { trait: "疫病", scene: "condition", key: "epidemic", priority: CONVERSATION_PRIORITY.SEVERE },
  { trait: "過労", scene: "condition", key: "overwork", priority: CONVERSATION_PRIORITY.SEVERE },
  { trait: "産褥", scene: "reproduction", key: "postpartumConversation", priority: CONVERSATION_PRIORITY.NORMAL },
  { trait: "飢餓", scene: "condition", key: "hunger", priority: CONVERSATION_PRIORITY.SEVERE },
  { trait: "凍え", scene: "condition", key: "cold", priority: CONVERSATION_PRIORITY.SEVERE },
  { trait: "疲労", scene: "status", key: "tired", priority: CONVERSATION_PRIORITY.NORMAL }
];

const MIND_CONDITION_CANDIDATES = [
  { trait: "抑鬱", scene: "condition", key: "depression", priority: CONVERSATION_PRIORITY.SEVERE },
  { trait: "狂乱", scene: "condition", key: "madness", priority: CONVERSATION_PRIORITY.EMERGENCY },
  { trait: "心労", scene: "condition", key: "mentalStress", priority: CONVERSATION_PRIORITY.NORMAL }
];

// 戦いを拒む精神特性を持つ村人は、襲撃中の会話を本人の立場に合わせて差し替える。
// より具体的な誓いである不殺を先に見る。
const RAID_STATUS_KEYS_BY_MIND_TRAIT = [
  { trait: "トラウマ", key: "raidTrauma" },
  { trait: "不殺", key: "raidNoKilling" },
  { trait: "非戦主義", key: "raidPacifist" }
];

export function pickDialogueLine(value, context = {}) {
  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    return pickDialogueLine(value[Math.floor(Math.random() * value.length)], context);
  }
  if (typeof value === "function") return value(context);
  return value || null;
}

function asLineArray(value, context = {}) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(item => pickDialogueLine(item, context)).filter(Boolean);
  const line = pickDialogueLine(value, context);
  return line ? [line] : [];
}

function selectToneLines(group, character, context = {}) {
  if (!group) return [];
  const tone = resolveDialogueTone(character);
  if (isSpecialDialogueTone(tone)) {
    const keys = getSpecialToneLookupKeys(tone);
    const key = keys.find(candidate => group[candidate]);
    return key
      ? asLineArray(group[key], context)
      : asLineArray(getSpecialDialogueToneFallbackLines(tone), context);
  }
  const keys = getToneLookupKeys(tone, character);
  const key = keys.find(candidate => group[candidate]);
  return key ? asLineArray(group[key], context) : [];
}

// 雷霆は襲撃者だけを撃つ。口調の共通セリフより、襲撃者の種別ごとの反応を優先する。
function getMiracleLines(character, key, context = {}) {
  if (key === "thunderbolt") {
    const raiderLines = THUNDERBOLT_RAIDER_LINES[character?.raiderType];
    if (raiderLines) return asLineArray(raiderLines, context);
  }
  // 稀人の奇跡は、呼ばれた種族ごとのひと言。種族の文がなければ口調の共通セリフで受ける。
  if (key === "rareGuest") {
    const guestLines = RARE_GUEST_LINES[character?.rareVisitorType || character?.race];
    return guestLines ? asLineArray(guestLines, context) : selectToneLines(MIRACLE_RESULT_LINES.generic, character, { miracleName: "稀人の奇跡", ...context });
  }
  return selectToneLines(MIRACLE_RESULT_LINES[key], character, context);
}

function getStatusLines(character, status, context = {}) {
  return selectToneLines(STATUS_LINES[status], character, context);
}

// 奴隷の種族ごとの文は、生まれ持った体でいる間だけ使う。
// 交換で別の体にいる間や種族の文がない場合は、口調ごとの文で受ける。
function getSlaveTypeLines(group, key, character, context = {}) {
  const typeLines = hasDifferentBodyOwner(character) ? null : group.byType[key];
  return typeLines ? asLineArray(typeLines, context) : selectToneLines(group.byTone, character, context);
}

function getVisitorLines(visitorType, context = {}) {
  if (context.apocalypseActive) {
    const apocalypseLines = asLineArray(
      VISITOR_APOCALYPSE_LINES[visitorType] || VISITOR_APOCALYPSE_GENERIC_LINES
    );
    if (apocalypseLines.length > 0) return apocalypseLines;
  }
  return asLineArray(VISITOR_LINES[visitorType] || VISITOR_GENERIC_LINES);
}

function getRandomEventMood(eventKey, kind) {
  const mood = kind === "mythic" ? "mythic" : kind === "good" ? "happy" : "hardship";
  return eventKey ? mood : "default";
}

export function getChildlikeRandomEventLine(character, { eventKey = null, kind = null, mood = null } = {}) {
  const tone = normalizeDialogueTone(resolveDialogueTone(character));
  if (tone === "ゴブリン幼児") {
    const lines = BUDDING_EVENT_LINES.goblinChild;
    return pickDialogueLine(EVENT_LINES_BY_SPEECH_TYPE[eventKey]?.[tone]
      || lines[mood || getRandomEventMood(eventKey, kind)] || lines.default);
  }
  if (eventKey && isChildlikeDialogueTone(tone)) {
    const eventLine = findLineByKeys(EVENT_LINES_BY_SPEECH_TYPE[eventKey], getToneLookupKeys(tone, character));
    if (eventLine) return pickDialogueLine(eventLine);
  }

  if (tone === "赤子") return pickDialogueLine(INFANT_EVENT_LINES);

  if (tone === "男児" || tone === "女児") {
    const sexKey = tone === "女児" ? "female" : "male";
    const eventMood = mood || getRandomEventMood(eventKey, kind);
    const lines = BUDDING_EVENT_LINES[sexKey] || BUDDING_EVENT_LINES.male;
    return pickDialogueLine(lines[eventMood] || lines.default);
  }

  return null;
}

export function selectRandomEventLineBySpeechType(group, speechType, character, options = {}) {
  if (!group) return null;
  const extraKeys = Array.isArray(options.extraKeys) ? options.extraKeys : [];
  if (isSpecialDialogueTone(speechType)) {
    const keys = getSpecialToneLookupKeys(speechType);
    return findLineByKeys(group, keys) || getSpecialDialogueToneFallbackLines(speechType);
  }

  const genderFallback = character?.spiritSex === "女" ? "普通Ｆ" : "普通Ｍ";
  const keys = uniqueKeys([
    ...extraKeys,
    speechType,
    ...(SPEECH_TYPE_LINE_FALLBACKS[speechType] || []),
    genderFallback,
    ...(SPEECH_TYPE_LINE_FALLBACKS[genderFallback] || []),
    "普通Ｆ",
    "普通Ｍ",
    "female",
    "male"
  ]);
  return findLineByKeys(group, keys);
}

// 同じイベントで複数人が話す場合に、セリフが被らないよう話者ごとの候補を選び分ける。
function pickLineByVariant(value, variantIndex) {
  if (!Number.isInteger(variantIndex) || !Array.isArray(value) || value.length < 2) return null;
  return pickDialogueLine(value[variantIndex % value.length]);
}

/**
 * 生まれ持った肉体が特殊種族だった者が、その体を離れた直後の反応。
 * 借りていただけの肉体では出さないため、口調のセリフがそのまま残る。
 */
/**
 * 奴隷・奴隷商人が肉体交換されたときの反応。当てはまらない者は空配列を返し、通常の交換セリフに任せる。
 * partner は同じ交換の相手で、奴隷と奴隷商人が入れ替わったかの判定に使う。
 */
export function getSlaveTradeExchangeLines(character, partner = null, context = {}) {
  if (isEnslaved(character)) {
    const group = isSlaveOf(character, partner) ? SLAVE_EXCHANGE_LINES.withTrader : SLAVE_EXCHANGE_LINES.other;
    const typeLines = character.lastBodyExchangeFromOwnBody ? group[character.slaveType] : null;
    return typeLines ? asLineArray(typeLines, context) : selectToneLines(SLAVE_EXCHANGE_LINES.byTone, character, context);
  }
  if (character?.slaveTrade && character.lastBodyExchangeFromOwnBody) {
    if (!isSlaveOf(partner, character)) return asLineArray(SLAVE_TRADER_EXCHANGE_LINES.other, context);
    // 奴隷が生まれ持った体を離れた時だけ、その種族の体に入った文を使う。
    const typeLines = partner.lastBodyExchangeFromOwnBody
      ? SLAVE_TRADER_EXCHANGE_LINES.withSlaveByType[partner.slaveType]
      : null;
    return asLineArray(typeLines || SLAVE_TRADER_EXCHANGE_LINES.withSlave, context);
  }
  return [];
}

// 亜人騎士団が、交換で魔物の体から人間系の体へ移ったときの反応。人間系どうしの交換では話さない。
const DEMIHUMAN_KNIGHT_HUMAN_RACES = new Set(["人間", "半神"]);

export function getDemihumanKnightHumanBodyLines(character, context = {}) {
  const lines = DEMIHUMAN_KNIGHT_HUMAN_BODY_LINES[character?.raiderType];
  if (!lines || !DEMIHUMAN_KNIGHT_HUMAN_RACES.has(character.race)) return [];
  if (DEMIHUMAN_KNIGHT_HUMAN_RACES.has(character.lastBodyExchangeSourceRace)) return [];
  return asLineArray(lines, context);
}

// 交換前は別の身体、交換後は本人の身体になった者だけが帰還の反応を話す。
export function getBodyReturnReactionLines(character, context = {}) {
  if (!character?.lastBodyExchangeReturnedToOwnBody || isSaltPillar(character)) return [];
  if (character.mindTraits?.includes("襲撃者")) {
    const raiderType = ["野盗", "ゴブリン", "狼", "キュクロプス", "ハーピー"]
      .find(type => character.name?.includes(type));
    const lines = BODY_RETURN_REACTION_LINES[`襲撃者:${raiderType}`] || BODY_RETURN_REACTION_LINES[raiderType];
    if (lines) return asLineArray(lines, context);
  }
  return selectToneLines(BODY_RETURN_REACTION_LINES, character, context);
}

export function getBodyExchangeSourceRaceLines(character, context = {}) {
  if (!character?.lastBodyExchangeFromOwnBody) return [];
  const sourceRace = character?.lastBodyExchangeSourceRace;
  if (!sourceRace || sourceRace === character?.race) return [];
  const group = BODY_EXCHANGE_SOURCE_RACE_LINES[sourceRace];
  return group ? selectToneLines(group, character, context) : [];
}

function getRandomEventLine(character, eventKey, { kind = null, subject = null, mood = null, variantIndex = null } = {}) {
  const isBodyExchangeEvent = eventKey === "lightning2";
  // 塩と化した身体は声を出せない。落雷の交換でも交換の奇跡と同じ沈黙を返す。
  if (isBodyExchangeEvent && isSaltPillar(character)) {
    return pickDialogueLine(BODY_EXCHANGE_REACTION_LINES[SALT_PILLAR_TRAIT]);
  }
  if (!isBodyExchangeEvent) {
    const childLine = getChildlikeRandomEventLine(character, { eventKey, kind, mood });
    if (childLine) return childLine;
  }

  const speechType = isBodyExchangeEvent ? resolveDialogueTone(character) : resolveStoredSpeechType(character);
  if (isBodyExchangeEvent) {
    const returnLines = getBodyReturnReactionLines(character);
    if (returnLines.length > 0) return pickLineByVariant(returnLines, variantIndex) || pickDialogueLine(returnLines);
    const raceLines = getBodyExchangeSourceRaceLines(character);
    if (raceLines.length > 0) return pickLineByVariant(raceLines, variantIndex) || pickDialogueLine(raceLines);
  }
  const eventLine = selectRandomEventLineBySpeechType(EVENT_LINES_BY_SPEECH_TYPE[eventKey], speechType, character);
  if (eventLine) return pickLineByVariant(eventLine, variantIndex) || pickDialogueLine(eventLine);

  if (isBodyExchangeEvent) {
    const childLine = getChildlikeRandomEventLine(character, { eventKey, kind, mood });
    if (childLine) return childLine;
  }

  const fallbackLines = createRandomEventFallbackLines(subject || "出来事");
  const eventMood = mood || getRandomEventMood(eventKey, kind);
  const group = fallbackLines[eventMood] || fallbackLines[kind] || fallbackLines.happy;
  const selected = selectRandomEventLineBySpeechType(expandEventVillagerLines(group), speechType, character);
  return pickLineByVariant(selected, variantIndex) || pickDialogueLine(selected);
}

function getRandomEventSecondLine(character, eventKey, { base = null, speechType = null, kind = null, mood = null } = {}) {
  const childLine = getChildlikeRandomEventLine(character, { eventKey, kind, mood });
  if (childLine) return childLine;
  if (!base) return null;

  const resolvedSpeechType = speechType || resolveStoredSpeechType(character);
  if (isSpecialDialogueTone(resolvedSpeechType)) {
    return pickDialogueLine(getSpecialDialogueToneFallbackLines(resolvedSpeechType));
  }
  const style = SPEECH_TYPE_TONES[resolvedSpeechType] || (character?.spiritSex === "女" ? "female" : "male");
  const isMale = character?.spiritSex !== "女";

  if (eventKey === "fight") {
    if (style === "polite") return `${base}のです。そこをどいてください。`;
    if (style === "cool") return `${base}。ここで引く気はない。`;
    if (style === "bold") return isMale ? `${base}んだよ。やるなら来い！` : `${base}わ。やるなら来なさい！`;
    if (style === "shy") return `${base}です……もう黙っていられません……`;
    if (style === "bright") return `${base}よ！ さすがに怒るからね！`;
    return isMale ? `${base}。もう黙っていられない。` : `${base}わ。もう黙っていられません。`;
  }

  if (eventKey === "drunk") {
    if (style === "polite") return `${base}ようですが、まだ席は立ちませんよ。`;
    if (style === "cool") return `${base}。だが問題はない、たぶん。`;
    if (style === "bold") return isMale ? `${base}んだよ！ もっと酒を持ってこい！` : `${base}のよ！ もっと飲ませなさい！`;
    if (style === "shy") return `${base}みたいです……えへへ、変ですね……`;
    if (style === "bright") return `${base}よ！ 今日はもっと楽しくしよう！`;
    return isMale ? `${base}。まだ飲める。` : `${base}みたいです。まだ平気です。`;
  }

  if (style === "polite") return `${base}ようです。丁寧に受け止めたいですね。`;
  if (style === "cool") return `${base}。状況を見極めよう。`;
  if (style === "bold") return isMale ? `${base}！ この勢い、無駄にしねえ！` : `${base}！ この勢い、無駄にしないわ！`;
  if (style === "shy") return `${base}みたいです……まだ少し落ち着きません……`;
  if (style === "bright") return `${base}！ なんだか胸が騒ぐね！`;
  return isMale ? `${base}な。少し様子を見よう。` : `${base}ようです。少し様子を見ましょう。`;
}

export function getDialogueLines({ character, scene, key, context = {} }) {
  switch (scene) {
    case "status":
      return getStatusLines(character, key, context);
    case "personality":
      return asLineArray(PERSONALITY_LINES[key]?.[resolveDialogueTone(character)] || [], context);
    case "lazy":
      return selectToneLines(LAZY_LINES, character, context);
    case "season":
      return selectToneLines(SEASONAL_LINES[key], character, context);
    case "condition":
      return selectToneLines(CONDITION_LINES[key], character, context);
    case "job":
      return selectToneLines(JOB_LINES[key], character, context);
    case "reproduction":
      return selectToneLines(REPRODUCTION_LINES[key], character, context);
    case "exchangeSituation":
      return selectToneLines(EXCHANGE_SITUATION_LINES[key], character, context);
    case "secretTreasure":
      return selectToneLines(SECRET_TREASURE_LINES[key], character, context);
    case "lachesis":
      return selectToneLines(LACHESIS_LINES[key], character, context);
    case "reincarnation":
      // 文に入れる今の身体の種族と性別は、話す本人から取る。
      return selectToneLines(REINCARNATION_LINES[key], character, {
        ...context,
        race: character?.race || "人間",
        bodySex: character?.bodySex === "女" ? "女" : "男"
      });
    case "miracle":
      return getMiracleLines(character, key, context);
    case "tutorial":
      return selectToneLines(TUTORIAL_LINES[key], character, context);
    case "captiveJoin":
    {
      // 加入した時点の肉体に合う行だけを使う。合う行がなければ共通の行で受ける。
      const joinLines = filterLinesForBody(CAPTIVE_JOIN_LINES[key], character);
      return asLineArray(joinLines.length > 0 ? joinLines : CAPTIVE_JOIN_LINES.default, context);
    }
    case "captiveRelease":
      return selectToneLines(CAPTIVE_RELEASE_LINES, character, context);
    case "formerCaptive":
      return selectToneLines(FORMER_CAPTIVE_LINES[key], character, context);
    case "visitorJoin":
      return asLineArray(VISITOR_JOIN_LINES[key] || VISITOR_JOIN_GENERIC_LINES, context);
    case "visitor":
      return getVisitorLines(key, context);
    case "slave":
      return getSlaveTypeLines(SLAVE_LINES, key, character, context);
    case "freedSlave":
      return getSlaveTypeLines(FREED_SLAVE_LINES, key, character, context);
    case "slavePurchaseJoin":
      return getSlaveTypeLines(SLAVE_PURCHASE_JOIN_LINES, key, character, context);
    case "freedSlaveJoin":
      return getSlaveTypeLines(FREED_SLAVE_JOIN_LINES, key, character, context);
    case "slaveSale":
      return asLineArray(SLAVE_TRADER_SALE_LINES_BY_TYPE[key] || SLAVE_TRADER_SALE_LINES, context);
    default:
      return [];
  }
}

export function getDialogueLine({ character, scene, key, context = {} }) {
  if (scene === "randomEvent") {
    return getRandomEventLine(character, key, context);
  }
  if (scene === "randomEventSecond") {
    return getRandomEventSecondLine(character, key, context);
  }
  return pickDialogueLine(getDialogueLines({ character, scene, key, context }), context);
}

function hasTrait(character, trait, property) {
  return Array.isArray(character?.[property]) && character[property].includes(trait);
}

function addCandidate(candidates, character, candidate, context) {
  const id = `${candidate.scene}:${candidate.key}`;
  if (candidates.some(existing => `${existing.scene}:${existing.key}` === id)) return;
  if (getDialogueLines({ character, scene: candidate.scene, key: candidate.key, context }).length === 0) return;
  candidates.push(candidate);
}

function getStatOrDefault(value, defaultValue) {
  const number = Number(value);
  return Number.isFinite(number) ? number : defaultValue;
}

function getHealthStatus(character) {
  const hp = getStatOrDefault(character?.hp, 100);
  const mp = getStatOrDefault(character?.mp, 100);
  if (hp <= 33 || mp <= 33) return { key: "exhausted", priority: CONVERSATION_PRIORITY.SEVERE };
  if ((hp > 33 && hp <= 59) || (mp > 33 && mp <= 59)) return { key: "tired", priority: CONVERSATION_PRIORITY.NORMAL };
  return { key: "healthy", priority: CONVERSATION_PRIORITY.NORMAL };
}

function getCurrentSeason(village) {
  const traits = Array.isArray(village?.villageTraits) ? village.villageTraits : [];
  return SEASON_TRAITS.find(trait => traits.includes(trait)) || "";
}

function hasDifferentBodyOwner(character) {
  if (character?.id != null && character?.bodyOwnerId != null) {
    return character.bodyOwnerId !== character.id;
  }
  const name = String(character?.name || "").trim();
  const bodyOwner = String(character?.bodyOwner || "").trim();
  return name !== "" && bodyOwner !== "" && name !== bodyOwner;
}

function isHumanoidExchangeBody(character) {
  return !NON_HUMANOID_EXCHANGE_RACES.has(character?.race || "人間");
}

function getAbsoluteMonth(year, month) {
  const normalizedYear = Number(year);
  const normalizedMonth = Number(month);
  if (!Number.isFinite(normalizedYear) || !Number.isFinite(normalizedMonth)) return null;
  return normalizedYear * 12 + normalizedMonth - 1;
}

function hasRecentBodyExchange(character, village) {
  const currentMonth = getAbsoluteMonth(village?.year, village?.month);
  if (currentMonth === null || !Array.isArray(village?.historyEvents)) return false;
  return village.historyEvents.some(event => {
    if (event?.type !== "bodyExchange" || !Array.isArray(event.people)) return false;
    const matchesById = character?.id != null && Array.isArray(event.peopleIds) && event.peopleIds.includes(character.id);
    if (!matchesById && !event.people.includes(character?.name)) return false;
    const eventMonth = getAbsoluteMonth(event.year, event.month);
    if (eventMonth === null) return false;
    const elapsedMonths = currentMonth - eventMonth;
    return elapsedMonths >= 0 && elapsedMonths <= 6;
  });
}

function hasExchangeSituationLines(character, key) {
  const tone = resolveDialogueTone(character);
  return Array.isArray(EXCHANGE_SITUATION_LINES[key]?.[tone]) && EXCHANGE_SITUATION_LINES[key][tone].length > 0;
}

export function getExchangeSituationKey(character, village) {
  if (!hasDifferentBodyOwner(character)) return "";

  const tone = resolveDialogueTone(character);
  const bodyAge = Number(character?.bodyAge);
  const spiritAge = Number(character?.spiritAge);
  const isYoungAdultBody = bodyAge >= 16 && bodyAge <= 30;
  const isHumanoidBody = isHumanoidExchangeBody(character);

  if (
    character?.spiritSex === "男"
    && spiritAge >= 16
    && Number(character?.sexdr) >= 18
    && character?.bodySex === "女"
    && isYoungAdultBody
    && isHumanoidBody
    && hasExchangeSituationLines(character, "roleBenefit")
  ) return "roleBenefit";

  if (tone === "老人" && character?.bodySex === "女" && isYoungAdultBody && isHumanoidBody) return "rejuvenatedFemale";
  if (tone === "老人" && character?.bodySex === "男" && isYoungAdultBody && isHumanoidBody) return "rejuvenatedMale";
  if (bodyAge <= 9) return "youngChildBody";
  if (tone !== "狼" && character?.race === "狼") return "wolfBody";

  if (
    character?.spiritSex === "女"
    && spiritAge >= 16
    && character?.bodySex === "男"
    && Number(character?.str) >= 20
    && hasExchangeSituationLines(character, "strongMaleBody")
  ) return "strongMaleBody";

  return hasRecentBodyExchange(character, village) ? "discomfort" : "";
}

// 死者の書で転生した者が、生まれてから1年の間に話す会話の場面。前世と比べた今の身体の違いで分ける。
const REINCARNATION_TALK_MONTHS = 12;

export function getReincarnationTalkKey(character, village) {
  if (character?.reincarnatedFromId == null || character?.reincarnatedAt == null) return "";
  const currentMonth = getAbsoluteMonth(village?.year, village?.month);
  if (currentMonth === null) return "";
  const elapsedMonths = currentMonth - Number(character.reincarnatedAt);
  if (!(elapsedMonths >= 0 && elapsedMonths < REINCARNATION_TALK_MONTHS)) return "";
  const departed = Array.isArray(village?.departedVillagers) ? village.departedVillagers : [];
  const previous = departed.find(person => person?.id === character.reincarnatedFromId);
  const raceChanged = !!previous && (previous.race || "人間") !== (character.race || "人間");
  const sexChanged = (character.spiritSex || character.bodySex) !== character.bodySex;
  if (raceChanged && sexChanged) return "bothChanged";
  if (raceChanged) return "raceChanged";
  if (sexChanged) return "sexChanged";
  return "sameBody";
}

/** 同じ故人から転生した片割れ（死者の書を使った双子）が、村人か捕虜として村にいるか。 */
function hasReincarnatedTwinInVillage(character, village) {
  const departedId = character?.reincarnatedFromId;
  if (departedId == null) return false;
  const people = [
    ...(Array.isArray(village?.villagers) ? village.villagers : []),
    ...(Array.isArray(village?.captives) ? village.captives : [])
  ];
  return people.some(person => person !== character && person?.reincarnatedFromId === departedId);
}

// 元捕虜が加入してから3ヶ月以内かを、加入月の記録から判定する。
export function getFormerCaptiveKey(character, village) {
  const joinMonth = getAbsoluteMonth(character?.formerCaptiveJoinYear, character?.formerCaptiveJoinMonth);
  const currentMonth = getAbsoluteMonth(village?.year, village?.month);
  if (joinMonth === null || currentMonth === null) return "";
  const elapsedMonths = currentMonth - joinMonth;
  if (elapsedMonths < 0) return "";
  if (elapsedMonths === 0) return "arrival";
  return elapsedMonths <= FORMER_CAPTIVE_ADJUSTMENT_MONTHS - 1 ? "settling" : "";
}

function getVisitorType(visitor) {
  return getVisitorLineKey(visitor, VISITOR_LINES);
}

// 奴隷・解放奴隷と、奴隷を売り渡した後や別の体にいる奴隷商人は、
// 訪問者タイプの通常会話より先に専用の文を話す。
function getSlaveTradeVisitorLine(character, village, context) {
  if (character?.slaveType) {
    const scene = isEnslaved(character) ? "slave" : "freedSlave";
    return getDialogueLine({ character, scene, key: character.slaveType, context });
  }
  if (!character?.slaveTrade) return null;
  if (hasDifferentBodyOwner(character)) return pickDialogueLine(SLAVE_TRADER_EXCHANGED_LINES, context);
  const slave = findTradedSlave(village, character);
  if (!slave) return pickDialogueLine(SLAVE_TRADER_SOLD_LINES, context);
  // 連れている奴隷の種族に口上があれば、共通の文と半々で話す。
  const pitchLines = SLAVE_TRADER_PITCH_LINES[slave.slaveType];
  if (pitchLines && Math.random() < 0.5) return pickDialogueLine(pitchLines, context);
  return null;
}

function getRaidStatusKey(character) {
  const entry = RAID_STATUS_KEYS_BY_MIND_TRAIT.find(item => hasTrait(character, item.trait, "mindTraits"));
  return entry ? entry.key : "raid";
}

export function collectConversationCandidates({ character, village, context = {} }) {
  const candidates = [];
  const villageTraits = Array.isArray(village?.villageTraits) ? village.villageTraits : [];
  const sharedContext = {
    ...context,
    bodyTraits: Array.isArray(character?.bodyTraits) ? [...character.bodyTraits] : [],
    mindTraits: Array.isArray(character?.mindTraits) ? [...character.mindTraits] : [],
    villageTraits: [...villageTraits]
  };

  if (villageTraits.includes("襲撃中")) {
    addCandidate(candidates, character, {
      scene: "status",
      key: getRaidStatusKey(character),
      priority: CONVERSATION_PRIORITY.EMERGENCY
    }, sharedContext);
  }

  BODY_CONDITION_CANDIDATES.forEach(candidate => {
    if (hasTrait(character, candidate.trait, "bodyTraits")) {
      addCandidate(candidates, character, candidate, sharedContext);
    }
  });

  MIND_CONDITION_CANDIDATES.forEach(candidate => {
    if (hasTrait(character, candidate.trait, "mindTraits")) {
      addCandidate(candidates, character, candidate, sharedContext);
    }
  });

  const healthStatus = getHealthStatus(character);
  addCandidate(candidates, character, {
    scene: "status",
    key: healthStatus.key,
    priority: healthStatus.priority
  }, sharedContext);

  const formerCaptiveKey = getFormerCaptiveKey(character, village);
  if (formerCaptiveKey) {
    addCandidate(candidates, character, {
      scene: "formerCaptive",
      key: formerCaptiveKey,
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  }

  // 転生して1年の間は、新しい身体への戸惑いを他の雑談より優先して話す。
  const reincarnationTalkKey = getReincarnationTalkKey(character, village);
  if (reincarnationTalkKey) {
    addCandidate(candidates, character, {
      scene: "reincarnation",
      key: reincarnationTalkKey,
      priority: CONVERSATION_PRIORITY.SEVERE
    }, sharedContext);
    // 双子として転生し、片割れが村にいる間は、片割れの話も同じ重みで混ぜる。
    if (hasReincarnatedTwinInVillage(character, village)) {
      addCandidate(candidates, character, {
        scene: "reincarnation",
        key: "twinSibling",
        priority: CONVERSATION_PRIORITY.SEVERE
      }, sharedContext);
    }
  }

  const exchangeSituationKey = getExchangeSituationKey(character, village);
  if (exchangeSituationKey) {
    addCandidate(candidates, character, {
      scene: "exchangeSituation",
      key: exchangeSituationKey,
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  }

  if (hasTrait(character, "臨月", "bodyTraits")) {
    addCandidate(candidates, character, {
      scene: "reproduction",
      key: "fullTermConversation",
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  } else if (hasTrait(character, "妊娠", "bodyTraits")) {
    addCandidate(candidates, character, {
      scene: "reproduction",
      key: "pregnantConversation",
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  }

  // 低勤勉の会話は、行動への抵抗感として成立する精神年齢からだけ候補にする。
  // 子供系口調が混入した場合は LAZY_LINES 側の通常fallbackで受ける。
  if (Number(character?.ind) <= 10 && Number(character?.spiritAge) >= 10) {
    addCandidate(candidates, character, {
      scene: "lazy",
      key: "lowDiligence",
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  }

  const jobKey = String(character?.preferredAction || character?.job || "").trim();
  if (JOB_LINES[jobKey]) {
    addCandidate(candidates, character, {
      scene: "job",
      key: jobKey,
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  }

  const season = getCurrentSeason(village);
  // 同じ話題の通常・季節・黙示録を重ねず、一つだけ候補にする。
  // 黙示録中は季節の楽しげな差分を使わない。
  const apocalypseActive = isApocalypseActive(village);
  PERSONALITY_TOPICS.forEach(topic => {
    const values = Array.isArray(topic.value) ? topic.value : [topic.value];
    const matches = topic.field === "hobby"
      ? values.includes(character?.hobby)
      : values.some(value => hasTrait(character, value, topic.field));
    if (!matches) return;
    if (topic.adultOnly && !(character?.spiritAge >= 18 && character?.bodyAge >= 18)) return;
    // この2趣味は男性精神の成人のみ。狼は非性的な休息・衣服の感覚差だけを扱う。
    let bodyVariantKey = null;
    if (topic.maleMindBodyVariants) {
      if (character?.spiritSex !== "男" || !(character?.spiritAge >= 18)) return;
      if (character.race === "狼") {
        if (!(character.bodyAge >= 1)) return;
        bodyVariantKey = topic.maleMindBodyVariants.wolf;
      } else {
        if (NON_HUMANOID_EXCHANGE_RACES.has(character.race) || !(character.bodyAge >= 18)) return;
        const bodyKind = character.bodySex === "男" ? "male" : character.bodySex === "女" ? "female" : null;
        bodyVariantKey = topic.maleMindBodyVariants[bodyKind];
      }
      if (!bodyVariantKey) return;
    }
    const seasonalKey = topic.seasons?.[season];
    const tone = resolveDialogueTone(character);
    const key = bodyVariantKey || (apocalypseActive
      ? (topic.apocalypse || topic.key)
      : (PERSONALITY_LINES[seasonalKey]?.[tone] ? seasonalKey : topic.key));
    addCandidate(candidates, character, {
      scene: "personality", key, priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  });
  if (season) {
    addCandidate(candidates, character, {
      scene: "season",
      key: season,
      priority: CONVERSATION_PRIORITY.NORMAL
    }, sharedContext);
  }

  return candidates;
}

export function selectConversationCandidate(candidates) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const maxPriority = Math.max(...candidates.map(candidate => candidate.priority));
  const topCandidates = candidates.filter(candidate => candidate.priority === maxPriority);
  return topCandidates[Math.floor(Math.random() * topCandidates.length)] || null;
}

export function getConversationLine({ character, village, context = {} }) {
  if (hasTrait(character, "訪問者", "mindTraits")) {
    // ラケシスの運命帳から来た村人は、村の様子より前の村から糸に導かれた話をする。
    if (character?.lachesisId) {
      const lachesisLine = getDialogueLine({ character, scene: "lachesis", key: "visitor", context });
      if (lachesisLine) return lachesisLine;
    }
    // 平時は村の肉体構成への反応を優先。黙示録中は従来の専用会話を維持。
    if (!isApocalypseActive(village) && isYoungFemaleMajorityVillage(village)) {
      const villageLine = pickDialogueLine(getYoungFemaleVillageVisitorLines(character), context);
      if (villageLine) return villageLine;
    }
    const slaveTradeLine = getSlaveTradeVisitorLine(character, village, context);
    if (slaveTradeLine) return slaveTradeLine;
    const visitorContext = { ...context, apocalypseActive: isApocalypseActive(village) };
    // 村人の半数以上がゴブリンなら、黙示録の最中でない限り村への反応を話す。
    if (!visitorContext.apocalypseActive && isGoblinMajorityVillage(village)) {
      const goblinVillageLine = getGoblinVillageVisitorLine(character);
      if (goblinVillageLine) return goblinVillageLine;
    }
    return getDialogueLine({
      character,
      scene: "visitor",
      key: getVisitorType(character),
      context: visitorContext
    }) || "...";
  }

  if (hasTrait(character, "襲撃者", "mindTraits") && Array.isArray(character?.raiderDialogues) && character.raiderDialogues.length > 0) {
    return pickDialogueLine(character.raiderDialogues, context) || "...";
  }

  const candidates = collectConversationCandidates({ character, village, context });
  const selected = selectConversationCandidate(candidates);
  if (!selected) return "...";
  return getDialogueLine({ character, scene: selected.scene, key: selected.key, context }) || "...";
}
