import { useState } from 'react';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import styles from './CameraSettings.module.css';
import {
  MAX_PITCH,
  MAX_SPEED_FACTOR,
  MIN_SPEED_FACTOR,
} from '../../camera/consts/camera.constants';

const SliderControl = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.1,
  tooltip,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  tooltip?: string;
}) => (
  <div className={styles.sliderGroup} title={tooltip}>
    <div className={styles.sliderLabel}>
      <span>{label}</span>
      <span className={styles.sliderValue}>{value.toFixed(2)}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className={styles.slider}
    />
  </div>
);

const CameraSettings = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const {
    speedFactor,
    fastMultiplier,
    sensitivity,
    maxPitch,
    minSpeedFactor,
    maxSpeedFactor,
    dragThreshold,
    rotateSpeed,
    zoomSpeed,
    transitionSpeed,
    setSpeedFactor,
    setFastMultiplier,
    setSensitivity,
    setMaxPitch,
    setMinSpeedFactor,
    setMaxSpeedFactor,
    setDragThreshold,
    setRotateSpeed,
    setZoomSpeed,
    setTransitionSpeed,
    resetToDefaults,
  } = useCameraSettingsStore();

  return (
    <div className={styles.settingsPanel}>
      <button
        className={styles.toggleButton}
        onClick={() => setIsExpanded(!isExpanded)}
        title={isExpanded ? 'Colapsar configuración' : 'Expandir configuración'}
      >
        <span className={styles.toggleIcon}>⚙️</span>
        <span className={styles.toggleText}>Configuración</span>
        <span className={styles.toggleArrow}>{isExpanded ? '▼' : '▶'}</span>
      </button>

      {isExpanded && (
        <div className={styles.settingsContent}>
          <div className={styles.section}>
            <h4 className={styles.sectionTitle}>Cámara Libre</h4>
            <SliderControl
              label="Velocidad Base"
              value={speedFactor}
              onChange={setSpeedFactor}
              min={minSpeedFactor}
              max={maxSpeedFactor}
              step={0.01}
              tooltip="Fracción de la distancia a la superficie más cercana recorrida por segundo"
            />
            <SliderControl
              label="Multiplicador Rápido"
              value={fastMultiplier}
              onChange={setFastMultiplier}
              min={1}
              max={10}
              step={0.1}
              tooltip="Multiplicador de velocidad al mantener Shift"
            />
            <SliderControl
              label="Sensibilidad"
              value={sensitivity}
              onChange={setSensitivity}
              min={0.001}
              max={0.01}
              step={0.0001}
              tooltip="Sensibilidad del movimiento del mouse"
            />
            <SliderControl
              label="Pitch Máximo"
              value={maxPitch}
              onChange={setMaxPitch}
              min={0.5}
              max={MAX_PITCH}
              step={0.01}
              tooltip="Ángulo máximo de inclinación vertical"
            />
            <SliderControl
              label="Velocidad Mínima"
              value={minSpeedFactor}
              onChange={setMinSpeedFactor}
              min={MIN_SPEED_FACTOR / 2}
              max={1}
              step={0.01}
              tooltip="Límite inferior de la velocidad al usar la rueda"
            />
            <SliderControl
              label="Velocidad Máxima"
              value={maxSpeedFactor}
              onChange={setMaxSpeedFactor}
              min={1}
              max={MAX_SPEED_FACTOR * 2}
              step={0.1}
              tooltip="Límite superior de la velocidad al usar la rueda"
            />
            <SliderControl
              label="Umbral de Arrastre"
              value={dragThreshold}
              onChange={setDragThreshold}
              min={1}
              max={20}
              step={0.5}
              tooltip="Distancia mínima para activar el arrastre"
            />
          </div>

          <div className={styles.section}>
            <h4 className={styles.sectionTitle}>Cámara Órbita</h4>
            <SliderControl
              label="Velocidad de Rotación"
              value={rotateSpeed}
              onChange={setRotateSpeed}
              min={0.5}
              max={10}
              step={0.1}
              tooltip="Velocidad de rotación alrededor del objetivo"
            />
            <SliderControl
              label="Velocidad de Zoom"
              value={zoomSpeed}
              onChange={setZoomSpeed}
              min={0.1}
              max={5}
              step={0.1}
              tooltip="Velocidad de zoom"
            />
          </div>

          <div className={styles.section}>
            <h4 className={styles.sectionTitle}>Transiciones</h4>
            <SliderControl
              label="Velocidad de Transición"
              value={transitionSpeed}
              onChange={setTransitionSpeed}
              min={0.5}
              max={5}
              step={0.1}
              tooltip="Velocidad de transición entre objetivos"
            />
          </div>

          <button
            className={styles.resetButton}
            onClick={resetToDefaults}
            title="Restaurar valores por defecto"
          >
            Restaurar Valores por Defecto
          </button>
        </div>
      )}
    </div>
  );
};

export default CameraSettings;
