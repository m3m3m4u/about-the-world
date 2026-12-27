import { useLayoutEffect, useRef } from 'react';
import {
  Building2,
  Coins,
  Crown,
  Route,
  Sprout,
  Trees,
  Wheat,
  X,
  House,
  Landmark,
  Factory,
  Zap,
} from 'lucide-react';
import type { Language } from '@/types';
import { buildingData } from '../arena/digitalarena/buildingData';
import type { BuildingType } from '../arena/digitalarena/types';
import { cityServices } from '../citybuilder/games/matharena/cityNeighborhood';
import { FARM_CATALOG, FARM_LISTS } from '../farmarena/core/farmCatalog';
import { FEED_CROPS } from '../farmarena/core/farmFeedCrops';
import type { FarmItemType } from '../farmarena/core/types';
import type { Game } from './engine';
import { cityNames, farmNames, itemIndex } from './items';
import { label, type Label } from './labels';
import styles from './game.module.css';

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

export function itemName(key: string, game: Game, language: Language) {
  if (game === 'city') {
    const type = key as BuildingType;
    return language === 'de' ? buildingData[type].name : cityNames[type][itemIndex[language]];
  }
  const type = key as FarmItemType;
  return language === 'de' ? FARM_CATALOG[type].name : farmNames[type][itemIndex[language]];
}

// Lernarena: MathArenaBuildingOverlay and FarmShopOverlay, using local prices and names.
export const cityTabs = {
  housing: House,
  municipal: Building2,
  public: Landmark,
  prestige: Crown,
  industry: Factory,
  plants: Zap,
  transport: Route,
  deco: Trees,
};
const farmLists = {
  produce: FARM_LISTS.pflanzen,
  livestock: [...FARM_LISTS.tiere, 'building-silo', 'building-feedmill', 'building-barn'],
  farmhouses: FARM_LISTS.gebaeude,
  prestige: FARM_LISTS.prestige,
  fences: FARM_LISTS.wege,
  deco: FARM_LISTS.dekoration,
};
const farmTabs = {
  produce: Sprout,
  livestock: Wheat,
  farmhouses: Building2,
  prestige: Crown,
  fences: Route,
  deco: Trees,
};
export type Tab = keyof typeof cityTabs | keyof typeof farmTabs;

function cityCategory(type: BuildingType): keyof typeof cityTabs {
  const item = buildingData[type];
  if (type.startsWith('power-')) return 'plants';
  if (item.subcategory === 'prestige') return 'prestige';
  if (item.subcategory === 'residential') return 'housing';
  if (item.subcategory === 'industrial') return 'industry';
  if (cityServices[type]) return 'public';
  if (item.category === 'building') return 'municipal';
  if (type === 'light-square' || ['road', 'rail', 'port', 'path'].includes(item.category)) return 'transport';
  return 'deco';
}

export default function BuildCatalog({
  game,
  language,
  tab,
  onTab,
  onClose,
  choose,
  tool,
  coins,
  costs,
}: {
  game: Game;
  language: Language;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onClose: () => void;
  choose: (key: string) => void;
  tool: string;
  coins: number;
  costs: Record<string, number>;
}) {
  const t = (key: Label) => label(language, key);
  const city = game === 'city';
  const tabs = city ? cityTabs : farmTabs;
  const items = city
    ? Object.keys(costs).filter((key) => cityCategory(key as BuildingType) === tab)
    : farmLists[tab as keyof typeof farmLists];
  const dialogRef = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      id="build-shop"
      aria-labelledby="catalog-title"
      onCancel={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={styles.buildCatalog}
    >
      <header className={styles.catalogHeader}>
        <div className={styles.heading}>
          <h2 id="catalog-title">{t('catalog')}</h2>
          <span>
            <Coins size={16} />
            {coins.toLocaleString(language)}
          </span>
          <button type="button" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>
        <div role="group" aria-label={t('build')} className={styles.tabs}>
          {Object.entries(tabs).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === tab}
              onClick={() => onTab(key as Tab)}
              className={styles.catalogTab}
            >
              <Icon size={15} />
              {t(key as Tab)}
            </button>
          ))}
        </div>
      </header>
      <div key={tab} className={styles.scroll}>
        <div className={styles.cards}>
          {items.map((key, index) => {
            const type = key as FarmItemType;
            const farm = !city ? FARM_CATALOG[type] : undefined;
            const building = city ? buildingData[key as BuildingType] : undefined;
            const size = (farm ?? building!).size;
            const feed = farm && FEED_CROPS[type];
            const price = costs[key];
            const image = city
              ? '/citybuilder/previews/' + (preview[key] ?? key) + '.png'
              : '/farm-thumbnails/' + key + '.webp';
            return (
              <article
                key={key}
                data-selected={tool === key}
                data-affordable={price <= coins}
                className={styles.catalogCard}
              >
                <button
                  type="button"
                  disabled={price > coins}
                  onClick={() => {
                    choose(key);
                    onClose();
                  }}
                >
                  <div className={styles.catalogArt}>
                    {key === 'water' ? (
                      <div className={styles.water} />
                    ) : (
                      <img
                        src={image}
                        alt=""
                        loading={index < 5 ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                      />
                    )}
                    <span className={styles.catalogSize}>
                      {size.width}×{size.depth}
                    </span>
                  </div>
                  <div className={styles.details}>
                    <strong>{itemName(key, game, language)}</strong>
                    {!!building?.population && (
                      <span>
                        +{building.population} {t('people')}
                      </span>
                    )}
                    {!!building?.powerOutput && (
                      <span>
                        +{building.powerOutput} {t('power')}
                      </span>
                    )}
                    {!!building?.yearlyIncome && (
                      <span>
                        +{building.yearlyIncome} / {t('year')}
                      </span>
                    )}
                    {!!farm?.growthWeeks && (
                      <span>
                        {t('harvest')}: {farm.growthWeeks} {t(farm.growthWeeks === 1 ? 'week' : 'weeks')}
                      </span>
                    )}
                    {feed && (
                      <span>
                        {Object.entries(feed.yields)
                          .map(([kind, n]) => '+' + n + ' ' + t(kind as Label))
                          .join(' · ')}
                      </span>
                    )}
                    {!!farm?.weeklyIncome && (
                      <span>
                        +{farm.weeklyIncome} / {t('week')}
                      </span>
                    )}
                    <b>
                      <Coins size={14} />
                      {price.toLocaleString(language)}
                    </b>
                    {price > coins && <span className={styles.catalogWarning}>{t('poor')}</span>}
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
