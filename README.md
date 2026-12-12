# Solaris

Simulador 3D del sistema solar en el navegador, inspirado en
[NASA Eyes on the Solar System](https://eyes.nasa.gov/apps/solar-system/).
Hecho con React, Three.js y React Three Fiber.

## Scripts

| Comando             | Qué hace                                   |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Servidor de desarrollo (Vite)              |
| `npm run build`     | Chequeo de tipos + build de producción     |
| `npm run typecheck` | Solo chequeo de tipos                      |
| `npm run lint`      | ESLint (incluye las reglas de React Hooks) |
| `npm run format`    | Formatea con Prettier                      |

## Controles

- **Órbita** (modo por defecto): arrastrar para rotar, rueda para zoom.
  Clic o tap en un planeta o en su etiqueta para viajar hasta él.
- **Cámara libre** (`Esc`): arrastrar para mirar, `W A S D` para moverse,
  `Space` / `Ctrl` para subir o bajar, `Shift` para acelerar.

## Cómo está organizado

```
src/
  data/           Datos físicos reales (solarSystem.json) y su acceso tipado
  visuals/        Configuración visual por cuerpo: texturas, nubes, anillos...
  consts/         Escala de la escena (km → unidades)
  store/          Estado global (zustand) y registro de objetos de la escena
  types/          Tipos compartidos
  components/
    systems/      Arma el árbol del sistema solar a partir de los datos
    objects/      Cuerpo celeste: malla, órbita, etiqueta, features y hooks
    camera/       Máquina de estados de la cámara (libre / transición / órbita)
    hud/          Interfaz en HTML sobre el canvas
    scenes/       Fondo de estrellas y pantalla de carga
```

### Datos y escala

`solarSystem.json` guarda **valores reales** (km, días, grados; elementos
keplerianos J2000). La conversión a unidades de escena ocurre en un único lugar
(`consts/scales.ts` + `Celestial/utils/visualScale.ts`). Como la escala real
volvería invisibles a los planetas, algunos ejes se comprimen a propósito:

- Radios de planetas y lunas: 1 unidad = 1.000 km.
- Radio del Sol: reducido 10×.
- Órbitas alrededor del Sol: comprimidas 100×.
- Órbitas de las lunas: a escala real respecto de los radios.

Las posiciones orbitales se calculan en coordenadas eclípticas (Z arriba) y se
convierten a la escena de Three.js (Y arriba) con `eclipticToScene`.
