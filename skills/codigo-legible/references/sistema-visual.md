# Sistema visual del frontend

Qué medida o pieza común usar al escribir el `.scss` de un componente, sin abrir los estilos
globales. Todo sale de la maqueta (`../LogisticaMinera/Mockup/index.html`) y vive en
`frontend/src/styles/` desde la etapa R2 (D-F50, D-F52). `scripts/validar_estilos.py` impide
escribir a mano lo que aquí tiene nombre, en las carpetas ya refactorizadas.

## Cómo lo usa un componente

```scss
@use 'puntos-de-corte' as *; // el único parcial que se importa: solo trae mixins

.dia {
  border-radius: var(--radio-control);
  font-size: var(--letra-pequena);
  color: var(--label-2);
}

@include telefono {
  .dia {
    min-height: 52px; // hasta 760 px de ancho
  }
}
```

- Los tokens son variables CSS de `:root`: se leen con `var(--…)`, **sin importar nada**.
- Los demás parciales de `src/styles/` emiten CSS: importarlos desde un componente repetiría ese CSS
  en cada uno (RD-25). El validador lo bloquea.
- Lo que ya resuelve una clase global (`.tarjeta`, `.banda`, `.dato`…) no se vuelve a escribir.

## Dónde está cada cosa

| Parcial | Qué tiene |
|---|---|
| `src/styles.scss` | Solo reúne los parciales, en orden |
| `_material.scss` | El tema de Angular Material (oro y tinta) y los temas de los componentes usados |
| `_colores.scss` | Los colores de la maqueta, con sus nombres (`--label`, `--gold`…) |
| `_fuentes.scss` | Barlow, Barlow Semi Condensed y Material Icons, alojadas en `src/assets/fuentes/` |
| `_tipografia.scss` | Familias, escala de letra y tamaños de ícono |
| `_espacios.scss` | Escala de espacios y alturas (zona táctil, campo) |
| `_radios.scss` | Radios de las esquinas |
| `_sombras.scss` | Sombra de lo que flota y halo de foco |
| `_puntos-de-corte.scss` | Los mixins `telefono`, `barra-compacta` y `columnas-apiladas` |
| `_base.scss` | `html`, `body` y enlaces |
| `componentes/` | Las piezas comunes: tarjeta, filtros, entrada, formulario, tabla, banda, dato, diálogos, panel lateral, botones y avisos |
| `_utilidades.scss` | `.texto-secundario` y `.monoespaciado` |

## Colores

Los nombres son los de la maqueta, para compararlos línea a línea.

| Para | Token |
|---|---|
| Texto, de más a menos contraste (solo estos tres, RD-31) | `--label`, `--label-2`, `--label-3` |
| Texto sobre un fondo de color (verde, rojo, tinta) | `--texto-sobre-color` |
| Fondo de la página · tarjeta · fondo neutro | `--bg` · `--surface` · `--surface-2` |
| Fila bajo el puntero · fila elegida o halo | `--hover` · `--accent-tint` |
| Borde de tarjeta · de campo o botón · entre filas | `--border` · `--stroke` · `--sep` |
| Marca · enlace | `--gold` (y `--gold-h` al pasar el puntero) · `--link` |
| Estados: texto, y su variante `-b` para bordes y fondos | `--green`, `--orange`, `--red`, `--blue`, `--purple`, `--gray` |
| Fondo detrás de un diálogo | `--fondo-del-dialogo` |
| Menú lateral: fondo, texto, texto apagado, bajo el puntero y filete bajo la marca | `--sidebar`, `--side-text`, `--side-muted`, `--side-hover`, `--side-sep` |

Un fondo suave de estado se mezcla con la superficie, como la maqueta:
`background: color-mix(in srgb, var(--green) 9%, var(--surface));`.

**Tema oscuro:** preparado, no implementado (D-F50). Sería un segundo bloque de `_colores.scss` con
los mismos nombres; por eso ningún componente escribe un color.

## Letra

