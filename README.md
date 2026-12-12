# Solaris

Simulador 3D del sistema solar en el navegador, inspirado en
[NASA Eyes on the Solar System](https://eyes.nasa.gov/apps/solar-system/).
Hecho con React, Three.js y React Three Fiber.

## Scripts

| Comando             | Qué hace                                    |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo (Vite)               |
| `npm run build`     | Chequeo de tipos + build de producción      |
| `npm run typecheck` | Solo chequeo de tipos                       |
| `npm run lint`      | ESLint (incluye las reglas de React Hooks)  |
| `npm run format`    | Formatea con Prettier                       |
| `npm run textures`  | Regenera los niveles de detalle de texturas |

## Controles

- **Órbita** (modo por defecto): clic o tap en un cuerpo o en su marcador
  para viajar hasta él (la cámara llega siempre por el lado iluminado por el
  Sol). Al llegar, la cámara gira sola alrededor del cuerpo hasta que la
  movés a mano (arrastrar con el mouse o el dedo); clic en el cuerpo para que
  vuelva a girar. Arrastrar rota y la rueda hace zoom, con movimiento suave
  que sigue deslizándose al soltar (hasta ~134 UA del Sol). Las lunas tienen
  un marcador más chico, que aparece cuando su órbita se distingue en
  pantalla. El cuerpo que estás orbitando no muestra su marcador.
- **Cámara libre** (`Esc`): arrastrar para mirar, `W A S D` para moverse,
  `Space` / `Ctrl` para subir o bajar, `Shift` para acelerar.
- **Tiempo** (reloj inferior): pausa, más rápido o más lento (hasta ±1 año
  por segundo) y "En vivo" para volver a la fecha actual. Los planetas se
  mueven por sus órbitas y giran sobre su eje según el reloj de simulación.
- Los paneles (datos del cuerpo, controles de cámara) se colapsan con su
  flecha para dejar sólo el título.

## Cómo está organizado

```
assets-src/
  textures/       Texturas originales (no se publican, ver "Texturas")
scripts/          generate-texture-lods.mjs
src/
  data/           Datos físicos reales (solarSystem.json) y su acceso tipado
  visuals/        Configuración visual por cuerpo: texturas, nubes, anillos...
  consts/         Escala de la escena (km → unidades)
  loading/        Descarga, caché, niveles de detalle y subida a GPU de texturas
  simulation/     Reloj de simulación: fecha, velocidad y tiempo de cada frame
  store/          Estado global (zustand) y registro de objetos de la escena
  types/          Tipos compartidos
  components/
    systems/      Arma el árbol del sistema solar a partir de los datos
    objects/      Cuerpo celeste: malla, órbita, etiqueta, features y hooks
    camera/       Máquina de estados de la cámara (libre / transición / órbita)
    effects/      Efectos de pantalla (lente: viñeta y distorsión)
    hud/          Interfaz en HTML sobre el canvas
    scenes/       Fondo de estrellas y pantalla de carga
```

### Datos y escala

`solarSystem.json` guarda **valores reales** (km, días, grados; elementos
keplerianos J2000). La conversión a unidades de escena ocurre en un único lugar
(`consts/scales.ts` + `Celestial/utils/visualScale.ts`), con **un solo factor
para radios y distancias: 1 unidad = 1.000 km**. Es el Sistema Solar real a
escala 1:1.000.000, como en Eyes on the Solar System.

Esa escala abarca unas 13 órdenes de magnitud (de 1 km junto a Fobos a la
esfera del cielo), así que la escena se apoya en:

- **Depth buffer logarítmico**, para que no haya z-fighting.
- **Shaders en espacio de vista**: las coordenadas de mundo llegan a millones
  de unidades y pierden precisión en float32 en la GPU, mientras que
  `modelViewMatrix` se compone en la CPU en doble precisión.
- **Cámara libre relativa**: la velocidad es una fracción de la distancia a la
  superficie más cercana (rueda del mouse mientras arrastrás para ajustarla).
- **Transiciones logarítmicas**: la distancia se interpola como
  `d0 · (d1/d0)^t`, así un viaje del Sol a Fobos no se arrastra por el vacío.
- **Órbitas que se desvanecen** cuando su cuerpo ya es un disco visible o
  cuando la órbita misma es demasiado chica en pantalla (las lunas vistas
  desde lejos).

Las posiciones orbitales se calculan en coordenadas eclípticas (Z arriba) y se
convierten a la escena de Three.js (Y arriba) con `eclipticToScene`.

### Efecto de lente

La escena se dibuja en un render target y un quad a pantalla completa le
aplica (`components/effects/lens`, valores en `lensSettings.ts`):

- **Viñeta**: oscurece hacia los bordes con un `smoothstep`, así el centro,
  donde está el cuerpo enfocado, destaca.
- **Distorsión de barril** suave, con las esquinas fijas (no recorta nada).
- **Aberración cromática** mínima, que crece con la distancia al centro.

Como la imagen se deforma, todo lo que se ubica sobre ella pasa por la misma
función: las etiquetas se proyectan con la distorsión (`calculatePosition`
de `<Html>`) y el puntero se "des-distorsiona" antes del raycast (`compute`
de los eventos de R3F), así un clic cerca del borde sigue acertándole al
cuerpo. Con `enabled: false` se vuelve al render directo.

Las etiquetas se ocultan de a pares (marcador y nombre juntos) sólo cuando el
nombre de una choca con el de otra; el marcador circular no cuenta.

### Texturas

Las texturas se referencian por id (su ruta dentro de `assets-src/textures`).
`npm run textures` genera dos niveles de detalle en `public/assets/textures` y
el manifiesto `src/loading/textureLods.generated.json`:

- **low** (≤ 1024 px): se descarga al iniciar. Todas juntas pesan ~1,5 MB.
- **high** (≤ 4096 px): se descarga recién cuando un cuerpo ocupa más de
  ~200 px en pantalla, se sube a la GPU de a una por frame y se libera
  (GPU y memoria) cuando volvés a alejarte.

Los dos niveles tienen los mismos mapas, así que cambiar de uno a otro nunca
recompila shaders. El cielo usa siempre el nivel high (4K), reducido con
max-pooling para que las estrellas de 1 px no desaparezcan.

Para agregar o cambiar una textura: ponela en `assets-src/textures`,
referenciala en `visuals/` y corré `npm run textures`.
