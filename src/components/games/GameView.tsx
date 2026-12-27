'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  Coins,
  RotateCw,
  X,
  Hammer,
  Trash2,
  Grid2X2,
  BarChart3,
  Camera,
  Wheat,
  LandPlot,
  RotateCcw,
  Star,
  Globe,
} from 'lucide-react';
import type { OrbitControls } from 'three-stdlib';
import type { Language } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import type { BuildingType } from '../arena/digitalarena/types';
import { getFieldBuyCost, getPurchasedFieldCount } from '../farmarena/core/farmTerritory';
import type { FarmItemType } from '../farmarena/core/types';
import { FARM_LANDSCAPE_THEME } from '../farmarena/core/farmThemes';
import { label, type Label } from './labels';
import BuildCatalog, { cityTabs, itemName, type Tab } from './BuildCatalog';
import QuizDialog, { type AppliedQuizOutcome } from './QuizDialog';
import { getStars, getStreak, play, prices, recordQuizOutcome, stats, start, type Game, type World } from './engine';
import styles from './game.module.css';

const CityScene = dynamic(() => import('./CityScene'), { ssr: false });
const FarmScene = dynamic(() => import('../farmarena/FarmCanvasScene'), { ssr: false });
const noop = () => {};

export default function GameView({ game }: { game: Game }) {
  const { language, setLanguage } = useLanguage();
  const t = (key: Label) => label(language, key);
  const city = game === 'city';
  const [tab, setTab] = useState<Tab | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizActivity, setQuizActivity] = useState<'questions' | 'map'>('questions');
  const [needStarNotice, setNeedStarNotice] = useState(false);
  const [panel, setPanel] = useState<'build' | 'stats' | 'camera' | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [tool, setTool] = useState('');
  const [rotation, setRotation] = useState(0);
  const [world, setWorld] = useState<World>();
  const [owner, setOwner] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Label>();
  const [message, setMessage] = useState<Label>();
  const [bursts, setBursts] = useState<import('../farmarena/FarmCanvasScene').ActiveHarvestEffect[]>([]);
  const controls = useRef<OrbitControls | null>(null);
  const worldRef = useRef<World | undefined>(undefined);
  const endpoint = '/api/aufbauspiele?game=' + game;
  const localKey = 'atw:building:v1:' + game;
  const costs = useMemo(() => (world ? prices(world) : {}), [world]);
  const summary = useMemo(() => (world ? stats(world) : null), [world]);
  const currentStars = world ? getStars(world) : 0;
  const currentStreak = world ? getStreak(world) : 0;
  const building = Object.hasOwn(costs, tool);

  useEffect(() => {
    worldRef.current = world;
  }, [world]);
  const openQuiz = (needStar = false, activity: 'questions' | 'map' = 'questions') => {
    setPanel(null);
    setTab(null);
    setMessage(undefined);
    setNeedStarNotice(needStar);
    setQuizActivity(activity);
    setQuizOpen(true);
  };
  const choose = (key: string) => {
    setPanel(null);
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
      if (next === 'noStars') {
        openQuiz(true);
        return;
      }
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
      ? itemName(tool, game, language)
      : tool
        ? t(tool as Label)
        : t('hint');
  return (
    <main className={styles.game} data-game={game}>
      <header className={styles.hud}>
        <Link href="/" aria-label={t('home')}>
          <ArrowLeft size={20} />
        </Link>
        <div className={styles.title}>
          <strong>{t(game)}</strong>
          <small role="status">
            {world ? (busy ? t('saving') : owner ? t('saved') : t('guest')) : t('loading')}
          </small>
        </div>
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

        {world && summary && (
          <>
            <b className={styles.coinsBadge}>
              <Coins size={18} />
              {world.coins.toLocaleString(language)}
            </b>
            <button
              type="button"
              className={styles.starsButton}
              aria-haspopup="dialog"
              aria-label={`${t('stars')}: ${currentStars} – ${t('earnStars')}`}
              onClick={() => openQuiz(false)}
            >
              <Star size={17} fill="currentColor" />
              <span>{currentStars.toLocaleString(language)}</span>
              {currentStreak > 0 && <span className={styles.hudStreakTag}>{currentStreak}/3</span>}
              <span className={styles.starsCta}>+ {t('questions')}</span>
            </button>
            <button
              type="button"
              className={styles.nextButton}
              disabled={busy}
              onClick={() => (currentStars < 1 ? openQuiz(true) : act('next'))}
            >
              <span>
                {t(city ? 'year' : 'week')} {world.turn} · {t('next')}
              </span>
              <span>
                <Star size={11} fill="currentColor" /> -1 · <Coins size={12} /> +
                {summary.income.toLocaleString(language)}
              </span>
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
                  controls={controls}
                  showGrid={showGrid}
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
                  showGrid={showGrid || tool === 'buy'}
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
            </section>
            <div className={styles.dock}>
              {panel === 'stats' && (
                <div className={styles.info}>
                  {summary.power ? (
                    <>
                      {t('people')}: {summary.population} · {t('power')}: {summary.power.production}/
                      {summary.power.demand}
                    </>
                  ) : null}
                </div>
              )}
              {panel === 'camera' && (
                <div className={styles.tools}>
                  <button onClick={() => controls.current?.reset()}>
                    <RotateCcw size={16} />
                    {t('resetView')}
                  </button>
                </div>
              )}
              {panel === 'build' && city && (
                <div className={styles.buildPanel} id="city-build-panel">
                  {Object.entries(cityTabs).map(([key, Icon]) => (
                    <button
                      key={key}
                      aria-haspopup="dialog"
                      onClick={() => {
                        setTab(key as Tab);
                        setPanel(null);
                      }}
                    >
                      <Icon size={16} />
                      {t(key as Tab)}
                    </button>
                  ))}
                  <button
                    aria-pressed={tool === 'remove'}
                    onClick={() => choose(tool === 'remove' ? '' : 'remove')}
                  >
                    <Trash2 size={16} />
                    {t('remove')}
                  </button>
                  <button aria-pressed={showGrid} onClick={() => setShowGrid(!showGrid)}>
                    <Grid2X2 size={16} />
                    {t('grid')}
                  </button>
                </div>
              )}
              {!panel && (tool || message) && (
                <div className={styles.tools}>
                  <span role="status" data-warning={!!message}>
                    {tip}
                  </span>
                  {building && (
                    <button onClick={() => setRotation((rotation + 90) % 360)}>
                      <RotateCw size={16} />
                      {t('rotate')} {rotation}°
                    </button>
                  )}
                  <button onClick={cancel} aria-label={t('cancel')}>
                    <X size={17} />
                  </button>
                </div>
              )}
              <div role="group" aria-label={t('build')} className={styles.actions}>
                <button
                  className={styles.buildPrimary}
                  aria-expanded={city ? panel === 'build' : !!tab}
                  aria-haspopup={city ? undefined : 'dialog'}
                  onClick={() => {
                    if (city) setPanel(panel === 'build' ? null : 'build');
                    else {
                      setPanel(null);
                      setTab('produce');
                    }
                  }}
                >
                  <Hammer size={16} />
                  {t('build')}
                </button>
                <button
                  type="button"
                  className={styles.quizTrigger}
                  aria-haspopup="dialog"
                  aria-expanded={quizOpen && quizActivity === 'questions'}
                  onClick={() => openQuiz(false, 'questions')}
                >
                  <Star size={16} fill="currentColor" />
                  {t('questions')}
                </button>
                <button
                  type="button"
                  className={styles.mapQuizTrigger}
                  aria-haspopup="dialog"
                  aria-expanded={quizOpen && quizActivity === 'map'}
                  onClick={() => openQuiz(false, 'map')}
                >
                  <Globe size={16} />
                  {t('mapQuiz')}
                </button>
                {city ? (
                  <>
                    <button
                      aria-expanded={panel === 'stats'}
                      onClick={() => setPanel(panel === 'stats' ? null : 'stats')}
                    >
                      <BarChart3 size={16} />
                      {t('town')}
                    </button>
                    <button
                      aria-expanded={panel === 'camera'}
                      onClick={() => setPanel(panel === 'camera' ? null : 'camera')}
                    >
                      <Camera size={16} />
                      {t('camera')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      aria-pressed={tool === 'remove'}
                      onClick={() => choose(tool === 'remove' ? '' : 'remove')}
                    >
                      <Trash2 size={16} />
                      {t('remove')}
                    </button>
                    <button aria-pressed={showGrid} onClick={() => setShowGrid(!showGrid)}>
                      <Grid2X2 size={16} />
                      {t('grid')}
                    </button>
                  </>
                )}
              </div>
            </div>
            {world.game === 'farm' && (
              <div className={styles.farmTools}>
                <button
                  aria-pressed={tool === 'harvest'}
                  onClick={() => choose(tool === 'harvest' ? '' : 'harvest')}
                >
                  <Wheat size={16} />
                  {t('harvest')} · {summary.ripe}
                </button>
                <button aria-pressed={tool === 'buy'} onClick={() => choose(tool === 'buy' ? '' : 'buy')}>
                  <LandPlot size={16} />
                  {t('buy')} · {getFieldBuyCost(getPurchasedFieldCount(world.grid))}
                </button>
                <small>
                  {t('feed')}: {world.feed.grain}/{world.feed.hay}/{world.feed.silage}
                </small>
              </div>
            )}
            {tab && (
              <BuildCatalog
                game={game}
                language={language}
                tab={tab}
                onTab={setTab}
                onClose={() => setTab(null)}
                choose={choose}
                tool={tool}
                coins={world.coins}
                costs={costs}
              />
            )}
            {quizOpen && (
              <QuizDialog
                game={game}
                language={language}
                stars={currentStars}
                streak={currentStreak}
                needStarNotice={needStarNotice}
                initialActivity={quizActivity}
                owner={owner}
                version={world.version}
                busy={busy}
                onApplyOutcome={(params): AppliedQuizOutcome => {
                  if (owner && params.serverState) {
                    const { stars, streak, version, earnedStars, completedStreak } = params.serverState;
                    setWorld((prev) => (prev ? { ...prev, stars, streak, version } : prev));
                    if (stars > 0) setNeedStarNotice(false);
                    return { earnedStars, streak, completedStreak };
                  }
                  const currentWorld = worldRef.current ?? world;
                  const outcome = recordQuizOutcome(currentWorld, params.correct);
                  worldRef.current = outcome.world;
                  localStorage.setItem(localKey, JSON.stringify(outcome.world));
                  setWorld(outcome.world);
                  if (outcome.earnedStars > 0) setNeedStarNotice(false);
                  return {
                    earnedStars: outcome.earnedStars,
                    streak: outcome.streak,
                    completedStreak: outcome.completedStreak,
                  };
                }}
                onConflict={() => {
                  setQuizOpen(false);
                  setError('conflict');
                }}
                onClose={() => {
                  setQuizOpen(false);
                  setNeedStarNotice(false);
                }}
              />
            )}
          </>
        )
      )}
    </main>
  );
}
