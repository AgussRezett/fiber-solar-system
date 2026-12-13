<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets-src/brand/kepelar-logo-on-dark.svg" />
    <img src="assets-src/brand/kepelar-logo-on-light.svg" alt="Kepelar" width="360" />
  </picture>
</h1>

Kepelar es un simulador 3D del sistema solar en el navegador, pensado como
herramienta educativa: para recorrer el sistema solar en el aula o en casa.
Está inspirado en
[NASA Eyes on the Solar System](https://eyes.nasa.gov/apps/solar-system/) y
hecho con React, Three.js y React Three Fiber.

El nombre viene de Johannes Kepler, cuyas leyes mueven cada órbita del
simulador.

## Scripts

| Comando               | Qué hace                                    |
| --------------------- | ------------------------------------------- |
| `npm run dev`         | Servidor de desarrollo (Vite)               |
| `npm run build`       | Chequeo de tipos + build de producción      |
| `npm run typecheck`   | Solo chequeo de tipos                       |
| `npm run lint`        | ESLint (incluye las reglas de React Hooks)  |
| `npm run format`      | Formatea con Prettier                       |
| `npm run textures`    | Regenera los niveles de detalle de texturas |
| `npm run sky`         | Quita las estrellas de la foto del cielo    |
| `npm run stars`       | Regenera el catálogo de estrellas           |
| `npm run galaxy`      | Pre-renderiza la textura de la galaxia      |
| `npm run rings`       | Genera las texturas de los anillos          |
| `npm run ephemerides` | Ajusta las efemérides de las lunas a JPL    |

## Controles

- **Órbita** (modo por defecto): clic o tap en un cuerpo o en su marcador
  para viajar hasta él (la cámara llega siempre por el lado iluminado por el
  Sol). Al llegar, la cámara gira sola alrededor del cuerpo hasta que la
  movés a mano (arrastrar con el mouse o el dedo); clic en el cuerpo para que
  vuelva a girar. Arrastrar rota y la rueda hace zoom, con movimiento suave
  que sigue deslizándose al soltar. Con el teclado: `A` / `D` giran
  alrededor del cuerpo hacia los lados, `E` / `Q` por arriba o por abajo
  (las mismas teclas que suben y bajan en la cámara libre), `W` / `S`
  acercan y alejan, y `Z` / `C` inclinan la vista sobre la línea de mirada
  (después de inclinarla, arrastrar y las otras teclas siguen a la
  pantalla). No hay tope en los polos: como en Eyes de la NASA, la cámara
  pasa por encima y sigue de largo, y el cuerpo queda dado vuelta. Al viajar
  a otro cuerpo la vista vuelve a quedar con el norte arriba. Alejándote salís del Sistema Solar
  hasta ver la Vía Láctea entera (ver "Espacio profundo"). Cada cuerpo se
  marca en su color: los planetas con un círculo fino, las lunas y los
  planetas enanos con un pentágono (como sus órbitas, que son estelas). El
  de las lunas es más chico y aparece cuando su órbita se distingue en
  pantalla. El cuerpo que estás orbitando no muestra su marcador (salvo desde
  fuera del Sistema Solar); tocar el marcador de un cuerpo lejano viaja
  hasta él.
- **Cámara libre** (`Esc`): arrastrar para mirar, `W A S D` o las flechas
  para moverse, `E` / `Q` (o `Space` / `Ctrl`) para subir o bajar, `Shift`
  para acelerar, la rueda para avanzar o retroceder (y, mientras arrastrás,
  para cambiar la velocidad). Vuela como una nave, con inercia: acelera al
  mantener una tecla, la velocidad sigue la mirada con suavidad al girar y
  planea hasta frenar al soltar; la vista también sigue al mouse con un
  leve retraso y sigue girando un poco al soltar el arrastre. La vista gira
  sobre los ejes de la propia cámara, sin tope arriba ni abajo: aunque
  llegues dada vuelta desde la órbita, arrastrar hacia arriba siempre mira
  hacia arriba en pantalla.
  **Distancias**: cada etiqueta suma, debajo del nombre, a cuánto está la
  superficie de su cuerpo (km de cerca, UA de lejos, con tres cifras para
  que el número se asiente en vez de girar), y sobre el reloj se lee el
  cuerpo más cercano: el que llena la vista y ya no tiene etiqueta (en el
  celular, debajo del botón de órbita). Se escriben directo en el DOM cada
  cuadro, solo cuando cambia el texto (`formatLabelDistance`,
  `NearestBodyReadout`).
- **En el celular**: arrastrar rota y pellizcar hace zoom. El botón
  **Volar** del panel de cámara (también en la compu) pasa a la cámara
  libre, que en pantallas táctiles muestra controles de juego: el stick
  izquierdo mueve (como `W A S D`), el derecho gira la vista (arrastrar el
  dedo sobre la escena también), `▲` / `▼` suben y bajan, **Turbo**
  (del lado derecho, así el pulgar que mueve queda libre) acelera, y
  **Órbita** vuelve a orbitar el cuerpo más cercano.
- **Buscador** (arriba a la derecha, `/` para abrirlo): escribí parte del
  nombre (con o sin acentos, en cualquiera de los idiomas: "moon" también
  encuentra la Luna), elegí con las flechas y `Enter` o con un clic y la
  cámara viaja hasta el cuerpo. El nombre de un planeta también lista sus
  lunas.
- **Idioma** (botón junto al buscador): inglés (el principal), español o
  portugués. La elección se recuerda entre visitas (ver "Idiomas").
- **Pantalla completa** (botón junto al buscador). En iPhone Safari no
  permite que una página ocupe toda la pantalla: el botón explica cómo
  agregar Kepelar a la pantalla de inicio (Compartir → Agregar a inicio),
  desde donde se abre sin las barras del navegador. El HUD respeta el notch
  y tiene un diseño compacto para el celular en horizontal.
- **Capas** (debajo del buscador): mostrar u ocultar órbitas, nombres y
  marcadores, atmósferas, nubes, los cinturones de asteroides y de Kuiper,
  las estrellas y la Vía Láctea. Cada capa aparece y desaparece con el
  mismo fundido (`store/layerFade.ts`). Al final del panel, la opacidad de
  la interfaz (20 % a 100 %): la parte que se señala o se usa vuelve a verse
  entera. La elección se recuerda entre visitas.
- **Ocultar la interfaz** (botón del ojo junto al buscador, o la tecla `H`):
  todo el HUD se desvanece para mirar la escena; los nombres y marcadores
  siguen, porque son una capa. Para volver, `H` otra vez o el ojo que aparece
  en la esquina al mover el mouse o tocar la pantalla. En el celular eso
  oculta también los sticks de la cámara libre: la vista se sigue girando
  con el dedo. La opacidad va en cada pieza y no en un contenedor, porque
  un ancestro con opacidad apaga el desenfoque del vidrio (ver `index.css`).
- **Tiempo** (reloj inferior): pausa, más rápido o más lento (hasta ±1 año
  por segundo) y "En vivo" para volver a la fecha actual. Tocando la fecha
  se abre la **línea de tiempo**: un deslizador de 1800 a 2200, una fecha
  y hora exactas (UTC) y fechas destacadas (eclipses de Sol y de Luna) que
  llevan la cámara al cuerpo indicado. Los planetas se
  mueven por sus órbitas y giran sobre su eje según el reloj de simulación.
- Los paneles (datos del cuerpo, controles de cámara) se colapsan con su
  flecha para dejar sólo el título.

## Cómo está organizado

```
assets-src/
  textures/       Texturas originales (no se publican, ver "Texturas")
scripts/          generate-texture-lods.mjs, generate-star-catalog.mjs,
                  generate-galaxy-texture.mjs (+ galaxy/galaxyModel.mjs)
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
  i18n/           Idiomas: textos de la interfaz y de los cuerpos
    scenes/       Cielo, espacio profundo (estrellas 3D, galaxia) y carga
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
- **Órbitas armadas alrededor del cuerpo**: cada frame la línea se recalcula
  a partir de la posición del cuerpo, con puntos separados por microrradianes
  junto a él y cada vez más espaciados hacia el otro lado de la órbita. Así
  pasa exactamente por el cuerpo aunque estés a pocos kilómetros (con 256
  puntos fijos, los segmentos de Plutón se alejaban hasta 450.000 km de la
  elipse) y sus vértices son relativos al cuerpo, chicos y precisos en float32
  cerca de la cámara: la línea no tiembla.
- **Estelas** para las lunas y los planetas enanos, como en Eyes de la NASA:
  en vez de la elipse entera, la línea es fuerte en el cuerpo y se desvanece
  hacia atrás por el camino que recorrió, hasta apagarse a un 90 % de la
  vuelta. Los planetas mantienen la órbita completa. Como cada punto de la
  línea guarda siempre la misma distancia (en anomalía) al cuerpo, el
  desvanecido es un alfa fijo por vértice: no cuesta nada por frame.

Las posiciones orbitales se calculan en coordenadas eclípticas (Z arriba) y se
convierten a la escena de Three.js (Y arriba) con `eclipticToScene`.

Hay 32 cuerpos: el Sol, los 8 planetas, Ceres y Plutón (planetas enanos) y 20
lunas, **en sus posiciones reales** para cada fecha (`simulation/ephemeris`):

- **La Luna y las lunas galileanas** de Júpiter: `astronomy-engine` (MIT),
  con teorías lunar y de satélites completas. Los eclipses caen en su fecha:
  el 8/4/2024 la Luna queda a 0,35° del Sol visto desde el centro de la
  Tierra, justo el parámetro γ oficial de ese eclipse.
- **Las demás lunas**: elementos medios con su precesión (plano de Laplace,
  nodo y periapsis que giran, y la libración de Mimas y Tetis en su
  resonancia), ajustados a las efemérides de JPL Horizons 2010–2030 por
  `npm run ephemerides` (`scripts/fit-moon-ephemerides.mjs`, datos de los
  paquetes `astraeus-data-*`, MIT). Errores de centésimas a décimas de grado
  en la órbita (~1° Mimas y Miranda), y crecen despacio fuera de ese rango.
- **Planetas y planetas enanos**: sus elementos keplerianos (Plutón con los
  aproximados de JPL).

Cada cuerpo se orienta con su **polo y meridiano IAU** (WGCCRE): las lunas
quedan en el plano de los anillos, Urano y Tritón giran al revés y la Tierra
muestra el lado correcto al Sol a cada hora. Las lunas, en rotación
sincrónica, miran siempre a su planeta con su meridiano 0°. Cada órbita
dibujada es la elipse osculante del momento, así siempre pasa por su cuerpo.

Los **cinturones** son nubes de partículas (`objects/SmallBodies`): no son
asteroides reales sino ~78.000 órbitas con elementos sorteados según las
distribuciones reales (semilla fija), cada una resuelta con la ecuación de
Kepler en el vertex shader con el reloj de la simulación:

- **Cinturón principal** (2,1–3,6 UA), con los huecos de Kirkwood en las
  resonancias con Júpiter (3:1, 5:2, 7:3, 2:1).
- **Troyanos** de Júpiter, en su misma órbita y con su mismo período, 60°
  adelante (L4) y atrás (L5).
- **Hildas**, en resonancia 3:2 con Júpiter: siempre pasan por el perihelio
  cuando lo cruzan, y vistos desde arriba forman un triángulo con las puntas
  en L3, L4 y L5.
- **Cinturón de Kuiper**: los clásicos (42–47,5 UA, una población fría casi
  sobre la eclíptica y otra más inclinada), los **plutinos** en resonancia
  3:2 con Neptuno (como Plutón, cruzan su órbita sin acercársele nunca) y el
  disco disperso.

Cada partícula se oscurece con la distancia a la cámara (como la luz
reflejada). Desde adentro, de canto, un cinturón sería solo ruido sobre el
cielo (y los asteroides reales son invisibles a simple vista): por eso cada
nube aparece recién cuando la cámara se aleja lo suficiente (más de ~2,5 UA
del Sol para el principal, ~35 UA para Kuiper) o sube sobre la eclíptica
para verla desde arriba, y se desvanece cuando ya sería solo una mancha
alrededor del Sol.

Cada cuerpo puede tener `physical` (masa, temperatura media), que muestra el
panel junto con la gravedad (calculada con G·M/r²), los períodos y las
distancias al Sol y a la Tierra, en vivo. El nombre y la descripción no
están en el JSON: son textos de la interfaz, uno por idioma (ver "Idiomas").

### Idiomas

La interfaz está en inglés (el idioma principal y por defecto), español y
portugués. Todo vive en `src/i18n/`:

```
i18n/
  locales.ts        Los idiomas: nombre propio, formato Intl y textos
  messages/
    en/             Inglés: el modelo de todos (index.ts + bodies.ts)
    es/, pt/        Las traducciones
  useLocaleStore.ts El idioma elegido (se recuerda) y el lang del <html>
  useI18n.ts        useI18n(): { locale, intl, t }
```

- **Los textos se leen por clave, con tipos**: `t.search.placeholder`,
  `t.layers.names[id]`. Los que llevan valores son funciones
  (`t.layers.hidden(2)`, `t.search.moonOf(nombre, id)`), así cada idioma
  arma la frase a su manera (plurales, artículos). `**texto**` marca negrita
  (`<RichText>`).
- **El inglés define la forma** (`Messages`): una traducción a la que le
  falta o le sobra una clave no compila.
- **Números y fechas** salen de `Intl` con el formato de cada idioma
  (`58,232 km` / `58.232 km`, `DEC 13, 2026` / `13 DE DIC DE 2026`).
- **Agregar un idioma**: copiar `messages/en` a una carpeta nueva,
  traducirla y sumarla en `locales.ts`. Nada más: el menú, el buscador y el
  formato lo toman solos.

### Tipografía

Una sola familia, **Inter** (servida con la app, `@fontsource-variable/inter`),
y una escala chica de tokens en `src/index.css`, que usan todos los
componentes: tamaños (`--text-2xs` 10 px a `--text-lg` 15 px), pesos,
colores de texto y superficies. Las reglas:

- **Mayúsculas solo para rótulos**: títulos de panel y de sección,
  etiquetas, botones, la barra del reloj y los nombres en la escena.
  Siempre en semibold y con el mismo espaciado (`--tracking-caps`).
- **El contenido en minúsculas** y sin espaciado extra: datos, listas,
  descripciones, campos.
- **Lo que se escribe o se elige** (campos, resultados, capas) en 13 px; lo
  que se lee (datos, controles, descripciones) en 12 px.
- Los iconos del HUD son SVG de 16 × 16 con el mismo trazo
  (`hud/icons/icons.tsx`), y los botones de la fila superior tienen la
  altura del buscador (`--control-height`).

### Espacio profundo

Al alejarte del Sol la vista cambia por etapas, como en Eyes on the Solar
System (`components/scenes/deepSpace`, distancias en `deepSpaceLevels.ts`):

1. **Siempre**, también orbitando un planeta, el cielo son las **estrellas
   reales en 3D**: ~110.000 del catálogo HYG, con su posición, su magnitud
   absoluta y su color (índice B−V → temperatura → color de cuerpo negro).
   Cerca del Sol se ven solo las más brillantes (las más débiles se apagan
   rápido), para que el cielo acompañe sin competir con los cuerpos.
   Detrás hay solo el brillo difuso de la Vía Láctea: una foto del cielo a
   la que se le borraron las estrellas (`npm run sky`, filtro de mediana),
   así no hay una "copia plana" de las estrellas que delate el truco.
2. **Desde ~1.500 UA** ya no se distingue ningún planeta, y las mismas
   estrellas empiezan a moverse: el brillo de cada una se calcula en el
   shader con su distancia real a la cámara, así que al alejarte se
   desplazan entre sí (paralaje) y se encienden o apagan.
3. **Desde ~30 pc** el brillo difuso y las estrellas se apagan, y desde ~100 pc
   aparece el **modelo de la Vía Láctea** sobre fondo negro, a escala real,
   con bulbo, barra, cuatro brazos espirales logarítmicos, regiones de
   formación estelar, polvo y el brazo de Orión con el Sol a 8,2 kpc del
   centro. Como los planetas, es una textura sobre una geometría simple
   (`MilkyWay.tsx`): un plano con la galaxia vista de frente, dos copias
   desenfocadas arriba y abajo que le dan espesor, y un brillo que siempre
   mira a la cámara para el bulbo (se achata al verla de canto). Alrededor de
   la cámara el disco se desvanece, así la galaxia "se arma" al salir de ella.
4. El zoom se detiene a **35 kpc**, con la galaxia entera en pantalla.

Las estrellas están a su distancia real. `STAR_DISTANCE_SCALE`
(`deepSpaceLevels.ts`) las acerca o aleja a todas juntas (0,1 = diez veces
más cerca): su brillo se calcula a esa distancia, así que desde los planetas
el cielo se ve igual, pero el paralaje aparece antes al alejarse, y los
fundidos de las estrellas y de la galaxia se corren con ellas. La cantidad de
estrellas visibles cerca del Sol se ajusta con `NEAR_SKY` y `SKY_RAMP` en
`StarField.tsx`.

El zoom se acelera a medida que la vista se vacía: un poco entre las
órbitas de los planetas y mucho pasado el cinturón de Kuiper (desde ~100 UA
duplica la distancia en cada paso de la rueda). Así, desde la Tierra, las
estrellas empiezan a moverse con paralaje en unos 40 pasos en vez de casi 60.

Todo está orientado con las coordenadas galácticas reales: la foto del cielo
(un mapa equirectangular en coordenadas galácticas) coincide con el catálogo
de estrellas y su banda con el plano del modelo. Cuando el disco del Sol mide
menos de unos píxeles (desde los planetas exteriores) se dibuja como un punto
brillante, para que nunca desaparezca (`SunBeacon.tsx`). El Sol no lleva
marcador, solo su nombre: lo marca su propio brillo, que fuera del
Sistema Solar crece y suma un halo más amplio y cuatro destellos tenues,
como en las fotos de estrellas brillantes, así se distingue incluso sobre la
galaxia.

Lejos de la galaxia, si girás la cámara y la Vía Láctea queda fuera de vista,
aparece un **indicador** en el borde de la pantalla (`hud/GalaxyCompass`): un
resplandor suave, como si su luz entrara desde ahí, con una flecha y su
nombre, que se desliza por los bordes a medida que girás. Se enciende recién
cuando la galaxia salió entera de la pantalla y se apaga al volver a verla.

Rendimiento:

- El catálogo (1,7 MB) se descarga junto con las texturas y las estrellas
  aparecen con un fundido al llegar. Sus arrays van directo a la GPU sin procesarlos (el color de cada estrella se
  calcula en el shader), así que leerlo no congela ningún frame.
- La galaxia está **pre-renderizada**: `npm run galaxy`
  (`scripts/generate-galaxy-texture.mjs`) genera el modelo procedural
  (`scripts/galaxy/galaxyModel.mjs`, ~740 mil partículas de luz y polvo) y
  lo "hornea" en una textura de 2048² (`public/assets/galaxy/milky_way.webp`,
  ~130 KB). En vivo son 3 planos y un cuadrado con un shader mínimo, en vez
  de cientos de miles de puntos superpuestos en cada frame. La textura guarda
  el brillo en HDR (`v / (1 + v)`), así el núcleo no se satura en 8 bits.
- A kiloparsecs las coordenadas de recorte llegan a 1e15 y la GPU pierde
  triángulos: los shaders de la galaxia las reescalan a kpc (ver
  `TAME_CLIP`), lo que no cambia nada en pantalla.
- Los shaders de lo que aparece más tarde se compilan apenas se crea
  (`loading/precompile.ts`), no en su primer frame en pantalla.

`npm run stars` regenera `public/assets/stars/hyg.bin` desde el catálogo
[HYG v4.1](https://github.com/astronexus/HYG-Database) (lo descarga en
`assets-src/catalogs`, que no se versiona). HYG se distribuye bajo
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), igual que el
archivo derivado `hyg.bin`.

### El Sol

- **Superficie animada** (`Celestial/SunMaterial.tsx`): la textura aporta las
  regiones grandes (más calientes o más frías) y encima un shader dibuja la
  **granulación**, las celdas de plasma que suben calientes y bajan más
  frías por los bordes. Es ruido celular (Worley): las celdas se deforman con
  un ruido suave y sus centros se mueven, así "hierven". Va con el tiempo
  real, no con el de la simulación (a "1 día/s" sería solo ruido), y se
  promedia cuando las celdas quedarían más chicas que un píxel, así no
  titila de lejos (y ni se calcula).
- **Oscurecimiento del borde**: hacia el borde vemos capas más altas y más
  frías, así que es más oscuro y rojizo (ley lineal, coeficiente 0,6).
- **Resplandor** (`effects/SunGlow`): nace en el borde del disco, lo tapan
  los planetas que pasan delante y su halo exterior es desparejo y cambia
  lento, como los filamentos de la corona.

### Eclipses y sombras

Sin mapas de sombras, que a esta escala (millones de km) no sirven: cada
fragmento calcula **qué parte del disco del Sol ve** (`effects/shadows`).
El Sol y los cuerpos que se interponen son discos en su cielo, y la
fracción tapada es el área de su intersección. Eso da la umbra y la
penumbra suave de los eclipses reales:

- La sombra de la Luna sobre la Tierra en un eclipse solar (8/4/2024 sobre
  México y EE. UU.), la de Ío o Ganímedes sobre Júpiter, etc.
- La Tierra sobre la Luna en un eclipse lunar, **rojiza** por la luz que
  su atmósfera desvía hacia la sombra.
- El planeta sobre sus anillos y los anillos sobre el planeta (según la
  transparencia de cada franja).

`ShadowSystem` busca cada frame, para cada cuerpo, los que pueden
sombrearlo (los que tienen su cono de penumbra encima) y se los pasa a sus
materiales relativos a su centro, así los números son chicos y precisos.

### Anillos

Los de Saturno y Urano están a sus **radios reales** y se dibujan con su
propio shader (`Celestial/components/ringShader.ts`):

- Cada textura es una tira de 4096 × 4 (color + opacidad, del borde
  interno al externo) que genera `npm run rings`
  (`scripts/generate-ring-textures.mjs`). La de Saturno sale de la foto de
  `assets-src/rings/saturn-rings-8k.png`, calibrada con los bordes de los
  anillos B y A (la división de Encke cae a 13 km de la real). La de Urano
  se arma con los 13 anillos (6, 5, 4, α, β, η, γ, δ, λ, ε, ν), su radio,
  ancho y profundidad óptica, más el polvo entre ellos.
- El radio se calcula por píxel, así los anillos finos son círculos
  exactos y no siguen los lados del polígono. Opacidad suave con mipmaps,
  sin alpha test ni filtrado anisotrópico: esos dos los rompían en puntos
  que titilaban al alejarse.
- Iluminación de capa de partículas: del lado iluminado, la ley de
  Lommel–Seeliger (no se apagan con el Sol bajo); del lado oscuro sólo
  brilla la luz que pasa entre las partículas (los anillos C y la división
  de Cassini se ven, el B queda oscuro). Con un mínimo para que se sigan
  viendo cerca de los equinoccios.
- Reciben la sombra del planeta: con el Sol a pocos grados sobre el plano
  (Saturno en 2025–2027) esa sombra es larga y tapa una buena cuña de los
  anillos detrás del planeta, como en las fotos reales.

### Atmósferas

Cada atmósfera es una cáscara que **dispersa la luz del Sol**
(`Celestial/components/atmosphereShader.ts`), con dispersión simple al
estilo Nishita: por cada píxel se recorre el rayo dentro del aire y, desde
cada punto, el camino hasta el Sol.

- **Rayleigh** (el gas) dispersa más el azul que el rojo: cielo azul de
  día, rojo en el terminador y un anillo fino a contraluz.
- **Mie** (bruma, polvo, gotas) dispersa sobre todo hacia adelante y con
  su propio color: el polvo de Marte, la neblina amarilla de Venus que
  oculta la superficie y la bruma anaranjada de Titán.
- El lado nocturno queda oscuro (el planeta tapa el Sol) y los eclipses
  también oscurecen el aire.

Los coeficientes están en km⁻¹ y las alturas de escala en km
(`visuals/celestialVisuals.ts`); el shader trabaja en radios del planeta.
La cáscara suma la luz que dispersa y deja pasar lo que hay detrás según
su transmitancia.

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
nombre de una choca con el de otra; el marcador no cuenta.

### Texturas

Las texturas se referencian por id (su ruta dentro de `assets-src/textures`).
`npm run textures` genera dos niveles de detalle en `public/assets/textures` y
el manifiesto `src/loading/textureLods.generated.json`:

- **low** (≤ 1024 px): se descarga al iniciar. Todas juntas pesan ~1,5 MB.
- **high** (≤ 4096 px): se descarga recién cuando un cuerpo ocupa más de
  ~200 px en pantalla, se sube a la GPU de a una por frame y se libera
  (GPU y memoria) cuando volvés a alejarte.

Los dos niveles tienen los mismos mapas, así que cambiar de uno a otro nunca
recompila shaders. El cielo (`sky/milky_way_glow.jpg`) lo genera
`npm run sky` desde la foto original, `assets-src/sky/stars_milky_way.jpg`;
se guarda 4 veces más brillante para que el degradado no se vea en franjas
con 8 bits, y la app lo divide de vuelta.

Para agregar o cambiar una textura: ponela en `assets-src/textures`,
referenciala en `visuals/` y corré `npm run textures`.
Acepta JPG, PNG y TIFF (los GeoTIFF de USGS incluidos): las fotos se sirven
como JPG y lo que tiene transparencia, o los mapas de datos en PNG, como PNG.

**Lunas y planetas enanos**: tienen mapas armados con imágenes de las
misiones que los visitaron (Viking, Voyager, Galileo, Cassini, New Horizons).
Todos siguen la misma convención: longitud este, con el meridiano 0° en el
centro del mapa y −180° en el borde izquierdo. Los mapas en 0°–360° (0° en el
borde) hay que correrlos media vuelta antes de usarlos; así llegaron Plutón,
Jápeto y Europa. Donde ninguna sonda fotografió la superficie (el norte de
las lunas de Urano y de Tritón, que Voyager 2 vio solo de un lado, y el sur de
Caronte, de noche cuando pasó New Horizons) los mapas venían en negro: ahora
el borde de lo fotografiado se extiende hacia adentro, sin salto, y más lejos
el mapa queda en el tono medio de cada luna. Lo que se ve ahí es un relleno,
no un dato.
El de Ceres es por ahora una versión artística, anterior a la sonda Dawn. Por
ahora todos son esferas, también Fobos y Deimos.

**Luces de noche de la Tierra** (`earth/night_lights.jpg`): el mapa
"Earth's City Lights" de la NASA (dominio público), sin su fondo oscuro: queda
solo el brillo de cada lugar, en gris, guardado algo más claro para que los
pueblos más tenues no se pierdan en 8 bits. El shader
(`Celestial/shaders/nightLights.ts`) le da un color cálido y lo suma como luz
propia del lado de noche: las ciudades se van encendiendo desde un poco antes
de la puesta del Sol hasta unos 9° por debajo del horizonte. Se mira la
esfera, no el relieve, así ningún valle se ilumina antes de tiempo. Cualquier
cuerpo puede tenerlas con `nightLights` en `visuals/`.

Los shaders de los materiales de three se amplían con
`effects/patchMaterial.ts`: cada cambio (sombras, luces de noche) se suma a
los anteriores, y los materiales con los mismos cambios comparten programa.

## Marca

El logo es una órbita hecha con un trazo de pluma: se engrosa abajo a la
izquierda, se afina hacia arriba y deja un hueco por donde pasa un planeta.
Los archivos están en `assets-src/brand/`. Los SVG son la fuente y `png/` tiene
los mismos exportados en alta resolución:

- `kepelar-mark-*`: solo el símbolo.
- `kepelar-logo-*`: símbolo y nombre en horizontal.
- `kepelar-logo-stacked-*`: símbolo arriba y nombre abajo.
- `kepelar-icon.svg`: el ícono de la app, a sangre: cada plataforma redondea
  las esquinas. De él salen `public/icon-512.png`, `icon-192.png` y
  `apple-touch-icon.png`.
- `kepelar-favicon.svg` (copiado a `public/favicon.svg`): con el trazo y el
  planeta más gruesos, para que se lea a 16 px.

Cada versión existe para fondo oscuro (`on-dark`), fondo claro (`on-light`) y
en una sola tinta (`white`, `ink`). Colores: tinta `#1b2340` sobre papel
`#f3ede1`, crema `#f1ead9` sobre el fondo de la app `#01010a`, y el planeta
`#ffc27a` (`#d9822b` sobre claro).

El nombre está escrito en [Fraunces](https://fonts.google.com/specimen/Fraunces)
(licencia SIL OFL), peso 600 con los ejes SOFT 100 y WONK 1, en minúsculas.
En los SVG las letras ya son trazos, así que no dependen de que la fuente esté
instalada.
