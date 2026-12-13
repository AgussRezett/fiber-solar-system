import styles from './CameraHud.module.css';
import CameraModeHud from '../CameraModeHud/CameraModeHud';
import TargetHud from '../TargetHud/TargetHud';
import TimeHud from '../TimeHud/TimeHud';
import BodySearch from '../BodySearch/BodySearch';
import LayersHud from '../LayersHud/LayersHud';
import FullscreenButton from '../FullscreenButton/FullscreenButton';
import TouchFlightControls from '../TouchFlight/TouchFlightControls';
import GalaxyCompass from '../GalaxyCompass/GalaxyCompass';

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
          <FullscreenButton />
        </div>
        <LayersHud />
      </div>
    </>
  );
};

export default CameraHud;
