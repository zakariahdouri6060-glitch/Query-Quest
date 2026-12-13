import { useState } from 'react';
import { ISLANDS, type Lang } from '../game/levels';
import type { Strings } from '../i18n';
import { firstOpenStage, hasBossQuiz, islandCleared, islandUnlocked, stageIdsOf, type Progress } from '../store';
import { sfx } from '../sound';
import { ASSETS, assetUrl } from '../world/assets';

/** Island positions on world-map.png, in % of its width/height. */
const SPOTS: [number, number][] = [
  [18, 78],
  [50, 80],
  [34, 45],
  [68, 58],
  [55, 22],
  [84, 22],
];

interface Props {
  p: Progress;
  s: Strings;
  lang: Lang;
  onStage: (island: number, stage: number) => void;
  onQuiz: (island: number) => void;
}

export function WorldMap({ p, s, lang, onStage, onQuiz }: Props) {
  const home = Math.max(...ISLANDS.map((i) => i.id).filter((i) => islandUnlocked(p, i)));
  const [pip, setPip] = useState(home);
  const [walking, setWalking] = useState(false);

  const go = (island: number) => {
    if (!islandUnlocked(p, island) || walking) return;
    sfx.click();
    setPip(island);
    setWalking(true);
    const target = () => (islandCleared(p, island) && hasBossQuiz(island) && !(p.quizzes[island] > 0) ? onQuiz(island) : onStage(island, firstOpenStage(p, island)));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(target, reduce || island === pip ? 150 : 900);
  };

  return (
    <div className="world">
      <h1 className="world-title">{s.worldTitle}</h1>
      <div className="world-map">
        <img className="world-img" src={assetUrl(ASSETS.images['world-map'])} alt="" />
        <img
          className="world-pip"
          src={assetUrl(ASSETS.images['pip-front'])}
          alt=""
          style={{ left: `${SPOTS[pip][0]}%`, top: `${SPOTS[pip][1]}%` }}
        />
        {ISLANDS.map((isl) => {
          const open = islandUnlocked(p, isl.id);
          const ids = stageIdsOf(isl.id);
          const done = ids.filter((id) => p.stages[id]?.cleared).length;
          const hasQuiz = hasBossQuiz(isl.id);
          const quizDone = !hasQuiz || (p.quizzes[isl.id] ?? 0) > 0;
          return (
            <button
              key={isl.id}
              className={`world-spot ${open ? '' : 'locked'} ${done === ids.length && quizDone ? 'done' : ''}`}
              style={{ left: `${SPOTS[isl.id][0]}%`, top: `${SPOTS[isl.id][1]}%`, ['--island' as string]: isl.color }}
              onClick={() => go(isl.id)}
              disabled={!open}
              title={open ? isl.blurb[lang] : s.lockedHint}
            >
              <span className="spot-name">
                {open ? isl.emoji : '🔒'} {isl.name[lang]}
              </span>
              <span className="spot-sub">
                {open ? (done === ids.length && !quizDone ? `⚔️ ${s.bossQuiz}` : s.landsCleared(done, ids.length)) : s.locked}
                {hasQuiz && quizDone && ' · ⭐'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
