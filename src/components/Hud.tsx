import type { Strings } from '../i18n';
import { ASSETS, assetUrl } from '../world/assets';
import type { RunState } from '../world/playerRules';

interface Props {
  run: RunState | null;
  gems: number;
  title: string;
  sound: boolean;
  s: Strings;
  onPause: () => void;
  onSound: () => void;
  onMap: () => void;
}

const icon = (k: keyof typeof ASSETS.images) => assetUrl(ASSETS.images[k]);

export function Hud({ run, gems, title, sound, s, onPause, onSound, onMap }: Props) {
  return (
    <div className="hud">
      <div className="hud-left">
        {run &&
          Array.from({ length: run.maxHearts }, (_, i) => (
            <img key={i} src={icon('hud-heart')} alt="" className={`hud-heart ${i < run.hearts ? '' : 'empty'}`} />
          ))}
        <span className="sr-only">{run ? `${run.hearts} / ${run.maxHearts}` : ''}</span>
        <span className="hud-chip">
          <img src={icon('hud-gem')} alt="" /> {gems}
        </span>
      </div>
      <div className="hud-title">{title}</div>
      <div className="hud-right">
        <button className="hud-btn" onClick={onMap} aria-label={s.map}>
          <img src={icon('hud-map')} alt="" />
        </button>
        <button className="hud-btn" onClick={onSound} aria-label={s.sound} aria-pressed={sound}>
          <img src={icon(sound ? 'hud-sound-on' : 'hud-sound-off')} alt="" />
        </button>
        <button className="hud-btn" onClick={onPause} aria-label={s.paused}>
          <img src={icon('hud-pause')} alt="" />
        </button>
      </div>
    </div>
  );
}
