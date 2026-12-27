import crypto from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Language } from '@/types';
import {
  MAP_CITIES_DATA,
  MAP_CONTINENTS,
  MAP_REGION_SETS,
  calculateDistanceKm,
  type MapQuestionType,
  type MapQuizMode,
  type MultilingualText,
} from '@/data/map_quiz_data';
import {
  getMapQuizText,
  getTranslatedCountryName,
  getTranslatedRegionName,
} from '@/data/map_translations';

const CHALLENGE_TTL_MS = 30 * 60 * 1000;
const KEY = crypto
  .createHash('sha256')
  .update(process.env.AUTH_SECRET || 'atw-fallback-secret-change-me')
  .digest();

const ALLOWED_MODES: readonly MapQuizMode[] = ['countries', 'regions', 'cities'];
const ALLOWED_TASK_TYPES: readonly MapQuestionType[] = [
  'find_on_map',
  'spotlight',
  'satellite_detective',
];

const ALLOWED_GEOJSON_FILES = new Set<string>([
  ...MAP_CONTINENTS.map((c) => c.geojsonFile),
  ...MAP_REGION_SETS.map((r) => r.geojsonFile),
]);

interface CachedFeature {
  id: string;
  rawName: string;
  isoA2: string;
  center?: [number, number];
}

interface RawGeoJson {
  features?: {
    id?: string | number;
    properties?: {
      id?: string | number;
      name?: string;
      NAME?: string;
      iso_a2?: string;
      center?: [number, number];
    };
  }[];
}

interface ChallengePayload {
  mode: MapQuizMode;
  area: string;
  questionType: MapQuestionType;
  targetId: string;
  targetCoordinates: [number, number] | null;
  correctIndex: number | null;
  optionIds: string[] | null;
  nonce: string;
  exp: number;
}

export interface MapQuizFacets {
  modes: { key: MapQuizMode; label: string }[];
  continents: { key: string; label: string }[];
  regionSets: { key: string; label: string }[];
  questionTypes: { key: MapQuestionType; label: string; maxStars: number; variableStars: boolean }[];
}

export interface ClientMapChallenge {
  id: string;
  mode: MapQuizMode;
  area: string;
  questionType: MapQuestionType;
  maxStars: number;
  variableStars: boolean;
  geojsonFile: string | null;
  center: [number, number];
  zoom: number;
  spotlightMode: boolean;
  promptName: string;
  secondaryInfo: string | null;
  hint: string;
  targetFeatureId: string | null;
  targetCoordinates: [number, number] | null;
  options: string[] | null;
}

export interface PickedMapChallenge {
  facets: MapQuizFacets;
  challenge: ClientMapChallenge;
  token: string;
  totalMatching: number;
  poolReset: boolean;
}

export interface MapAnswerVerificationResult {
  id: string;
  correct: boolean;
  earnedStars: number;
  targetId: string;
  targetName: string;
  targetCoordinates: [number, number] | null;
  correctIndex: number | null;
  answeredFeatureId: string | null;
  answeredName: string | null;
  distanceKm: number | null;
  ratingText: string | null;
}

const geojsonCache = new Map<string, CachedFeature[]>();
const usedNonces = new Map<string, number>();

function pruneExpiredNonces(now: number) {
  if (usedNonces.size < 200) return;
  for (const [nonce, exp] of usedNonces.entries()) {
    if (now > exp) usedNonces.delete(nonce);
  }
}