| Token | Tamaño | Dónde lo usa la maqueta |
|---|---|---|
| `--letra-diminuta` | 11 px | Contadores, días de la semana en el teléfono, barra de pestañas |
| `--letra-nota` | 12 px | Ayuda bajo un campo, nota pequeña |
| `--letra-pequena` | 12.5 px | Etiqueta de un dato, encabezado de tabla, insignia |
| `--letra-etiqueta` | 13 px | Etiqueta de un campo, botón chico, etiqueta de la tabla en el teléfono |
| `--letra-secundaria` | 13.5 px | Subtítulo de un panel, botones segmentados, error de formulario |
| `--letra-base` | 14 px | Celdas de tabla, botones, bandas de aviso |
| `--letra-destacada` | 15 px | Valor de un dato, entradas de filtro, texto corrido |
| `--letra-subtitulo` | 16 px | Título de tarjeta (h3) |
| `--letra-seccion` | 19 px | Título de sección (h2), título de la barra superior |
| `--letra-titulo` | 22 px | Título de un diálogo o panel lateral |
| `--letra-cifra` | 24 px | Dato grande |
| `--letra-cifra-grande` | 28 px | Cifras del inicio, título de la pantalla en el teléfono |
| `--letra-campo-tactil` | 16 px | Campos en el teléfono: con menos, iOS amplía la página al tocarlos |

- Familias: `var(--font)` (Barlow) para el texto y `var(--font-d)` (Barlow Semi Condensed) para cifras
  y títulos. Nunca `font-family` con un nombre.
- Con el atajo `font`, el tamaño también va con token:
  `font: 700 var(--letra-cifra) / 1.1 var(--font-d);`.
- **Tamaños de la maqueta que no entran en la escala** (10, 11.5, 14.5, 18, 20, 21, 26, 32, 34 y
  38 px) y los de la aplicación que no coinciden (por ejemplo `0.85rem`, `1.1rem`): al refactorizar
  su módulo se llevan al token más cercano y se revisan en el recorrido (RD-24). Si una pantalla
  necesita de verdad un tamaño nuevo, se agrega a la escala con su uso, no en el componente.

**Íconos** (`<mat-icon>`): `--icono-diminuto` 12 px, `--icono-pequeno` 16, `--icono-base` 18,
`--icono-normal` 24 (el de Material), `--icono-grande` 40 y `--icono-destacado` 56. Se usan en
`width`, `height` y `font-size` del ícono.

## Espacios, alturas, radios y sombras

| Token | Valor | Uso |
|---|---|---|
| `--espacio-minimo` · `--espacio-chico` · `--espacio-medio` · `--espacio-normal` | 4 · 8 · 12 · 16 px | Rellenos y separaciones entre bloques |
| `--espacio-amplio` · `--espacio-grande` | 20 · 24 px | Relleno de una tarjeta · de un diálogo |
| `--altura-toque` | 44 px | Zona táctil mínima en el teléfono (RNF-M01-05) |
| `--altura-campo` | 40 px | Entrada de la barra de filtros en escritorio |
| `--radio-minimo` · `--radio-chico` · `--radio-insignia` | 1 · 2 · 3 px | Barras · error de formulario · insignias |
| `--radio-control` | 4 px | Botones, entradas, bandas, celdas del calendario |
| `--radio-tarjeta` | 6 px | Tarjetas, diálogos, visor del ticket |
| `--radio-hoja` | 8 px | Esquinas de arriba de la hoja que sube en el teléfono |
| `--sombra-emergente` · `--sombra-foco` | — | Lo que flota (diálogos, menús) · halo de un campo enfocado |

Los ajustes finos de la maqueta dentro de una pieza (2, 3, 6 o 10 px) se escriben tal cual: la escala
de espacios da el ritmo, no cada píxel. El validador no los revisa.

## Puntos de corte

| Mixin | Hasta | Qué cambia |
|---|---|---|
| `@include telefono` | 760 px | Una columna, tablas como tarjetas, barra de pestañas abajo, diálogos como hoja |
| `@include barra-compacta` | 1100 px | El menú lateral se reduce a íconos |
| `@include columnas-apiladas` | 1180 px | Las columnas lado a lado (detalle y panel) pasan una debajo de otra |

