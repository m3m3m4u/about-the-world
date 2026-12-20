'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, Coins, RotateCw, X, ChevronRight } from 'lucide-react';
import type { OrbitControls } from 'three-stdlib';
import type { Language } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { buildingData } from '../arena/digitalarena/buildingData';
import type { BuildingType } from '../arena/digitalarena/types';
import { FARM_CATALOG } from '../farmarena/core/farmCatalog';
import { getFieldBuyCost, getPurchasedFieldCount } from '../farmarena/core/farmTerritory';
import type { FarmItemType } from '../farmarena/core/types';
import { FARM_LANDSCAPE_THEME } from '../farmarena/core/farmThemes';
import { label, type Label } from './labels';
import { cityNames, farmNames, itemIndex } from './items';
import { play, prices, stats, start, type Game, type World } from './engine';
import styles from './game.module.css';

const CityScene = dynamic(() => import('./CityScene'), { ssr: false });
const FarmScene = dynamic(() => import('../farmarena/FarmCanvasScene'), { ssr: false });
const noop = () => {};

const preview: Record<string, string> = {
  'type-a': 'red-house',
  'city-library': 'library',
  'city-market': 'market',
  'industry-solar-workshop': 'solar-workshop',
  'road-slant': 'road-slant-high',
  'road-slant-down': 'road-slant-high',
  'park-fountain': 'fountain-garden',
  'park-playground': 'playground',
};
const cityTabs: Label[] = ['homes', 'roads', 'town', 'industry', 'power', 'rail', 'deco'];
const farmTabs: Label[] = ['crops', 'animals', 'buildings', 'paths', 'deco'];
function category(key: string, game: Game): Label {
  if (game === 'farm')
    return (
      { crop: 'crops', animal: 'animals', building: 'buildings', road: 'paths', decoration: 'deco' } as const
    )[FARM_CATALOG[key as FarmItemType].category];
  const item = buildingData[key as BuildingType];
  if (key.startsWith('power-')) return 'power';
  if (item.category === 'road') return 'roads';
  if (item.category === 'rail' || item.category === 'port') return 'rail';
  if (item.category !== 'building') return 'deco';
  return item.subcategory === 'residential'
    ? 'homes'
    : item.subcategory === 'industrial'
      ? 'industry'
      : 'town';
}
function name(key: string, game: Game, language: Language) {
  if (game === 'city') {
    const type = key as BuildingType;
    return language === 'de' ? buildingData[type].name : cityNames[type][itemIndex[language]];
  }
  const type = key as FarmItemType;
  return language === 'de' ? FARM_CATALOG[type].name : farmNames[type][itemIndex[language]];
}

