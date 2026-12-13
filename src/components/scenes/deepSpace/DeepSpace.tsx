import StarField from './StarField';
import MilkyWay from './MilkyWay';
import SunBeacon from './SunBeacon';
import { useLayer } from '../../../store/useLayersStore';

/**
 * Everything beyond the Solar System: the real stars around the Sun in 3D,
 * the Milky Way, and the Sun seen as a star. See deepSpaceLevels.ts for
 * when each one shows.
 */
const DeepSpace = () => {
  const showStars = useLayer('stars');
  const showMilkyWay = useLayer('milkyWay');
  return (
    <>
      {showStars && <StarField />}
      {showMilkyWay && <MilkyWay />}
      <SunBeacon />
    </>
  );
};

export default DeepSpace;
