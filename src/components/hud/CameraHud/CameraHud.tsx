import styles from './CameraHud.module.css';
import CameraModeHud from '../CameraModeHud/CameraModeHud';
import TargetHud from '../TargetHud/TargetHud';
import TimeHud from '../TimeHud/TimeHud';
import BodySearch from '../BodySearch/BodySearch';

const CameraHud = () => {
  return (
    <>
      <TargetHud />
      <CameraModeHud />
      <TimeHud />
      <div className={styles.side}>
        <BodySearch />
      </div>
    </>
  );
};

export default CameraHud;