export default function GameView({ game }: { game: Game }) {
  const { language, setLanguage } = useLanguage();
  const t = (key: Label) => label(language, key);
  const city = game === 'city';
  const tabs = city ? cityTabs : farmTabs;
  const [tab, setTab] = useState<Label>(tabs[0]);
  const [tool, setTool] = useState('');
  const [rotation, setRotation] = useState(0);
  const [world, setWorld] = useState<World>();
  const [owner, setOwner] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Label>();
  const [message, setMessage] = useState<Label>();
  const [bursts, setBursts] = useState<import('../farmarena/FarmCanvasScene').ActiveHarvestEffect[]>([]);
  const controls = useRef<OrbitControls | null>(null);
  const endpoint = '/api/aufbauspiele?game=' + game;
  const localKey = 'atw:building:v1:' + game;
  const costs = useMemo(() => (world ? prices(world) : {}), [world]);
  const summary = useMemo(() => (world ? stats(world) : null), [world]);
  const building = Object.hasOwn(costs, tool);
  const choose = (key: string) => {
    setTool(key);
    setRotation(0);
    setMessage(undefined);
  };

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const res = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' });
      if (res.status === 401) {
        const local = localStorage.getItem(localKey);
        setWorld(local ? JSON.parse(local) : start(game));
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      setOwner(data.owner);
      setWorld(data.world);
    }
    load().catch(() => {
      if (!controller.signal.aborted) setError('error');
    });
    return () => controller.abort();
  }, [endpoint, game, localKey]);

  async function act(key: string, x = 0, z = 0) {
    if (!world || busy || error || !key) return;
    const action = { tool: key, x, z, rotation };
    const next = play(world, action);
    if (typeof next === 'string') {
      setMessage(next);
      return;
    }
    setMessage(undefined);
    setBusy(true);
    try {
      if (owner) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ owner, version: world.version, action }),
        });
        if (res.status === 409) {
          setError('conflict');
          return;
        }
        if (!res.ok || (await res.json()).version !== next.version) throw Error();
      } else localStorage.setItem(localKey, JSON.stringify(next));
      if (key === 'harvest') {
        const offset = (world.grid.length - 1) / 2;
        setBursts((previous) => [
          ...previous,
          { id: String(next.version), posX: x - offset, posZ: z - offset, reward: next.coins - world.coins },
        ]);
      }
      setWorld(next);
    } catch {
      setError('error');
    } finally {
      setBusy(false);
    }
  }
  const click = (x: number, z: number) => act(tool, x, z);
  const cancel = () => choose('');
  const tip = message
    ? t(message)
    : building
      ? name(tool, game, language)
      : tool
        ? t(tool as Label)
        : t('hint');
  return (
    <main className={styles.game}>
      <header>
        <Link href="/" aria-label={t('home')}>
          <ArrowLeft size={20} />
        </Link>
        <strong>{t(game)}</strong>
        <select
          aria-label={language}
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
        >
          {['de', 'en', 'fr', 'es', 'it'].map((lang) => (
            <option key={lang} value={lang}>
              {lang.toUpperCase()}
            </option>
          ))}
        </select>
        <small role="status">
          {world ? (busy ? t('saving') : owner ? t('saved') : t('guest')) : t('loading')}
        </small>
        {world && summary && (
          <>
            <b>
              <Coins size={18} />
              {world.coins.toLocaleString(language)}
            </b>
            <button disabled={busy} onClick={() => act('next')}>
              {t(city ? 'year' : 'week')} {world.turn} · {t('next')} +{summary.income}
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </header>
      {error ? (
        <button onClick={() => location.reload()}>{t(error)}</button>
      ) : (
        world &&
        summary && (
          <>
            <section onContextMenu={(e) => e.preventDefault()}>
              {world.game === 'city' ? (
                <CityScene
                  grid={world.grid}
                  selected={building ? (tool as BuildingType) : null}
                  rotate={rotation}
                  onCell={click}
                  remove={tool === 'remove'}
                />
              ) : (
                <FarmScene
                  graphicsLevel="balanced"
                  onPerformance={noop}
                  gridSize={world.grid.length}
                  gridData={world.grid}
                  week={world.turn}
                  seasonTheme={FARM_LANDSCAPE_THEME}
                  selectedItem={building ? (tool as FarmItemType) : null}
                  previewRotation={rotation}
                  isDemolishMode={tool === 'remove'}
                  showGrid={tool === 'buy'}
                  checkItemAffordability={(type) => ({
                    canAfford: costs[type] <= world.coins,
                    price: costs[type],
                  })}
                  controlsRef={controls}
                  harvestEffects={bursts}
                  onEffectComplete={(id) => setBursts((previous) => previous.filter((e) => e.id !== id))}
                  onCameraReady={noop}
                  onCellClick={click}
                  onCancelMode={cancel}
                  landLabel={t('buy')}
                />
              )}
              <div className={styles.info}>
                {summary.power ? (
                  <>
                    {t('people')}: {summary.population} · {t('power')}: {summary.power.production}/
                    {summary.power.demand}
                  </>
                ) : (
                  world.game === 'farm' && (
                    <>
                      {t('ripe')}: {summary.ripe} · {t('feed')}: {world.feed.grain}/{world.feed.hay}/
                      {world.feed.silage}
                    </>
                  )
                )}
              </div>
              <div role="status" className={styles.hint} data-warning={!!message}>
                {tip}
              </div>
            </section>
            <footer>
              <div className={styles.tools}>
                {world.game === 'farm' && (
                  <>
                    <button aria-pressed={tool === 'harvest'} onClick={() => choose('harvest')}>
                      {t('harvest')}
                    </button>
                    <button aria-pressed={tool === 'buy'} onClick={() => choose('buy')}>
                      {t('buy')} · {getFieldBuyCost(getPurchasedFieldCount(world.grid))}
                    </button>
                  </>
                )}
                <button aria-pressed={tool === 'remove'} onClick={() => choose('remove')}>
                  {t('remove')}
                </button>
                {building && (
                  <button onClick={() => setRotation((rotation + 90) % 360)}>
                    <RotateCw size={15} />
                    {t('rotate')} {rotation}°
                  </button>
                )}
                {tool && (
                  <button onClick={cancel} aria-label={t('cancel')}>
                    <X size={17} />
                  </button>
                )}
              </div>
              <nav>
                {tabs.map((k) => (
                  <button
                    key={k}
                    aria-pressed={tab === k}
                    onClick={() => {
                      setTab(k);
                      cancel();
                    }}
                  >
                    {t(k)}
                  </button>
                ))}
              </nav>
              <div key={tab} className={styles.shop}>
                {Object.keys(costs)
                  .filter((k) => category(k, game) === tab)
                  .sort((a, b) => costs[a] - costs[b])
                  .map((k) => {
                    const image = city
                      ? '/citybuilder/previews/' + (preview[k] ?? k) + '.png'
                      : '/farm-thumbnails/' + k + '.webp';
                    const item = city ? buildingData[k as BuildingType] : FARM_CATALOG[k as FarmItemType];
                    return (
                      <button
                        key={k}
                        aria-pressed={tool === k}
                        disabled={costs[k] > world.coins}
                        onClick={() => choose(k)}
                      >
                        <span
                          style={{
                            backgroundImage:
                              k === 'water' ? 'linear-gradient(#84cfe9,#4391c4)' : 'url(' + image + ')',
                          }}
                        />
                        {name(k, game, language)}
                        <small>
                          {item.size.width}×{item.size.depth} · <Coins size={13} />
                          {costs[k].toLocaleString(language)}
                        </small>
                      </button>
                    );
                  })}
              </div>
            </footer>
          </>
        )
      )}
    </main>
  );
}
