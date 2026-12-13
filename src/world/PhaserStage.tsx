import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { DifficultyRules } from '../game/difficulty';
import type { Bus } from './bus';
import { GRAVITY } from './physics';
import type { StageDef } from './stages';
import { StageScene, type StageData } from './StageScene';

interface Props {
  stage: StageDef;
  rules: DifficultyRules;
  solved: string[];
  bus: Bus;
}

/** Mounts a Phaser game running one stage. A new stage id remounts the game. */
export function PhaserStage({ stage, rules, solved, bus }: Props) {
  const host = useRef<HTMLDivElement>(null);
  // solved is read once at start; later solves arrive through the bus.
  const initial = useRef(solved);

  useEffect(() => {
    if (!host.current) return;
    const data: StageData = { stage, rules, solved: initial.current, bus };
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      width: 960,
      height: 540,
      backgroundColor: '#1E2A4A',
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, debug: false } },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      banner: false,
    });
    game.scene.add('stage', StageScene, true, data);
    if (import.meta.env.DEV) (host.current as HTMLDivElement & { game?: Phaser.Game }).game = game;
    return () => game.destroy(true);
  }, [stage, rules, bus]);

  return <div ref={host} className="phaser-stage" />;
}
