import styles from './CameraHud.module.css';
import CameraModeHud from '../CameraModeHud/CameraModeHud';
import TargetHud from '../TargetHud/TargetHud';
import TimeHud from '../TimeHud/TimeHud';
import BodySearch from '../BodySearch/BodySearch';
import LayersHud from '../LayersHud/LayersHud';
import FullscreenButton from '../FullscreenButton/FullscreenButton';
import TouchFlightControls from '../TouchFlight/TouchFlightControls';
import GalaxyCompass from '../GalaxyCompass/GalaxyCompass';
import LanguageMenu from '../LanguageMenu/LanguageMenu';

/** Everything laid over the scene. */
const CameraHud = () => {
  return (
    <>
      <GalaxyCompass />
      <TargetHud />
      <CameraModeHud />
      <TimeHud />
      <TouchFlightControls />
      <div className={styles.side}>
        <div className={styles.row}>
          <BodySearch />
          <div className={styles.buttons}>
            <LanguageMenu />
            <FullscreenButton />
          </div>
        </div>
        <LayersHud />
      </div>
    </>
  );
};

export default CameraHud;