function encryptChallenge(payload: ChallengePayload): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf-8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${encrypted.toString('base64url')}.${tag.toString('base64url')}`;
}

function decryptChallenge(token: string): ChallengePayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], 'base64url');
    const encrypted = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf-8');
    const parsed = JSON.parse(decrypted) as Partial<ChallengePayload>;
    if (
      !ALLOWED_MODES.includes(parsed.mode as MapQuizMode) ||
      typeof parsed.area !== 'string' ||
      !ALLOWED_TASK_TYPES.includes(parsed.questionType as MapQuestionType) ||
      typeof parsed.targetId !== 'string' ||
      typeof parsed.nonce !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    return parsed as ChallengePayload;
  } catch {
    return null;
  }
}

async function loadGeoJsonFeatures(geojsonFile: string): Promise<CachedFeature[]> {
  if (!ALLOWED_GEOJSON_FILES.has(geojsonFile)) {
    throw new Error('Disallowed GeoJSON file');
  }
  const cached = geojsonCache.get(geojsonFile);
  if (cached) return cached;

  const fullPath = path.join(process.cwd(), 'public', geojsonFile);
  const raw = JSON.parse(await readFile(fullPath, 'utf-8')) as RawGeoJson;
  const features: CachedFeature[] = (raw.features ?? [])
    .map((f) => {
      const id = String(f.id ?? f.properties?.id ?? '').trim();
      const rawName = String(f.properties?.name ?? f.properties?.NAME ?? id);
      const isoA2 = String(f.properties?.iso_a2 ?? id).toLowerCase();
      const center =
        Array.isArray(f.properties?.center) && f.properties.center.length === 2
          ? ([Number(f.properties.center[0]), Number(f.properties.center[1])] as [number, number])
          : undefined;
      return { id, rawName, isoA2, center };
    })
    .filter((f) => f.id.length > 0);

  geojsonCache.set(geojsonFile, features);
  return features;
}

function shuffleWithCrypto<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function normalizeMode(value?: string): MapQuizMode {
  return ALLOWED_MODES.includes(value as MapQuizMode) ? (value as MapQuizMode) : 'countries';
}

function normalizeTaskType(value?: string): MapQuestionType {
  return ALLOWED_TASK_TYPES.includes(value as MapQuestionType)
    ? (value as MapQuestionType)
    : 'find_on_map';
}

function getRewardMeta(mode: MapQuizMode, questionType: MapQuestionType): { maxStars: number; variableStars: boolean } {
  if (questionType === 'spotlight') return { maxStars: 1, variableStars: false };
  if (questionType === 'satellite_detective') return { maxStars: 2, variableStars: false };
  if (mode === 'cities') return { maxStars: 2, variableStars: true };
  return { maxStars: 2, variableStars: false };
}

export function getMapQuizFacets(language: Language, mode: MapQuizMode): MapQuizFacets {
  return {
    modes: [
      { key: 'countries', label: getMapQuizText('filterCountries', language) },
      { key: 'regions', label: getMapQuizText('filterRegions', language) },
      { key: 'cities', label: getMapQuizText('filterCities', language) },
    ],
    continents: MAP_CONTINENTS.map((c) => ({
      key: c.id,
      label: c.name[language] || c.name.de,
    })),
    regionSets: MAP_REGION_SETS.map((r) => ({
      key: r.id,
      label: `${r.name[language] || r.name.de} (${r.subdivisionType[language] || r.subdivisionType.de})`,
    })),
    questionTypes: [
      {
        key: 'find_on_map',
        label: getMapQuizText('typeFindOnMap', language),
        maxStars: 2,
        variableStars: mode === 'cities',
      },
      {
        key: 'spotlight',
        label: getMapQuizText('typeSpotlight', language),
        maxStars: 1,
        variableStars: false,
      },
      {
        key: 'satellite_detective',
        label: getMapQuizText('typeDetective', language),
        maxStars: 2,
        variableStars: false,
      },
    ],
  };
}

function getLocalizedCityRating(distKm: number, language: Language): string {
  const labels: Record<string, MultilingualText> = {
    bullseye: { de: 'Volltreffer!', en: 'Bullseye!', fr: 'Dans le mille !', es: '¡Diana!', it: 'Centro perfetto!' },
    close: { de: 'Sehr nah!', en: 'Very close!', fr: 'Très proche !', es: '¡Muy cerca!', it: 'Molto vicino!' },
    good: { de: 'Gute Treffgenauigkeit', en: 'Good accuracy', fr: 'Bonne précision', es: 'Buena precisión', it: 'Buona precisione' },
    fair: { de: 'Recht nah dran', en: 'Fairly close', fr: 'Assez proche', es: 'Bastante cerca', it: 'Abbastanza vicino' },
    far: { de: 'Zu weit entfernt', en: 'Too far away', fr: 'Trop éloigné', es: 'Demasiado lejos', it: 'Troppo lontano' },
  };
  if (distKm <= 20) return labels.bullseye[language] || labels.bullseye.de;
  if (distKm <= 100) return labels.close[language] || labels.close.de;
  if (distKm <= 250) return labels.good[language] || labels.good.de;
  if (distKm <= 750) return labels.fair[language] || labels.fair.de;
  return labels.far[language] || labels.far.de;
}

function resolveFeatureName(
  mode: MapQuizMode,
  area: string,
  featureId: string,
  rawName: string,
  isoA2: string,
  language: Language,
): string {
  if (mode === 'countries') {
    return getTranslatedCountryName(isoA2 || featureId, rawName)[language] || rawName;
  }
  if (mode === 'regions') {
    const regSet = MAP_REGION_SETS.find((r) => r.id === area) ?? MAP_REGION_SETS[0];
    return getTranslatedRegionName(regSet.countryCode, featureId, rawName)[language] || rawName;
  }
  const city = MAP_CITIES_DATA.find((c) => c.id === featureId);
  return city ? city.name[language] || city.name.de : rawName;
}

export async function pickMapQuizChallenge(params: {
  language: Language;
  mode?: string;
  area?: string;
  questionType?: string;
  excludeIds?: string[];
}): Promise<PickedMapChallenge> {
  const { language, excludeIds = [] } = params;
  const mode = normalizeMode(params.mode);
  const questionType = normalizeTaskType(params.questionType);
  const excluded = new Set(excludeIds);
  const spotlightMode = questionType === 'spotlight' || questionType === 'satellite_detective';
  const rewardMeta = getRewardMeta(mode, questionType);
  const facets = getMapQuizFacets(language, mode);

  let area: string;
  let geojsonFile: string | null = null;
  let center: [number, number] = [20, 0];
  let zoom = 2;
  let targetId = '';
  let targetName = '';
  let secondaryInfo: string | null = null;
  let hint = '';
  let targetCoordinates: [number, number] | null = null;
  let options: string[] | null = null;
  let optionIds: string[] | null = null;
  let correctIndex: number | null = null;
  let totalMatching = 0;
  let poolReset = false;

  if (mode === 'countries') {
    const contConfig = MAP_CONTINENTS.find((c) => c.id === params.area) ?? MAP_CONTINENTS[1];
    area = contConfig.id;
    geojsonFile = contConfig.geojsonFile;
    const features = await loadGeoJsonFeatures(contConfig.geojsonFile);
    totalMatching = features.length;
    const available = features.filter((f) => !excluded.has(`${mode}:${area}:${f.id}`));
    const pool = available.length > 0 ? available : features;
    poolReset = available.length === 0;
    const target = pool[crypto.randomInt(pool.length)];

    targetId = target.id;
    targetName = resolveFeatureName(mode, area, target.id, target.rawName, target.isoA2, language);
    const refCenter = target.center ?? contConfig.center;
    center =
      questionType === 'satellite_detective' && target.center ? target.center : contConfig.center;
    zoom =
      questionType === 'satellite_detective' ? Math.min(7, contConfig.zoom + 2) : contConfig.zoom;
    hint = `${getMapQuizText('centerCoords', language)} ${refCenter[0].toFixed(1)}° N, ${refCenter[1].toFixed(1)}° E`;

    if (spotlightMode) {
      const distractors = shuffleWithCrypto(features.filter((f) => f.id !== target.id)).slice(0, 3);
      const mixed = shuffleWithCrypto([target, ...distractors]);
      optionIds = mixed.map((item) => item.id);
      options = mixed.map((item) =>
        resolveFeatureName(mode, area, item.id, item.rawName, item.isoA2, language),
      );
      correctIndex = mixed.findIndex((item) => item.id === target.id);
    }
  } else if (mode === 'regions') {
    const regSet = MAP_REGION_SETS.find((r) => r.id === params.area) ?? MAP_REGION_SETS[0];
    area = regSet.id;
    geojsonFile = regSet.geojsonFile;
    const features = await loadGeoJsonFeatures(regSet.geojsonFile);
    totalMatching = features.length;
    const available = features.filter((f) => !excluded.has(`${mode}:${area}:${f.id}`));
    const pool = available.length > 0 ? available : features;
    poolReset = available.length === 0;
    const target = pool[crypto.randomInt(pool.length)];

    targetId = target.id;
    targetName = resolveFeatureName(mode, area, target.id, target.rawName, target.isoA2, language);
    secondaryInfo = `${regSet.name[language] || regSet.name.de} (${regSet.subdivisionType[language] || regSet.subdivisionType.de})`;
    const refCenter = target.center ?? regSet.defaultCenter;
    center =
      questionType === 'satellite_detective' && target.center ? target.center : regSet.defaultCenter;
    zoom =
      questionType === 'satellite_detective' ? Math.min(8, regSet.defaultZoom + 1) : regSet.defaultZoom;
    hint = `${getMapQuizText('centerCoords', language)} ${refCenter[0].toFixed(1)}° N, ${refCenter[1].toFixed(1)}° E`;

    if (spotlightMode) {
      const distractors = shuffleWithCrypto(features.filter((f) => f.id !== target.id)).slice(0, 3);
      const mixed = shuffleWithCrypto([target, ...distractors]);
      optionIds = mixed.map((item) => item.id);
      options = mixed.map((item) =>
        resolveFeatureName(mode, area, item.id, item.rawName, item.isoA2, language),
      );
      correctIndex = mixed.findIndex((item) => item.id === target.id);
    }
  } else {
    const contConfig = MAP_CONTINENTS.find((c) => c.id === params.area) ?? MAP_CONTINENTS[1];
    area = contConfig.id;
    const filtered =
      area === 'alle' ? MAP_CITIES_DATA : MAP_CITIES_DATA.filter((c) => c.continent === area);
    const activeCities = filtered.length >= 4 ? filtered : MAP_CITIES_DATA;
    if (filtered.length < 4) area = 'alle';

    totalMatching = activeCities.length;
    const available = activeCities.filter((c) => !excluded.has(`${mode}:${area}:${c.id}`));
    const pool = available.length > 0 ? available : activeCities;
    poolReset = available.length === 0;
    const target = pool[crypto.randomInt(pool.length)];

    targetId = target.id;
    targetName = target.name[language] || target.name.de;
    targetCoordinates = target.coordinates;

    const overviewCenter: [number, number] = area === 'alle' ? [25, 10] : contConfig.center;
    const overviewZoom = area === 'alle' ? 2 : contConfig.zoom;
    center = questionType === 'satellite_detective' ? target.coordinates : overviewCenter;
    zoom = questionType === 'satellite_detective' ? 12 : overviewZoom;

    if (questionType === 'find_on_map') {
      const countryLabel = target.country[language] || target.country.de;
      const infoPrefix: MultilingualText = {
        de: 'Land',
        en: 'Country',
        fr: 'Pays',
        es: 'País',
        it: 'Paese',
      };
      const popPrefix: MultilingualText = {
        de: 'Einwohner',
        en: 'Population',
        fr: 'Population',
        es: 'Población',
        it: 'Popolazione',
      };
      secondaryInfo = `${infoPrefix[language]}: ${countryLabel}${target.population ? ` • ${popPrefix[language]}: ${target.population}` : ''}`;
      hint =
        target.landmarkHint?.[language] ||
        target.landmarkHint?.de ||
        `${getMapQuizText('centerCoords', language)} ${target.coordinates[0].toFixed(1)}° N, ${target.coordinates[1].toFixed(1)}° E`;
    } else {
      const continentCfg = MAP_CONTINENTS.find((c) => c.id === target.continent);
      secondaryInfo = continentCfg ? continentCfg.name[language] || continentCfg.name.de : null;
      hint =
        target.landmarkHint?.[language] ||
        target.landmarkHint?.de ||
        `${getMapQuizText('centerCoords', language)} ${target.coordinates[0].toFixed(1)}° N, ${target.coordinates[1].toFixed(1)}° E`;
    }

    if (spotlightMode) {
      const distractors = shuffleWithCrypto(activeCities.filter((c) => c.id !== target.id)).slice(0, 3);
      const mixed = shuffleWithCrypto([target, ...distractors]);
      optionIds = mixed.map((item) => item.id);
      options = mixed.map((item) => item.name[language] || item.name.de);
      correctIndex = mixed.findIndex((item) => item.id === target.id);
    }
  }

  const nonce = crypto.randomBytes(12).toString('hex');
  const token = encryptChallenge({
    mode,
    area,
    questionType,
    targetId,
    targetCoordinates,
    correctIndex,
    optionIds,
    nonce,
    exp: Date.now() + CHALLENGE_TTL_MS,
  });

  return {
    facets,
    challenge: {
      id: `${mode}:${area}:${targetId}`,
      mode,
      area,
      questionType,
      maxStars: rewardMeta.maxStars,
      variableStars: rewardMeta.variableStars,
      geojsonFile,
      center,
      zoom,
      spotlightMode,
      promptName: spotlightMode ? '???' : targetName,
      secondaryInfo,
      hint,
      // Never leak targetFeatureId or targetCoordinates in find_on_map mode
      targetFeatureId: spotlightMode && mode !== 'cities' ? targetId : null,
      targetCoordinates: spotlightMode && mode === 'cities' ? targetCoordinates : null,
      options,
    },
    token,
    totalMatching,
    poolReset,
  };
}

export async function verifyMapQuizAnswer(params: {
  token: string;
  language: Language;
  answerIndex?: number;
  featureId?: string;
  coordinates?: [number, number];
}): Promise<MapAnswerVerificationResult | null> {
  const now = Date.now();
  pruneExpiredNonces(now);

  const payload = decryptChallenge(params.token);
  if (!payload || now > payload.exp) return null;
  if (usedNonces.has(payload.nonce)) return null;

  const { mode, area, questionType, targetId, targetCoordinates, correctIndex, optionIds } = payload;
  const isMultipleChoice = questionType === 'spotlight' || questionType === 'satellite_detective';

  if (isMultipleChoice) {
    if (
      !Number.isInteger(params.answerIndex) ||
      (params.answerIndex as number) < 0 ||
      (params.answerIndex as number) > 3 ||
      correctIndex === null ||
      !optionIds
    ) {
      return null;
    }
  } else if (mode === 'cities') {
    if (
      !Array.isArray(params.coordinates) ||
      params.coordinates.length !== 2 ||
      !Number.isFinite(params.coordinates[0]) ||
      !Number.isFinite(params.coordinates[1]) ||
      !targetCoordinates
    ) {
      return null;
    }
  } else {
    if (typeof params.featureId !== 'string' || !params.featureId.trim()) {
      return null;
    }
  }

  let features: CachedFeature[] = [];
  if (mode === 'countries') {
    const contConfig = MAP_CONTINENTS.find((c) => c.id === area) ?? MAP_CONTINENTS[1];
    features = await loadGeoJsonFeatures(contConfig.geojsonFile);
  } else if (mode === 'regions') {
    const regSet = MAP_REGION_SETS.find((r) => r.id === area) ?? MAP_REGION_SETS[0];
    features = await loadGeoJsonFeatures(regSet.geojsonFile);
  }

  const resolveById = (id: string) => {
    if (mode === 'cities') {
      const city = MAP_CITIES_DATA.find((c) => c.id === id);
      return city ? city.name[params.language] || city.name.de : id;
    }
    const feat = features.find((f) => f.id.toLowerCase() === id.toLowerCase());
    if (!feat) return id;
    return resolveFeatureName(mode, area, feat.id, feat.rawName, feat.isoA2, params.language);
  };

  usedNonces.set(payload.nonce, payload.exp);

  const targetName = resolveById(targetId);

  if (isMultipleChoice) {
    const idx = params.answerIndex as number;
    const correct = idx === correctIndex;
    const reward = questionType === 'satellite_detective' ? 2 : 1;
    const answeredFeatureId = optionIds?.[idx] ?? null;
    const answeredName = answeredFeatureId ? resolveById(answeredFeatureId) : null;
    return {
      id: `${mode}:${area}:${targetId}`,
      correct,
      earnedStars: correct ? reward : 0,
      targetId,
      targetName,
      targetCoordinates,
      correctIndex,
      answeredFeatureId,
      answeredName,
      distanceKm: null,
      ratingText: null,
    };
  }

  if (mode === 'cities' && targetCoordinates) {
    const lat = Math.max(-90, Math.min(90, params.coordinates![0]));
    const rawLng = params.coordinates![1];
    const lng = ((((rawLng + 180) % 360) + 360) % 360) - 180;
    const distanceKm = calculateDistanceKm(lat, lng, targetCoordinates[0], targetCoordinates[1]);
    const earnedStars = distanceKm <= 100 ? 2 : distanceKm <= 250 ? 1 : 0;
    return {
      id: `${mode}:${area}:${targetId}`,
      correct: earnedStars > 0,
      earnedStars,
      targetId,
      targetName,
      targetCoordinates,
      correctIndex: null,
      answeredFeatureId: null,
      answeredName: null,
      distanceKm,
      ratingText: getLocalizedCityRating(distanceKm, params.language),
    };
  }

  const clickedId = params.featureId!.trim();
  const correct = clickedId.toLowerCase() === targetId.toLowerCase();
  return {
    id: `${mode}:${area}:${targetId}`,
    correct,
    earnedStars: correct ? 2 : 0,
    targetId,
    targetName,
    targetCoordinates: null,
    correctIndex: null,
    answeredFeatureId: clickedId,
    answeredName: resolveById(clickedId),
    distanceKm: null,
    ratingText: null,
  };
}
