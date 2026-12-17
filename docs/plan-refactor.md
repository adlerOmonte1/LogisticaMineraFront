# Plan de trabajo del refactor del frontend (fase FR)

**Fecha:** 12 de diciembre de 2026.
**Qué es:** el plan para dejar el frontend tan robusto como el backend en **un solo refactor**, por
etapas, con ramas, commits, archivos previstos, verificación y criterios de salida.
**Va antes de:** FB8 (estabilización). La regresión, las tareas T01 a T06 y las pruebas de
accesibilidad de FB8 se hacen sobre el código final.
**Estado:** plan propuesto. Antes de ejecutar la etapa R0 hacen falta tus decisiones de la sección 3.
**Anexos:** A, el catálogo de defectos a prevenir (49 casos); B, SOLID y patrones de diseño en este
frontend. Los dos son también documentos de consulta de los skills: hay una sola versión.

## En resumen

- **El producto funciona:** 556 pruebas en verde, 93,6 % de cobertura, sin `any`, todos los
  componentes en `OnPush` y plantillas verificadas por el compilador (`strictTemplates`). El refactor
  no parte de cero ni reescribe: ordena, unifica y blinda.
- **Lo que se corrige:**
  - El historial de Git tiene dos líneas paralelas: la etiqueta `v1.0.0` y el PR #48 abierto contra
    `main`.
  - 43 archivos mezclan TypeScript, HTML y CSS.
  - Los estilos repiten 29 tamaños de letra, 39 colores y 10 puntos de corte en lugar de usar los de
    la maqueta.
  - Hay 7 pantallas con una carrera entre pedidos.
  - Las fechas, horas y textos están repetidos en varios módulos.
  - Los nombres no dicen qué hacen.
  - Varios documentos y skills nombran piezas que ya no existen.
- **Cómo se evita la deuda técnica:**
  - Un catálogo de 49 defectos posibles, cada uno con su prevención y su detección.
  - Reglas de lint y un validador de estilos que impiden volver atrás, activados carpeta por carpeta
    (trinquete).
  - Un recorrido con el backend real en tres anchos de pantalla en cada etapa.
- **Cómo se trabaja:**
  - **14 etapas (R0 a R13).** Cada una tiene su rama `refactor/Rn-…`, sus commits
    separados por tipo de cambio y su PR con el CI en verde.
  - **Revisión:** tú revisas cada etapa antes de pasar a la siguiente.
  - **Tamaño:** entre 16 y 24 sesiones de trabajo.

---

## 1. Diagnóstico

### 1.1 Repositorio y Git

