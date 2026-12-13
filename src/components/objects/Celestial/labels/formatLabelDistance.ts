import { AU_KM } from '../../../../consts/scales';
import { getI18n } from '../../../../i18n';

const formats = new Map<string, Intl.NumberFormat>();

/** One formatter per language, made once: this runs every frame. */
const getNumberFormat = (intl: string) => {
  let format = formats.get(intl);
  if (!format) {
    format = new Intl.NumberFormat(intl, { maximumSignificantDigits: 3 });
    formats.set(intl, format);
  }
  return format;
};

/**
 * Distance under a label in the free camera: km up close, astronomical units
 * far away, as the info panel. Three significant figures, so the readout
 * settles instead of spinning through digits as the camera moves.
 */
export const formatLabelDistance = (km: number) => {
  const { intl, t } = getI18n();
  const format = getNumberFormat(intl);
  return km < 0.05 * AU_KM
    ? `${format.format(km)} km`
    : `${format.format(km / AU_KM)} ${t.units.au}`;
};
