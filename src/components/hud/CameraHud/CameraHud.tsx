import CameraModeHud from '../CameraModeHud/CameraModeHud';
import TargetHud from '../TargetHud/TargetHud';
import TimeHud from '../TimeHud/TimeHud';

const CameraHud = () => {
  return (
    <>
      <TargetHud />
      <CameraModeHud />
      <TimeHud />
    </>
  );
};

export default CameraHud;