| Hallazgo | Por qué importa |
|---|---|
| La etiqueta `v1.0.0` apunta al último commit del PR #48 (`feature/M06-rediseno-trazabilidad`), **abierto desde el 6/11 y sin fusionar** | El plan reserva `v1.0.0` para el congelamiento de FB8 junto con el backend (paso 8.8). Hoy marca una versión que no está en `main`, y el backend no tiene esa etiqueta |
| El PR #48 tiene 5 commits que `main` no tiene (rediseño de Trazabilidad, Consulta y diálogos; decisiones D-F45, D-F46 y D-F47) y difiere de `main` en 83 archivos | `main` recibió después otro rediseño (PR #49, «maqueta-filtros»). Son dos líneas paralelas del mismo trabajo, y no se puede refactorizar encima de las dos |
| Tu `main` local estaba en `b687cb2`; GitHub está en `c0b2a2c` | Una rama nueva sacada del `main` local nacería vieja |
| El piloto (calendario y servicio de consulta) está sin commitear en `feature/M06-maqueta-filtros`, que ya se fusionó (PR #49) | Hay que llevarlo a una rama nueva desde `staging` |
| `docs/decisiones.md` en `main` llega a D-F44; D-F45 a D-F47 solo existen en la rama del PR #48 | Las decisiones nuevas del refactor deben empezar en D-F48, para no chocar con esos números |

### 1.2 Documentos y skills

| Dónde | Qué está desactualizado |
|---|---|
| `skills/frontend-angular` | Estructura con `core/interceptors/` y `core/services/` (vacías), `shared/components/tabla-paginada` (no existe; es `marco-listado` con `crearListadoPaginado`), `visor-imagen-protegida` (es `visor-imagen`) |
| `skills/frontend-http-sesion` | Su descripción manda a `core/interceptors` y `core/services/sesion`; el código está en `core/sesion`, `core/errores` y `core/guards` |
| `skills/frontend-registro-ticket` | `core/services/borrador-registro` (está en `features/ingresos/data-access/borrador-local.service.ts`) y `visor-imagen-protegida` |
| `docs/pantallas.md` | `tabla-paginada`, `visor-imagen-protegida` y `recorrido-etapas` (ya no existe) |
| `docs/decisiones.md` | D-F14 (`visor-imagen-protegida`), D-F37 (`recorrido-etapas`) y D-F01 (`core/services/`) |
| `docs/contrato-api.md` | `core/interceptors/error.interceptor.ts` (es `core/errores/errores.interceptor.ts`) |
| `docs/estado-modulos.md` | Última actualización el 4/11: no registra el rediseño fusionado el 10/12, ni el piloto, ni la fase FR |
| `CONTRIBUTING.md` y `docs/flujo-github.md` | No contemplan ramas `refactor/…` ni una fase de refactor |
| Propuestas anteriores (`propuesta-*.md`, evaluación, estructura de carpetas) | ✅ Retiradas el 12/12 (DR-8): este plan y los skills las reemplazan. Copia en `respaldo-propuestas-refactor/`, fuera del repositorio |

`scripts/validar_docs.py` revisa enlaces y conceptos del alcance anterior (26 documentos, 0
hallazgos), pero **no** si las rutas que citan los skills existen. Por eso nadie notó lo de arriba.

### 1.3 Entorno y configuración

| Tema | Estado | Qué hacer |
|---|---|---|
| Node | Máquina con **24.13.1**; el CI y `.nvmrc` usan **20**. `nvm` no está instalado | El CI con Node 20 es la referencia. Instalar Node 20 en la máquina es opcional; si algo pasa en local y falla en el CI, manda el CI (RD-40) |
| Backend para verificar | Se levanta con `docker compose` y PostgreSQL 16; Docker 29 está instalado y corriendo. El repositorio del backend está en la rama `feature/M08-consolidacion` | Verificar contra `main` del backend, con su commit anotado (RD-41). El `.env` local apunta a SQLite y no sirve: la auditoría necesita PostgreSQL |
| `environment.*.ts` | Solo se usa `apiUrl`; `production` y `nombreEntorno` no los lee nadie. Los dominios son `cambiar-dominio.pe` | Los dominios reales son de FB8 y FB9. `nombreEntorno` se usa para una marca «Preproducción» o se borra (R4) |
| Fuentes e íconos | Barlow, Barlow Semi Condensed y Material Icons se cargan desde Google Fonts | Sin internet en planta, los íconos se ven como texto (`chevron_left`). Se alojan en el proyecto (DR-2) |
| Tiempo máximo de espera | Ningún pedido HTTP tiene tiempo máximo | Con mala señal, una pantalla puede quedar cargando para siempre (DR-7) |
| Constantes que parecen configuración | `MARGEN_RENOVACION_MS` (5 min) depende de `JWT_ACCESS_MINUTES` del backend; también `DURACION_MS`, `TOPE_CONTADOR` y las esperas de búsqueda | Quedan como constantes con nombre y comentario que diga de qué dependen |
| Lint | Vigila capas, `OnPush`, `any` y `HttpClient` fuera de `data-access/`. **No** vigila nombres, ternarios anidados, `reduce`, plantillas en línea ni tamaños | Reglas nuevas en modo trinquete (R1) |
| Estilos | No hay ninguna revisión automática | `scripts/validar_estilos.py`, sin dependencias nuevas (DR-4) |
| CI | Formato, lint, pruebas con mínimo de 80 %, build de producción y preproducción con presupuesto, y documentos | Se agregan los estilos y el resumen del inventario (R1) |

### 1.4 Estilos

| Medida | Hoy | Maqueta |
|---|---|---|
| Tamaños de letra distintos | **29** (115 usos), mezclando `px` y `rem`: 13px, 0.8rem, 12px, 0.85rem, 13.5px, 12.5px… | 14 px de base; la escala va de 11 a 28 px |
| Colores escritos a mano | **39** distintos | 42 variables en `:root`, más el tema oscuro |
| Puntos de corte | **10**: 480, 599, 600, 760, 767, 768, 899, 900, 1100, 1180 | **3**: 760 (teléfono), 1100 (barra lateral a íconos) y 1180 (columnas apiladas) |
| Radios | 12 distintos; la tarjeta global usa **14 px** | 1, 2, 3, 4 y 6 px; la tarjeta usa 6 px |
| Archivos con `@media` propio | 17 | — |
| Tema oscuro | No hay | Sí, con `prefers-color-scheme` |

`styles.scss` tiene 472 líneas en un solo archivo, con el tema de Material, las variables, la base
y once clases globales (`.tarjeta`, `.tabla`, `.banda`, `.dato`, `.entrada`…). Funciona, pero no
hay una escala: cada componente elige su tamaño.

### 1.5 Plantillas y archivos

| Medida | Hoy |
|---|---|
| Componentes | 107 |
| Con la plantilla dentro del `.ts` | **70** |
| Con los estilos dentro del `.ts` | **47** |
| Con **TypeScript, HTML y CSS en un solo archivo** | **43**; el más grande, `flujo-lote.component.ts`, tiene 461 líneas (209 de HTML y 175 de CSS) |
| Archivos de código de más de 250 líneas | 10, siete de ellos en Trazabilidad |

### 1.6 Vistas

**Bien:**
- No hay botones de ícono sin `aria-label` ni imágenes sin `alt`.
- Las tablas pasan a tarjetas en teléfono con la clase global.
- Las pantallas tienen sus estados de carga, error y vacío.
- Las insignias llevan ícono y texto.

**Por corregir:**
- La tarjeta global no coincide con la maqueta (radio 14 contra 6). El ajuste está en el PR #48 sin
  fusionar (D-F46).
- Hay dos sistemas de campos (`mat-form-field` y `.entrada` nativa).
- 32 atributos `data-prueba` no los usa ninguna prueba.
- Los puntos de corte no siguen la maqueta.
- Falta el recorrido en teléfono real que el plan exige para FB3, FB5 y FB8.

### 1.7 Código

| Medida | Hoy |
|---|---|
| Páginas con `effect` + `subscribe` sin cancelar (carrera entre pedidos) | **7**: auditoría, consolidación, consulta por placa, detalle del ingreso, la base de acciones sobre un ingreso, cierre de lotes y cerrar lote |
| `effect` en total | 21 |
| Lógica de fechas y textos repetida | 31 copias en 6 temas (catálogo de pendientes) |
| `ui/` que inyecta un servicio de navegación | `tabla-lotes` (`Router`) |
| `shared/` que depende de `core/` | `shared/formularios/envio-formulario.ts` |
| Pruebas que leen datos internos de la página (`componentInstance['…']`) | 23 |
| Carpetas vacías | `core/interceptors`, `core/services` y `shared/directives` |

### 1.8 Lo que está bien y se conserva

- 556 pruebas, 93,6 % de cobertura y mínimo del 80 % en el CI.
- `strictTemplates`, `OnPush` en todo, cero `any` y lint de capas entre features.
- Reglas del dominio: el servidor manda, mensajes literales, nada se borra.
- Interceptores y una sola renovación de sesión.
- Matriz de permisos única (D-F24) y carga diferida de cada feature, con Material configurado por
  ruta (D-F21).
- Bundle inicial de 371 kB, con presupuesto de 500 kB.

### 1.9 Línea base de medidas (12/12/2026, después del piloto)

Es el punto de comparación de cada etapa: al cerrarla, sus columnas deben haber bajado a cero.

**Global:**
- **Pruebas:** 556 en verde.
- **Cobertura:** 93,6 % de sentencias, 85,3 % de ramas, 90,8 % de funciones y 93,6 % de líneas.
- **Bundle:** inicial de 371,5 kB (100,8 kB transferidos); el bloque diferido más grande es el
  detalle del lote, con unos 109 kB.

| Módulo | Archivos de código / líneas | Componentes | Con tres lenguajes | Con plantilla en línea | Tamaños de letra a mano | `effect` |
|---|---|---|---|---|---|---|
| `shared/` | 41 / 2 380 | 22 | 12 | 20 | 17 | 2 |
| `core/` | 47 / 2 093 | 9 | 5 | 7 | 7 | 1 |
| Autenticación | 14 / 724 | 10 | 2 | 5 | 5 | 1 |
| Catálogo | 12 / 891 | 10 | 0 | 7 | 0 | 2 |
| Auditoría | 5 / 328 | 3 | 1 | 1 | 2 | 1 |
| Consolidación | 4 / 268 | 2 | 1 | 1 | 1 | 1 |
| Consulta | 18 / 1 796 | 15 | 5 | 5 | 22 | 3 |
| Trazabilidad | 21 / 4 217 | 17 | 11 | 12 | 35 | 3 |
| Ingresos | 24 / 2 495 | 18 | 6 | 12 | 21 | 7 |
| **Total** | **186 / 15 192** | **106** | **43** | **70** | **110** | **21** |

El detalle por archivo se obtiene en cualquier momento con
`bash skills/refactor-legible-modulo/scripts/inventario.sh <carpeta>`.

---

## 2. Principios del refactor

1. **Una sola vez.** Cada módulo se abre una vez y se deja terminado: nombres, archivos, estilos,
   pedidos, vistas y pruebas. Para eso existe el catálogo de defectos (Anexo A).
2. **SOLID medible.** Cada principio tiene una regla y algo que la vigila (Anexo B).
3. **Lo compartido primero.** Estilos globales, fechas, textos y la cancelación de pedidos se
   resuelven antes de entrar a los módulos. Si no, cada módulo inventaría su versión.
4. **Trinquete.** Lo refactorizado queda protegido por lint y por el validador de estilos. Lo que
   falta solo genera avisos hasta su etapa.
5. **El comportamiento no cambia sin avisar.** Una falla corregida va en su propio commit `fix(…)`,
   con su prueba y su incidencia `DEF-Fnnn`.
6. **El servidor manda.** No se mueve ninguna regla de negocio al cliente, ni se reescribe ningún
   mensaje del servidor, ni se renombra ninguna ruta del servidor.
7. **Se ve igual o mejor que la maqueta.** Cada pantalla se compara con la maqueta en tres anchos.

---

## 3. Decisiones que necesito de ti

Cada una tiene mi recomendación. Las que apruebes se registran en `docs/decisiones.md` desde D-F48,
en la etapa R0.

| N.° | Decisión | Opciones | Recomiendo |
|---|---|---|---|
| DR-1 | **Qué línea es la buena:** `main` o el PR #48 con `v1.0.0` | (a) `main` es la canónica: se revisa el PR #48, se trae lo que falte (D-F45 a D-F47, la tarjeta alineada, el formato de diálogos) y se cierra. (b) Fusionar el PR #48 en `staging` resolviendo los 83 archivos | **(a)**: `main` es la más reciente y ya pasó su PR. Además, borrar la etiqueta `v1.0.0` (local y remota) y crearla en FB8, como dice el plan, el mismo día que el backend. Borrar la etiqueta lo haces tú: es un cambio en GitHub |
| DR-2 | Fuentes e íconos | Google Fonts, o alojados en `src/assets/fuentes/` | **Alojados**: la planta tiene mala señal; las licencias (OFL y Apache 2.0) lo permiten |
| DR-3 | Carpetas | No mover nada; mover algunas; o rehacer la estructura | **No mover** (lo decidiste antes y mover rompe historial y rutas de importación). Sí borrar las 3 carpetas vacías y agregar `src/app/LEEME.md` con el mapa de carpetas en una línea cada una |
| DR-4 | Revisión automática de estilos | `stylelint` (3 dependencias nuevas) o un script propio en `scripts/`, como `validar_docs.py` | **Script propio**: sin dependencias y con la misma costumbre del repositorio |
| DR-5 | Tema oscuro | Hacerlo ahora o dejarlo preparado | **Preparado, no ahora**: los colores quedan como variables y el tema oscuro sería otro bloque de variables. Hacerlo ahora duplica la verificación visual |
| DR-6 | Evidencia visual | Capturas obligatorias en cada etapa, u opcionales | **Opcionales**: solo cuando el autor las pida. La verificación de cada etapa no depende de capturas |
| DR-7 | Tiempo máximo de espera de los pedidos | Sin límite, o 30 s con aviso de conexión | **30 s** en un interceptor, con un texto de la interfaz (no del dominio). Se registra como decisión |
| DR-8 | Propuestas anteriores en `docs/` | Conservarlas o borrarlas | ✅ **Retiradas** del repositorio (12/12), con copia fuera de él; este plan y los skills las reemplazan |
| DR-9 | Dónde se commitea el piloto | En una rama nueva o en la actual | **Rama nueva** `refactor/R0-preparacion` desde `staging` |
| DR-10 | Pruebas de las pantallas | Un archivo por feature (hoy `consulta-pantallas.spec.ts` tiene 774 líneas y 4 pantallas) o uno por pantalla junto a ella | **Uno por pantalla** (`calendario.page.spec.ts`), al refactorizar cada módulo: cada archivo de prueba corresponde a un archivo de código |
| DR-11 | Campos de formulario | Dos sistemas (`mat-form-field` y `.entrada`) o uno | **Material en formularios y diálogos**, y `.entrada` solo en la barra de filtros, que es como lo dibuja la maqueta |

---

## 4. Arquitectura objetivo

### 4.1 Cada componente en sus archivos

```
calendario.page.ts      lógica, en el orden de la Regla 4 del skill
calendario.page.html    la vista, sin cálculos
calendario.page.scss    solo la disposición propia, con tokens (si no tiene, no existe)
calendario.page.spec.ts sus pruebas (DR-10)
```

La plantilla en línea queda prohibida por lint (`component-max-inline-declarations` con 0 líneas)
en las carpetas ya refactorizadas.

### 4.2 Sistema visual global (`src/styles/`)

```
src/styles.scss               solo @use de los parciales, en orden
src/styles/
  _material.scss              tema de Material (oro y tinta) y temas de los componentes usados
  _colores.scss               las variables de la maqueta (y el lugar del tema oscuro, DR-5)
  _fuentes.scss               @font-face de las fuentes alojadas en src/assets/fuentes/ (DR-2)
  _tipografia.scss            familias, escala de letra y tamaños de ícono
  _espacios.scss              escala de espacios, zona táctil y alto de campo
  _radios.scss                radios de la maqueta
  _sombras.scss               sombra de lo que flota y halo de foco
  _puntos-de-corte.scss       mixins: telefono (≤ 760), barra-compacta (≤ 1100), columnas-apiladas (≤ 1180)
  _base.scss                  html, body y enlaces
  componentes/                tarjeta, filtros, entrada, formulario, tabla, banda, dato, diálogos,
                              panel-lateral, botones y avisos
  _utilidades.scss            texto-secundario y monoespaciado
```

Reglas:
- Un componente nunca escribe un tamaño de letra, un color, un radio ni un punto de corte: usa los
  tokens.
- Los parciales de tokens no emiten CSS, para no inflar cada componente (RD-25).
- `angular.json` agrega `stylePreprocessorOptions.includePaths: ["src/styles"]`, así un componente
  escribe `@use 'puntos-de-corte' as *;`.

La escala de letra sale de la maqueta. En R2 se revisaron los tamaños intermedios: 12, 13 y 13.5 px
se usan de verdad (12, 7 y 10 veces) y entran en la escala; 14.5 px (dos usos) no. Quedan 12 tamaños,
de `--letra-diminuta` (11 px) a `--letra-cifra-grande` (28 px), más `--letra-campo-tactil` (16 px) y
seis tamaños de ícono. La tabla completa, con el uso de cada uno, está en la guía del sistema visual
(`skills/codigo-legible/references/sistema-visual.md`), y la decisión en D-F52.

### 4.3 Tres formas de traer datos, y solo tres

| Caso | Patrón | Ejemplo |
|---|---|---|
| Pedido simple de la pantalla | `PedidoAlServidor<T>` (R3): `pedir(observable)`, `respuesta()`, `cargando()` y `error()`, y cancela el anterior | El calendario, la consolidación |
| Datos que dependen de una entrada de ruta (`id`) | `ngOnChanges` llama a `pedido.pedir(...)` con el id nuevo | Detalle del ingreso, detalle del lote |
| Listado paginado con filtros | `crearListadoPaginado` (ya existe) | Ingresos, auditoría, catálogos |

Con esto desaparecen las 7 carreras (RD-14 y RD-15) y casi todos los `effect` de las páginas.

### 4.4 Dirección de las dependencias

```
features/<m>/pages  →  features/<m>/ui, features/<m>/domain, features/<m>/data-access
features/*          →  shared/, core/, models/
core/               →  shared/, models/
shared/             →  models/            (nunca core/ ni features/)
```

La normalización de errores que usa `shared/` (`comoErrorApi`) baja a `shared/utils/errores.ts`, y
`core/` la importa desde allí. Lint lo vigila desde R1.

### 4.5 Pruebas

Sin pruebas de extremo a extremo (D-F11). La red de seguridad tiene cuatro capas:

1. **Funciones puras** (`shared/utils`, `domain/`): valores límite (fechas, decimales, plurales).
2. **Componentes y páginas**: el DOM, con servicio falso y `RELOJ` fijo.
3. **Servicios**: `HttpTestingController` (dirección, parámetros, cuerpo).
4. **Recorrido guiado**: backend real, tres cuentas y tres anchos, con capturas.

---

## 5. Guardas automáticas: que no vuelva la deuda

Se instalan en R1, antes de tocar módulos.

| Regla | Herramienta | Qué impide |
|---|---|---|
| `id-denylist`: `cargar`, `datos`, `data`, `info`, `item`, `res`, `resp`, `aux`, `temp`, `base`, `api`, `procesar`, `manejar` | ESLint (ya instalado) | Nombres que no dicen nada |
| `id-length` con mínimo 2 (`_` permitido) | ESLint | Letras sueltas |
| `no-nested-ternary` | ESLint | Ternarios anidados |
| `no-restricted-properties` para `reduce` y `flatMap` | ESLint | Fórmulas cifradas |
| `max-lines` 250 y `max-lines-per-function` 40 | ESLint | Archivos y funciones que hacen demasiado |
| `@angular-eslint/component-max-inline-declarations` (0 líneas) | angular-eslint (ya instalado) | Tres lenguajes en un archivo |
| `@angular-eslint/template/conditional-complexity` | angular-eslint | Lógica en la plantilla |
| `import/no-restricted-paths`: `shared` no importa de `core` | ESLint | Dependencias al revés |
| `no-restricted-syntax`: `inject(Router)` en `ui/` | ESLint | Componentes de presentación que navegan |
| Tamaños de letra, colores, radios y `@media` escritos a mano; `::ng-deep`; `!important` | `scripts/validar_estilos.py` (nuevo) | Estilos fuera del sistema visual |
| Rutas citadas en los skills que no existen | `scripts/validar_docs.py` (ampliado) | Skills desactualizados |
| Inventario por módulo | `inventario.sh` en el resumen del CI (no bloquea) | Retrocesos sin que nadie lo note |

**Cómo funciona el trinquete:** las reglas nuevas son *aviso* en todo el proyecto y *error* en una
lista de carpetas refactorizadas dentro de `.eslintrc.json`. `validar_estilos.py` lee esa misma
lista, así hay una sola fuente. Cada etapa agrega sus carpetas a la lista en su último commit. En
R13 la lista desaparece y todo pasa a ser error.

**Cómo quedó en R1** (para quien abra `.eslintrc.json` por primera vez):
- La lista es el override cuyas reglas activan `id-denylist` como `error`. Cada etapa agrega sus
  carpetas a su `files`.
- **Tope de avisos:** `maxWarnings` en `angular.json` vale lo que dejó la última etapa (929 al cerrar
  R1). Un PR que suma avisos falla el CI; cada etapa baja el tope al número que deja.
- `shared` no importa de `core` se vigila con `@typescript-eslint/no-restricted-imports`, aparte de
  `import/no-restricted-paths`, para no mezclar el aviso con los errores que ya existían.
- Los tamaños de letra, los radios y los `@media` con píxeles de `validar_estilos.py` se cuentan
  como deuda y empiezan a bloquear cuando R2 crea los tokens y los mixins
  (`LOS_TOKENS_DE_R2_EXISTEN`). Hoy el calendario del piloto tiene 6 tamaños de letra, 1 radio y
  1 `@media` por pasar a tokens.
- `validar_docs.py` revisa también las rutas de archivo citadas en `CLAUDE.md` y en los skills.

**Cómo quedó en R2:**
- `LOS_TOKENS_DE_R2_EXISTEN` vale `True`: los tamaños de letra, los radios y los `@media` con píxeles
  ya bloquean en las carpetas refactorizadas. El calendario del piloto pasó a tokens.
- Se agregaron dos reglas: el tamaño dentro del atajo `font:` (`font: 600 16px …`) y el `@use` de un
  parcial que emite CSS (un componente solo importa `puntos-de-corte`).
- El validador no lee los estilos que siguen dentro de un `.ts` (`styles:`): se cuentan cuando cada
  módulo los separa en su `.scss`.

---

## 6. Etapas

### Vista general

| Etapa | Rama | Qué | Sesiones |
|---|---|---|---|
| R0 | `refactor/R0-preparacion` | Gobierno de Git, entorno, líneas base, documentos y el piloto commiteado | 1 |
| R1 | `refactor/R1-guardas` | Reglas de lint, validador de estilos, `validar_docs` ampliado y CI | 1 |
| R2 | `refactor/R2-estilos-globales` | Sistema visual global, fuentes alojadas y clases alineadas con la maqueta | 1–2 |
| R3 | `refactor/R3-compartido` | `shared/`: fechas, textos, formatos, `PedidoAlServidor`, errores y componentes compartidos | 2 |
| R4 | `refactor/R4-nucleo` | `core/`: sesión, armazón, interceptores, guards, cabecera y tiempo de espera | 1–2 |
| R5 | `refactor/R5-M08-M09` | Consolidación y auditoría | 1 |
| R6 | `refactor/R6-M02-catalogo` | Catálogo y sus clases base | 1 |
| R7 | `refactor/R7-M01-autenticacion` | Login, clave, usuarios y permisos | 1 |
| R8 | `refactor/R8-M07-consulta` | Consulta (lo que falta del piloto) | 1–2 |
| R9 | `refactor/R9-M06-trazabilidad-a` | Trazabilidad: `domain/` y piezas de `ui/` | 2 |
| R10 | `refactor/R10-M06-trazabilidad-b` | Trazabilidad: diálogos y páginas | 1–2 |
| R11 | `refactor/R11-M03-ingresos-a` | Ingresos: store como máquina de estados, servicios, captura y revisión | 2 |
| R12 | `refactor/R12-M03-ingresos-b` | Ingresos: destares, corrección, anulación, reversión y piezas restantes | 1–2 |
| R13 | `refactor/R13-cierre` | Todo a error, regresión completa, documentos y paso a `main` | 1 |

El orden va de lo que todos usan a lo más delicado:
- **Primero lo común**: los módulos chicos (consolidación y auditoría) sirven para asentar el patrón
  en código real.
- **Al final, Trazabilidad e Ingresos**: son los más grandes, y el registro es la pantalla crítica
  de la tesis (I1, I2 e I3, SUS y TCA). Les llega un estilo ya probado.

### Cómo es cada etapa por dentro

**Lo previsto es una guía, no un límite.** Las etapas no reparan defectos sueltos: rehacen cada
archivo del módulo con la plantilla del piloto. Los «archivos previstos» dicen por dónde empezar y
qué se sabe hoy. Si para que el módulo quede bien y funcione hace falta crear, dividir o modificar
otros archivos (incluso de otro módulo), se hace con las mismas reglas y se explica en el informe de
la etapa.

**Antes de empezar:**
- **La etapa está planificada en GitHub** (skill `gestion-github`): su issue y de 2 a 5 subtareas
  generales en el GitHub Project. Es obligatorio.
- La etapa anterior está **terminada**: commits hechos y rama en GitHub. No hace falta esperar a que
  su PR se fusione.
- La rama sale de `staging` si la anterior ya se fusionó, o de la rama anterior si su PR sigue
  abierto; cuando se fusione, la rama nueva se pone al día con `git merge origin/staging`.
- Se mide la línea base: pruebas e inventario.

**Commits de una etapa de módulo**, en este orden. Cada uno deja las pruebas en verde y se puede
revertir solo:

| N.° | Commit | Qué contiene |
|---|---|---|
| 1 | `refactor(Mnn): separa plantillas y estilos en archivos propios` | Mover sin retocar: el diff del `.html` es idéntico a lo que había en el `.ts` (RD-05, RD-34) |
| 2 | `refactor(Mnn): estilos con los tokens del sistema visual` | Los literales pasan a tokens; capturas antes y después (RD-23, RD-24, RD-29) |
| 3 | `refactor(Mnn): nombres descriptivos en servicio, paginas y piezas` | Solo nombres (RD-01, RD-02) |
| 4 | `refactor(Mnn): formulas como receta y logica compartida` | `reduce`, ternarios, letras sueltas y uso de `shared/` |
| 5 | `fix(Mnn): <falla> (DEF-Fnnn)` | Uno por falla corregida, con su prueba (las carreras van aquí) |
| 6 | `refactor(Mnn): vistas alineadas con la maqueta y responsivas` | Lo que la comparación con la maqueta pida, en los tres anchos |
| 7 | `test(Mnn): pruebas legibles y por pantalla` | Nombres de ayudas, servidor falso con nombre, un archivo por pantalla |
| 8 | `chore(Mnn): activa las reglas del refactor en el modulo` | La carpeta entra en la lista del trinquete |
| 9 | `docs(Mnn): pantallas, decisiones, catalogo y estado` | Documentos al día con lo que cambió |

Los mensajes van sin tildes, como pide `CONTRIBUTING.md`. En las etapas transversales, el alcance
es `estilos`, `shared`, `core` o `FR` en lugar de `Mnn`.

**PR a `staging`:**
- Título `FR-Rn · <nombre>`; cierra su issue de etapa.
- El cuerpo lleva el informe del skill `refactor-legible-modulo`: nombres antes y después, lo llevado
  a `shared/`, las fallas, el inventario antes y después y las capturas.
- CI en verde.
- Si una etapa pasa de unos 60 archivos, se parte en dos PR.

**Puerta de la etapa** (definición de terminado, sección 7). Revisas, se fusiona y se marca el
avance. La siguiente etapa puede ir avanzando mientras tanto, desde la rama anterior.

### R0 — Preparación y gobierno

**Objetivo:** dejar el repositorio, el entorno y los documentos en un punto de partida limpio, y
commitear el piloto.

| Paso | Detalle |
|---|---|
| 0.1 | `git fetch`, actualizar `main` local y crear `refactor/R0-preparacion` desde `origin/staging`, llevando los cambios sin commitear del piloto |
| 0.2 | ✅ DR-1 (12/12): PR #48 cerrado sin fusionar; `v1.0.0` borrada y sus commits guardados en la etiqueta `archivo/rediseno-pr48`. Falta anotar lo que el PR #48 tenía y `main` no (D-F45 a D-F47, formato de diálogos), para R2, R8, R9 y R10 |
| 0.3 | *Opcional:* Node 20 en la máquina. El CI usa Node 20 y es la referencia |
| 0.4 | *Opcional:* backend con `docker compose` para los recorridos de las etapas que tocan pantallas |
| 0.5 | *Opcional:* capturas de línea base, solo si el autor las quiere (DR-6) |
| 0.6 | ✅ Línea base de medidas (sección 1.9) |
| 0.7 | ✅ Decisiones D-F48 a D-F51 en `decisiones.md` y fase FR en `plan-implementacion.md` |
| 0.8 | ✅ Rutas corregidas en `decisiones.md` (notas de actualización), `pantallas.md` y `contrato-api.md` |
| 0.9 | ✅ Ramas `refactor/…` en `CONTRIBUTING.md` y `flujo-github.md`; `estado-modulos.md` al día |
| 0.10 | GitHub: hito «FR · Refactor del frontend», etiqueta `refactor` e issue de la fase, con el skill `gestion-github`. Las tareas de cada etapa se crean al empezarla |
| 0.11 | ✅ DR-8: propuestas superadas retiradas de `docs/` |

**Archivos previstos:**
- **Documentos:** `docs/plan-refactor.md`, `docs/como-funciona-el-calendario.md`, `decisiones.md`,
  `pantallas.md`, `contrato-api.md`, `estado-modulos.md`, `plan-implementacion.md`,
  `CONTRIBUTING.md`, `flujo-github.md`.
- **Herramientas de Claude:** `skills/`, `CLAUDE.md` y `.gitignore` (`CLAUDE.local.md` queda fuera de Git).
- **Código del piloto:** el calendario, `consulta-api.service.ts`, `shared/utils/textos.ts`,
  `fecha-hora.ts`, `selector-periodo` y las 5 pantallas y 6 archivos de prueba que usan el servicio.

**Commits:**
1. `docs(FR): plan del refactor y guia del calendario`
2. `chore(FR): skills de codigo legible y refactor, CLAUDE.md y gitignore`
3. `refactor(M07): piloto del calendario con nombres descriptivos y pedido cancelable`
4. `refactor(M07): nombres descriptivos en el servicio de consulta`
5. `docs(FR): rutas corregidas en decisiones, pantallas y contrato`
6. `docs(FR): fase FR, ramas refactor y estado de modulos`
7. `docs(FR): linea base de medidas`

**Sale cuando:**
- El PR #48 está resuelto.
- La línea base de medidas está guardada.
- Las decisiones están registradas y los documentos corregidos.
- `validar_docs.py` da 0 hallazgos.

### R1 — Guardas automáticas

**Objetivo:** que lo que se refactorice ya no pueda empeorar.

**Archivos previstos:** `frontend/.eslintrc.json`, `scripts/validar_estilos.py` (nuevo),
`scripts/validar_docs.py`, `.github/workflows/frontend.yml` y `skills/refactor-legible-modulo/`.

**Commits:**
1. `chore(FR): reglas de lint del refactor en modo trinquete`
2. `chore(FR): validador de estilos sin dependencias`
3. `chore(FR): validar_docs revisa las rutas citadas en los skills`
4. `chore(FR): CI con estilos y resumen del inventario`

**Sale cuando:**
- El lint da 0 errores. Los avisos que queden son la deuda medida, y ese número se anota.
- Los validadores corren en el CI.
- El calendario ya está protegido como primera carpeta del trinquete.

### R2 — Sistema visual global

**Objetivo:** una sola fuente para cada decisión visual, alineada con la maqueta.

**Archivos previstos:**
- `src/styles.scss` y `src/styles/**` (unos 15 parciales).
- `angular.json` (rutas de los parciales).
- `src/index.html` (sin Google Fonts).
- `src/assets/fuentes/` (archivos `woff2` y sus licencias).
- La guía del sistema visual como documento de consulta del skill `codigo-legible`.

**Commits:**
1. `refactor(estilos): divide styles.scss en parciales por tema` (sin cambio visual)
2. `refactor(estilos): tokens de color, letra, espacio, radio y puntos de corte de la maqueta`
3. `refactor(estilos): fuentes e iconos alojados en el proyecto` (DR-2)
4. `refactor(estilos): clases globales alineadas con la maqueta`: tarjeta, banda, dato, tabla y
   panel, más lo pendiente del PR #48 (D-F46)
5. `refactor(estilos): un sistema de campos por contexto` (DR-11)
6. `docs(estilos): guia del sistema visual y decision D-F4x`

**Riesgos:** RD-23 a RD-28. Este cambio se ve en todas las pantallas, así que hay capturas antes y
después de todas.

**Sale cuando:**
- Las clases globales coinciden con la maqueta.
- Sin internet, las fuentes y los íconos cargan igual.
- El presupuesto del build se mantiene.
- Cada pantalla se ve igual o mejor a 360, 768 y 1280 px.

### R3 — Lo compartido (`shared/`)

**Objetivo:** que ningún módulo vuelva a escribir fechas, textos, formatos ni la cancelación de
pedidos.

**Archivos previstos:**
- **`shared/utils/`:**
  - `fecha-hora.ts`: zona y desfase de la planta, `obtenerFechaDeHoyEnLima(ahoraMs)`,
    `obtenerMesEnCursoEnLima`, `calcularMesAnterior` y `calcularMesSiguiente`.
  - `textos.ts`: `unirConComasEY`.
  - `formatos.ts` (nuevo): `escribirToneladas` y `escribirFechaEnLima`. Los pipes pasan a llamar a
    estas funciones.
  - `errores.ts` (nuevo): la normalización de errores, que deja de vivir en `core/`.
- **`shared/listados/pedido-al-servidor.ts`** (nuevo).
- **Los 22 componentes compartidos**: 12 tienen tres lenguajes y 8 solo la plantilla en línea.
- **Las copias en otros módulos**, que se reemplazan: 14 plurales, 6 pipes creados como constante,
  4 cálculos de «hoy», 3 zonas horarias, 2 navegaciones de mes y 2 uniones con «y».
- **Pruebas** en `shared/` y en las fábricas de `testing/`.

**Commits:**
1. `refactor(shared): fechas, horas y zona de la planta en un solo lugar`
2. `refactor(shared): textos y formatos compartidos`
3. `refactor(shared): reemplaza las copias de fechas, textos y formatos en todos los modulos`
4. `refactor(shared): PedidoAlServidor cancela el pedido anterior`
5. `refactor(shared): errores normalizados en shared, sin depender de core`
6. `refactor(shared): separa plantillas y estilos de los componentes compartidos`
7. `refactor(shared): estilos con tokens y nombres descriptivos`
8. `test(shared): pruebas legibles con RELOJ fijo`
9. `chore(shared): activa las reglas del refactor`
10. `docs(shared): catalogo de lo compartido`

**Riesgos:** RD-06, RD-08 a RD-12 y RD-14.

**Sale cuando:**
- La sección «Pendientes de unificar» del catálogo queda vacía.
- `shared/` no importa de `core/`.
- Las pruebas de fechas cubren el último día del mes y la medianoche de Lima.

### R4 — Núcleo (`core/`)

**Archivos previstos:**
- **Componentes:** 9; 5 con tres lenguajes (barra inferior, menú de usuario, franja de conexión,
  búsqueda de la cabecera y campana de avisos) y 2 solo con la plantilla en línea (acceso denegado y
  pantalla pendiente).
- **Servicios y piezas de `core/`:**
  - `core/sesion/` (11 archivos): solo nombres y forma; la política de renovación no cambia.
  - `core/errores/`, `core/guards/` y `core/autorizacion/`.
  - `core/catalogo/`: los nombres de sus métodos cambian, junto con quienes los llaman.
  - `core/consulta/`, `core/notificacion/` y `core/conectividad/`.
- **Tiempo de espera:** un interceptor nuevo (DR-7).
- **Mapa y limpieza:** `src/app/LEEME.md` y el borrado de las carpetas vacías (DR-3).

**Riesgos:** RD-22 (renovación de sesión), RD-36 (permisos) y RD-37 (enlaces del servidor). El
armazón tiene que pasar a riel de íconos a 1100 px y a barra inferior a 760 px, como la maqueta.

**Sale cuando:**
- Las pruebas de sesión siguen idénticas en su intención (cinco 401 producen un solo refresh).
- El armazón se ve como la maqueta en los tres anchos.
- Un pedido colgado se corta a los 30 s con su aviso.

### R5 — Consolidación (M08) y Auditoría (M09)

**Archivos previstos:**
- **Consolidación:** `consolidacion.page.*` (`mesEnCurso` pasa a `shared`) y `tabla-consolidado`
  (tres lenguajes).
- **Auditoría:** `auditoria.page.*`, que tiene carrera y pasa a `crearListadoPaginado`, y
  `dialogo-evento` (tres lenguajes).
- **Servicios:** `consolidacion-api.service.ts` y `auditoria-api.service.ts`.

**Fallas que se corrigen:** la carrera de las dos páginas, con su incidencia.

**Sale cuando:** la pantalla da el mismo total que el archivo XLSX y que el calendario (CA de
HU-M08-01), y los filtros de auditoría por usuario y por acción quedan recorridos (pendiente de
FB4).

### R6 — Catálogo (M02)

**Archivos previstos:**
- **Páginas:** vehículos, tipos de mineral, transportistas y catálogos.
- **Clases base:** `pagina-catalogo.base.ts` y `core/catalogo/recurso-catalogo-api.ts`.
- **Plantillas en línea:** 7, entre tablas, formularios y diálogos (tara, transportista).
- **Plantillas con lógica:** 7 ternarios.

**Riesgos:** RD-07 (las clases base y sus hijas cambian juntas) y RD-35 (la tara solo la modifica
el Administrador).

### R7 — Autenticación (M01)

**Archivos previstos:**
- **Pantallas:** login, cambiar clave, administración, usuarios y permisos (tres lenguajes).
- **Diálogos:** el de clave temporal (tres lenguajes), el de usuario y el de olvido de clave.
- **Plantillas con lógica:** 9 ternarios.

**Riesgos:** RD-13 (los mensajes del login y del bloqueo, literales) y RD-36.

### R8 — Consulta (M07)

**Archivos previstos:**
- **Páginas:** inicio, consulta por placa y fecha (`effect`), listado e ingresos, y detalle del
  ingreso, que tiene carrera y depende del id (RD-15).
- **Piezas con tres lenguajes:** 5; pestaña historial, pestaña ticket, cifra del inicio, barras de la
  semana y pestaña trazabilidad (351 líneas). El CSS `.flujo` repetido con Trazabilidad pasa a una
  clase global.
- **Pruebas:** `consulta-pantallas.spec.ts` se divide por pantalla (DR-10).
- **Lo pendiente del PR #48:** D-F46.

**Sale cuando:** pasar de un ingreso a otro desde la búsqueda de la cabecera, sin salir del detalle,
muestra siempre el último.

### R9 — Trazabilidad A: `domain/` y piezas de `ui/`

**Archivos previstos:**
- **`domain/flujo-lote.ts`** (386 líneas): 13 `reduce`/`flatMap` y la mayoría de las 57 letras
  sueltas del módulo.
- **Piezas de `ui/`:** `flujo-lote` (461), `composicion-lote` (377), `bigbags-lote`,
  `calculo-bigbags`, `resumen-cierre`, `tabla-cierre` y `tabla-lotes`. Esta última deja de usar
  `Router` y emite `abrirLote`.
- **Estilos:** 35 tamaños de letra escritos a mano.

**Riesgos:** RD-11 (toneladas y fracciones) y RD-29/RD-30 (el recorrido en tarjetas en teléfono).

### R10 — Trazabilidad B: diálogos y páginas

**Archivos previstos:**
- **Diálogos:** asignar (411), etapa (378), división (305), bigbags y mineral.
- **Páginas:** detalle del lote (413), lotes, abrir lote, cierre de lotes y cerrar lote. Las dos
  últimas tienen carrera.
- **Lo pendiente del PR #48:** D-F45 y D-F47.

**Sale cuando:** el secado sigue en 2 toques y la ruta en 3 (lo medido en FB5).

### R11 — Ingresos A: store, servicios, captura y revisión

**Archivos previstos:**
- **Store:** `registro-ingreso.store.ts` (377 líneas) pasa a ser una máquina de estados explícita, con
  la tabla de pasos y transiciones.
- **Servicios:** `ingresos-api.service.ts` y `borrador-local.service.ts`. Este último sin cambiar la
  forma guardada (RD-21).
- **Pantallas:** `registrar-ingreso.page.*` y `revision-ingreso` (4 `@media` propios).
- **Piezas de `ui/`:** captura, confirmación, pasos, nota de lectura y resumen del ingreso.

**Riesgos:** RD-21 (borrador), RD-35 (marcas de tiempo y código del servidor), RD-38 (toques del
registro) y RD-39 (validaciones).

**Sale cuando:**
- El guion T01 y T02 tiene la misma cantidad de toques o menos.
- El borrador sobrevive al modo avión y a una recarga.
- La pantalla de revisión muestra los 7 campos de I3.

### R12 — Ingresos B: destares y acciones sobre un ingreso

**Archivos previstos:**
- **Destares:** pendientes, formulario (tres lenguajes) y resultado.
- **Acciones sobre un ingreso:** corregir, anular y revertir, con su base
  `accion-sobre-ingreso.base.ts`, que tiene carrera.
- **Formularios y listas:** motivo, corrección y lista de inconsistencias.

### R13 — Cierre e integración

| Paso | Detalle |
|---|---|
| 13.1 | Las reglas del refactor pasan a error en todo el proyecto; la lista del trinquete desaparece |
| 13.2 | El inventario de todos los módulos queda en cero, o con cada excepción justificada |
| 13.3 | Regresión: los guiones de revisión de FB1 a FB7 con las tres cuentas, a 360, 768 y 1280 px, contra el backend en `main` con datos recién cargados |
| 13.4 | Lighthouse de accesibilidad en inicio, registro y detalle (anticipo de FB8, paso 8.4) |
| 13.5 | Documentos finales: `estado-modulos.md`, fila «FR · Pendiente de supervisión» en la bitácora, `decisiones.md` y el informe del refactor con el antes y después |
| 13.6 | Puerta de supervisión de FR, después PR de `staging` a `main`. La etiqueta `v1.0.0` espera a FB8 (DR-1) |

---

## 7. Definición de terminado

### De cada etapa

- [ ] Formato, lint (0 errores), `validar_estilos.py`, `validar_docs.py`, pruebas (cantidad ≥ línea
      base, cobertura ≥ 80 %) y los dos builds sin aviso de presupuesto.
- [ ] Las carpetas de la etapa están en la lista del trinquete.
- [ ] Ningún componente de la etapa tiene la plantilla ni los estilos dentro del `.ts`.
- [ ] Ningún tamaño de letra, color, radio ni punto de corte escrito a mano.
- [ ] Ningún nombre prohibido; servicios con `obtener`, `buscar`, `listar`, `exportar`, `registrar`,
      `actualizar` o `anular`.
- [ ] Cada pedido usa uno de los tres patrones de la sección 4.3.
- [ ] Cada falla corregida tiene su incidencia `DEF-Fnnn`, su commit `fix(…)` y su prueba.
- [ ] Si la etapa tocó pantallas y el backend está disponible: recorrido con las tres cuentas a 360,
      768 y 1280 px, comparado con la maqueta. Si no, anotado como pendiente en el informe.
- [ ] Revisadas las secciones del Anexo A que tocan la etapa.
- [ ] Documentos al día: `pantallas.md`, `decisiones.md`, el catálogo de lo compartido y el estado.
- [ ] PR con el informe; revisado por ti.

### Del refactor completo

- [ ] Las 14 etapas fusionadas en `staging`.
- [ ] Todas las reglas en error, sin lista de trinquete.
- [ ] Ningún archivo con tres lenguajes, ninguna carrera, ninguna lógica de fechas o textos repetida.
- [ ] Regresión de FB1 a FB7 sin defectos críticos ni altos.
- [ ] Puerta de supervisión aprobada y `staging` fusionado en `main`.

---

## 8. Errores que comprometen la validez del sistema

Como en la guía del backend (§6), estos errores no solo dañan el código: invalidan una medición o un
criterio de la tesis.

| Error | Consecuencia |
|---|---|
| Enviar desde el cliente el código, una marca de tiempo, la tara o el neto | Dos confirmaciones podrían chocar (D-02) y las marcas de I1 e I2 dejarían de ser del servidor (D-01) |
| Agregar toques o pasos al registro | Cambia lo que miden I1 e I2, y los tiempos dejan de ser comparables |
| Ocultar o reordenar campos de la revisión | I3 (completitud) ya no se observa igual |
| Reescribir un mensaje del servidor | El criterio de aceptación exige el texto literal: el caso de prueba falla |
| Calcular un total en el cliente (consolidación, calendario) | El total podría no coincidir con el del servidor (D-08); I5 se mediría sobre un número propio |
| Quitar la marca «sin respaldo» o dejar un estado solo con color | Se incumplen RNF-M03-16 y RNF-M07-11 |
| Perder el borrador del registro | Se incumple RNF-M03-05 y se pierde un ingreso a mitad de la toma |
| Renombrar una ruta que fabrica el servidor | Fallan los enlaces de avisos e inicio (D-F13) |
| Agregar una validación del cliente que bloquee | Una regla viviría solo en Angular (D-08) |
| Seguir refactorizando después del congelamiento de FB8 | Los datos de la ventana de medición dejarían de ser comparables (D-16) |

---

## 9. Verificación

**Automática, en cada commit**, desde `frontend/` (el CI usa Node 20):

```bash
npm run format:check && npx ng lint && npm run test:ci
npx ng build --configuration production && npx ng build --configuration preproduction
```

Y desde la raíz del repositorio:

```bash
python3 scripts/validar_docs.py
python3 scripts/validar_estilos.py
bash skills/refactor-legible-modulo/scripts/inventario.sh features/<modulo>
```

**Recorrido guiado, en las etapas que tocan pantallas y cuando el backend está disponible:**

1. Backend en `main`: `docker compose up -d`, `flush` y `cargar_datos_prueba` (RD-43).
2. `npm start` y el navegador integrado: las pantallas de la etapa con cada cuenta.
3. **Cada pantalla en tres anchos:** 360 px (teléfono), 768 px (tableta) y 1280 px (escritorio). Si
   cambió la disposición, también a 600, 1100 y 1180 px.
4. **Lista de revisión por pantalla:**
   - Sin desplazamiento horizontal y zonas táctiles de 44 px.
   - Foco visible y navegación con teclado.
   - Información que no depende solo del color y mensajes del servidor literales.
   - Las acciones por rol correctas.
   - Se ve como la maqueta.
5. Capturas solo si el autor las pide (DR-6).

En R11, R12 y R13 se agrega un teléfono real, como exige el plan para FB3 y FB8.

---

## 10. Lo que el refactor no hace

- **No actualiza Angular** (17.3). Una actualización es otro proyecto, con su propio riesgo, y
  chocaría con el congelamiento.
- **No agrega NgRx (D-F01), pruebas de extremo a extremo (D-F11), PWA (D-F07) ni librerías de
  gráficos (D-F04).**
- **No cambia el backend, el contrato ni las reglas de negocio.**
- **No agrega funciones nuevas.** Las mejoras de vista son de presentación, no de alcance.
- **No mueve carpetas** (DR-3), salvo que cambies esa decisión.

## 11. Cómo se ejecuta con Claude

1. Apruebas o ajustas las decisiones de la sección 3.
2. En una sesión nueva en esta carpeta: «Ejecuta la etapa R0 del plan de refactor». Claude carga
   `CLAUDE.md`, `codigo-legible` y `refactor-legible-modulo`, y sigue esta sección y el Anexo A.
3. Al terminar cada etapa, Claude entrega el informe y el PR. Tú revisas y apruebas.
4. Siguiente etapa: «Continúa con la etapa R1 del plan de refactor».

## 12. Tabla de avance

| Etapa | Estado | Pruebas | PR |
|---|---|---|---|
| Piloto (dentro de R0) | Código listo, sin commitear | 556 | — |
| R0 Preparación | Piloto, documentos y decisiones en `staging` | 556 | #51, #60 |
| R1 Guardas | Reglas en aviso (929, tope en `angular.json`) y en error en el calendario del piloto; `validar_estilos.py`, `validar_docs.py` ampliado y CI | 556 | #61 |
| R2 Estilos globales | Parciales en `src/styles/`, tokens de la maqueta, fuentes alojadas, piezas comunes y diálogos alineados, un sistema de campos por contexto (D-F52). El validador bloquea letra, radios y `@media`. Corrige DEF-F001 | 558 | #75 |
| R3 Compartido | Fechas, textos, formatos y errores en `shared/utils/`; `PedidoAlServidor`; los módulos usan lo compartido (sin copias); componentes compartidos en sus archivos, con tokens y nombres descriptivos; `shared/` en el trinquete (tope de avisos 869) y sin depender de `core/` (D-F53). Guía `docs/flujo-de-la-logica.md`. Falta su PR | 580 | — |
| R4 Núcleo | Componentes del armazón en sus archivos, con tokens; riel de íconos hasta 1100 px y barra inferior en el teléfono, como la maqueta; nombres descriptivos en sesión, catálogo, diálogos, avisos y descargas, también en quienes los llaman; corte a los 30 s (DR-7, D-F54), que corrige DEF-F002; `core/` en el trinquete (tope de avisos 747); `src/app/LEEME.md` y carpetas vacías borradas (D-F55). Falta su PR | 593 | — |
| R5 Consolidación y auditoría | Componentes en sus archivos, con tokens; nombres descriptivos en servicios, páginas y piezas; el periodo y el texto de la URL en `ngOnChanges`; consolidación con `crearPedidoAlServidor` (corrige DEF-F003); auditoría con la barra de filtros de la maqueta; tabla con fila de total legible en el teléfono (corrige DEF-F004); «Sin sesión» y la operación del evento en `shared/`; un archivo de prueba por archivo de código; ambos módulos en el trinquete (tope de avisos 689) (D-F56). Pantalla = XLSX = calendario y filtros por usuario y acción recorridos con el backend real. Falta su PR | 611 | — |
| R6 Catálogo | Pendiente | | |
| R7 Autenticación | Plantillas y estilos separados, nueve ternarios retirados, bloqueo y permisos por rol cubiertos. Edición y alta con cancelación probada (DEF-F005), nombres descriptivos y decisiones de permisos y estado en TypeScript. Tope de 646 avisos. Pendiente el recorrido con servidor real. | 618 | #96 (seguimiento) |
| R8 Consulta | Pendiente | | |
| R9 Trazabilidad A | Pendiente | | |
| R10 Trazabilidad B | Pendiente | | |
| R11 Ingresos A | Pendiente | | |
| R12 Ingresos B | Pendiente | | |
| R13 Cierre | Pendiente | | |
