import StarField from './StarField';
import MilkyWay from './MilkyWay';
import SunBeacon from './SunBeacon';

/**
 * Everything beyond the Solar System: the real stars around the Sun in 3D,
 * the Milky Way, and the Sun seen as a star. See deepSpaceLevels.ts for
 * when each one shows.
 */
const DeepSpace = () => (
  <>
    <StarField />
    <MilkyWay />
    <SunBeacon />
  </>
);

export default DeepSpace;