Se escribe primero el escritorio y se corrige dentro del mixin. No hay mixins «desde» un ancho: un
`@media (min-width: 600px)` se reescribe como el valor de escritorio más su corrección en `telefono`.

## Piezas comunes (`componentes/`)

| Clase | Qué es | Maqueta |
|---|---|---|
| `.tarjeta`, `.tarjeta--plana` | Superficie con borde, radio de 6 px y 20 px de relleno (16 en el teléfono); la plana, sin relleno, para una tabla | `.card`, `.card.flush` |
| `.tabla` (en `<table mat-table>`) | Encabezado de 12.5 px sobre `--surface-2`, filas con filete; en el teléfono cada fila es una tarjeta con la etiqueta de `data-etiqueta` | `.tbl`, `data-l` |
| `.banda--info`, `--exito`, `--aviso`, `--neutro` | Aviso a lo ancho con ícono, texto y filete izquierdo del color del tono | `.banner` |
| `.dato`, `__etiqueta`, `__valor`, `__valor--grande` | Par etiqueta y valor | `.kv` |
| `.campo-filtro`, `.entrada`, `.entrada-con-icono` | Campo de la barra de filtros: etiqueta arriba y entrada nativa | `.field`, `.input` |
| `.formulario`, `.formulario__ancho`, `.acciones-formulario` | Formulario en dos columnas (una en el teléfono) y su pie | `.grid.g2`, `.sh-f` |
| `.campo-dudoso` | Campo de Material con lectura de baja confianza: borde de aviso | `.input.warn` |
| `dialogo-central` (la pone `DialogosService.abrirDialogo`) | Diálogo con filete dorado arriba, título de 22 px, pie con fondo; hoja desde abajo en el teléfono | `.modal`, `.sheet` |
| `panel-lateral` (la pone `DialogosService.abrirPanelLateral`) | Panel a toda la altura desde la derecha, filete dorado a la izquierda | `.overlay.side` |
| `.texto-secundario`, `.monoespaciado` | Texto de menos importancia · cifras alineadas en columna | `.muted`, `.tbl .r` |

## Un sistema de campos por contexto (DR-11)

- **Barra de filtros** (`app-barra-filtros`): `.campo-filtro` con `.entrada`, como la maqueta.
- **Formularios y diálogos**: `mat-form-field` de Material, con su validación y los mensajes del
  servidor en su campo.
- No se mezclan. En el teléfono los dos miden al menos 44 px y usan letra de 16 px.

## Fuentes e íconos

Alojados en `src/assets/fuentes/` (DR-2), con sus licencias (OFL y Apache 2.0): sin internet se ven
igual. `index.html` adelanta (`preload`) Barlow 400 y 600 y los íconos; el resto se pide cuando una
pantalla lo usa. Las rutas son absolutas (`/assets/fuentes/…`): la aplicación se sirve desde la raíz
del dominio.

## Lo que la maqueta tiene y la aplicación no, a propósito

| Diferencia | Por qué |
|---|---|
| El texto del `body` queda en 16 px (la maqueta usa 15 px con interlineado 1.5) | Cambiarlo mueve todas las pantallas a la vez. Las piezas comunes ya usan su token; el resto se ajusta con su módulo y se decide en R13 |
| Los campos de Material escriben en 16 px (la `.input` de la maqueta, en 15 px) | Con menos de 16 px, iOS amplía la página al tocar el campo |
| Los enlaces conservan el subrayado | La maqueta lo quita; sin él, el enlace se distingue solo por el color (RD-33) |
| El panel lateral ocupa toda la pantalla en el teléfono (en la maqueta sube como hoja) | Es el panel para elegir de una lista larga: a pantalla completa se ve más de la lista |
| La tarjeta no reparte a sus hijos con `gap` | La maqueta lo hace (`display: flex; gap: 14px`); en la aplicación cambiaría el espacio de todas las tarjetas. Lo decide cada módulo |
