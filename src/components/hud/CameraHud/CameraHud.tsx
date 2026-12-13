import styles from './CameraHud.module.css';
import CameraModeHud from '../CameraModeHud/CameraModeHud';
import TargetHud from '../TargetHud/TargetHud';
import TimeHud from '../TimeHud/TimeHud';
import BodySearch from '../BodySearch/BodySearch';
import LayersHud from '../LayersHud/LayersHud';
import FullscreenButton from '../FullscreenButton/FullscreenButton';
import TouchFlightControls from '../TouchFlight/TouchFlightControls';
import GalaxyCompass from '../GalaxyCompass/GalaxyCompass';
import NearestBodyReadout from '../NearestBodyReadout/NearestBodyReadout';
import LanguageMenu from '../LanguageMenu/LanguageMenu';
import HideHudButton from '../HudVisibility/HideHudButton';
import ShowHudButton from '../HudVisibility/ShowHudButton';
import { useHudVisibility } from '../HudVisibility/useHudVisibility';

/**
 * Everything laid over the scene. Its pieces take their opacity from CSS
 * (--hud-alpha, see index.css): the one chosen in the layers panel, or none
 * while the HUD is hidden.
 */
const CameraHud = () => {
  const hidden = useHudVisibility();
  return (
    <>
      {/* Once faded out, out of reach too (no clicks, no keyboard focus). */}
      <div className={hidden ? styles.hidden : styles.shown}>
        {/* It sets its own visibility, so it fades with a layer of its own. */}
        <div className={styles.fade}>
          <GalaxyCompass />
        </div>
        <TargetHud />
        <CameraModeHud />
        <TimeHud />
        <NearestBodyReadout />
        <TouchFlightControls />
        <div className={styles.side}>
          <div className={styles.row}>
            <BodySearch />
            <div className={styles.buttons}>
              <LanguageMenu />
              <FullscreenButton />
              <HideHudButton />
            </div>
          </div>
          <LayersHud />
        </div>
      </div>
      <ShowHudButton />
    </>
  );
};

export default CameraHud;
