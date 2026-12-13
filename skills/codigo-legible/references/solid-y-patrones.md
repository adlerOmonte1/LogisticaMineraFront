# SOLID y patrones de diseño en este frontend

Qué significa cada principio **aquí**, con ejemplos del código, lo que hoy lo incumple y cómo se
verifica. Un principio sin una forma de comprobarlo se olvida al primer apuro. Por eso cada fila
dice qué lo vigila.

## Contenido

1. Los cinco principios SOLID
2. Patrones que el proyecto usa y se conservan
3. Patrones que se adoptan en el refactor
4. Lo que no se usa, y por qué

---

## 1. Los cinco principios

### S — Responsabilidad única

**Aquí significa:** cada pieza tiene una sola razón para cambiar, y su nombre la dice.

| Pieza | Su única responsabilidad | Lo que no hace |
|---|---|---|
| Servicio de `data-access/` | Hablar con el servidor: dirección, parámetros y forma de la respuesta | Calcular, formatear o decidir qué se muestra |
| Página (`pages/`) | Coordinar: pide datos, guarda el estado de la pantalla y abre diálogos | Dibujar piezas complejas o calcular reglas de presentación largas |
| Componente de `ui/` | Mostrar lo que recibe por `input()` y avisar con `output()` | Pedir datos, navegar o inyectar servicios |
| `domain/` del feature | Reglas de presentación propias del módulo, como funciones puras | Usar Angular |
| `shared/utils/` | Fórmulas universales: fechas, textos, números | Conocer un módulo |
| Hoja de estilos del componente | La disposición de ese componente | Definir colores, tamaños de letra o puntos de corte |

**Hoy lo incumplen:**
- `flujo-lote.component.ts` (461 líneas: dibuja, calcula y lleva 175 líneas de CSS), y
  `dialogo-asignar`, `lote-detalle.page.ts` y `composicion-lote`, todos con más de 370 líneas.
- `tabla-lotes` (de `ui/`) navega con `Router`.
- 43 componentes con TypeScript, HTML y CSS en un solo archivo.

**Se verifica con:** las reglas de tamaño de lint (`max-lines`, `max-lines-per-function`), la regla
que prohíbe inyectar servicios en `ui/` y la de plantillas en línea
(`component-max-inline-declarations`), que se activan en la etapa R1.

### O — Abierto a extender, cerrado a modificar

**Aquí significa:** un módulo nuevo usa lo existente sin copiarlo ni modificarlo.

- Las fórmulas y constantes de `shared/` (fechas, plurales, formatos) y los tokens de estilo se usan
  desde cualquier módulo sin tocarlos.
- Las presentaciones guiadas por datos se extienden agregando una fila: un mapa
  `Record<Estado, Presentacion>` en vez de una cadena de `if` repartida en varias vistas.
- Las clases base (`PaginaCatalogoBase`, `DialogoEnvioBase`) se extienden para una pantalla nueva del
  mismo tipo.

**Hoy lo incumplen:** las 6 repeticiones de lógica de fechas y textos, y los 14 plurales, del
catálogo de pendientes.

**Se verifica con:** el inventario (`inventario.sh`) y el catálogo de lo compartido.

### L — Sustitución de Liskov

**Aquí significa:** una clase hija se puede usar donde se espera su base sin sorpresas. No cambia el
sentido de un método heredado ni deja de llamar a lo que la base espera.

- Las cuatro clases base del proyecto: `RecursoCatalogoApi`, `PaginaCatalogoBase`,
  `PaginaAccionSobreIngreso` y `DialogoEnvioBase`.
- Un diálogo hijo de `DialogoEnvioBase` siempre se cierra con el resultado que devolvió `guardar`, y
  muestra el error del servidor igual que los demás.

**Se verifica con:** pruebas por cada hija que ejercitan el comportamiento heredado (enviar, error,
cerrar), no solo lo propio.

### I — Segregación de interfaces

**Aquí significa:** nadie depende de lo que no usa.

- Un componente de `ui/` recibe solo los datos que dibuja, no el objeto entero del detalle.
- Las funciones compartidas piden lo mínimo: `textoRegistro(evento: Pick<Evento, 'entidad' |
  'referencia' | 'id_entidad'>)`.
- Hay un servicio por módulo y no un `apiService` para todo, como en el carrito del curso.
- Los servicios falsos de las pruebas declaran solo los métodos que la prueba usa.

**Se verifica con:** la revisión de `input()` en cada componente de `ui/` durante su etapa.

### D — Inversión de dependencias

**Aquí significa:** el código depende de lo que se le entrega (con `inject`, un token o un
parámetro), no de detalles que fija por su cuenta. Así se puede probar y reemplazar.

| Hoy se hace bien | Hoy lo incumple | Cómo queda |
|---|---|---|
| `API_URL` es un token: el servicio no conoce el entorno | `shared/formularios/envio-formulario.ts` importa de `@core/errores` (`shared` depende de `core`) | La normalización de errores que usa `shared` vive en `shared/` o se recibe como parámetro |
| `RELOJ` es un token: la sesión no llama a `Date.now()` | Las páginas usan `new Date()` para saber qué día es hoy | Las fórmulas reciben la hora (`obtenerFechaDeHoyEnLima(ahoraMs)`) y la página la toma de `RELOJ` |
| `DialogoEnvioBase` recibe `guardar` de la página: el diálogo no conoce servicios | `tabla-lotes` (de `ui/`) depende de `Router` | La tabla emite `abrirLote`; la página navega |
| Los interceptores se registran en `app.config.ts` | — | — |

**Se verifica con:** lint (`no-restricted-imports` de `HttpClient` fuera de `data-access/`, y
`import/no-restricted-paths` de `shared` hacia `core`, que se agrega en R1) y las pruebas, que
reemplazan servicios y reloj.

---

## 2. Patrones que el proyecto usa y se conservan

| Patrón | Dónde | Para qué sirve aquí |
|---|---|---|
| Puerta de enlace (*gateway*) por módulo | `features/*/data-access/*-api.service.ts` | Un solo lugar por módulo que conoce las direcciones del servidor |
| Contenedor y presentación | `pages/` (contenedor) y `ui/` (presentación) | La presentación se prueba con entradas y salidas, sin servidor |
| Método plantilla (*template method*) | Las cuatro clases base | Evita tres o más copias del mismo flujo (catálogos, acciones sobre un ingreso, diálogos que envían) |
| Cadena de responsabilidad | `autenticacionInterceptor` → `erroresInterceptor` | Cada pedido pasa por la sesión y por la normalización de errores |
| Estrategia (*strategy*) | `TituloPaginaStrategy`, `PaginadorIntl`, `permisoGuard(permiso)` | Se cambia un comportamiento de Angular sin tocar Angular |
| Adaptador | `traductor-error.ts`, `DescargaService`, `TicketImagen` | Traduce las formas del servidor (errores en `Blob`, imágenes) a lo que la vista usa |
| Observador | `signal` y `computed` | La vista se redibuja sola cuando cambia un dato |
| Directiva estructural | `*siPuede` | Muestra u oculta según la matriz de permisos (el servidor también rechaza) |
| Funciones fábrica | `crearListadoPaginado`, `crearParametros` | Crean objetos ya configurados sin repetir el armado |
| Inyección por token | `API_URL`, `RELOJ` | Dependencias reemplazables en pruebas y entornos |

## 3. Patrones que se adoptan en el refactor

| Patrón | Dónde | Por qué |
|---|---|---|
| Núcleo funcional, cáscara delgada | Las fórmulas van como funciones puras en `shared/utils/` y `domain/`; los componentes solo las llaman | Lo que se prueba sin Angular es lo más fácil de leer y de verificar |
| «El último pedido gana» | `PedidoAlServidor` en `shared/` (etapa R3), que cancela el pedido anterior | Corrige la carrera de 7 páginas sin copiar la cancelación en cada una |
| Máquina de estados explícita | `registro-ingreso.store.ts`: los pasos y las transiciones permitidas, escritos como tabla | El flujo crítico (FB3) se lee y se prueba transición por transición |
| Tokens de diseño | `src/styles/` (etapa R2): colores, escala de letra, espacios, radios y puntos de corte | Una sola fuente para cada decisión visual: la maqueta |
| Trinquete (*ratchet*) de calidad | Las reglas nuevas de lint son error en las carpetas ya refactorizadas | Lo que ya se refactorizó no puede volver a empeorar |

## 4. Lo que no se usa, y por qué

| No se usa | Por qué |
|---|---|
| NgRx u otro estado global | D-F01: el único estado global es la sesión. Los signals por página bastan |
| Herencia de más de un nivel, o *mixins* | Se vuelve imposible saber de dónde viene un método. Se prefiere componer: funciones y componentes pequeños |
| Un servicio para todo | Rompe la segregación de interfaces y la responsabilidad única |
| `::ng-deep` y `!important` | Rompen el encapsulamiento y el orden de los estilos. Lo global va en `src/styles/` |
| Abstracciones por adelantado | Algo se extrae a `shared/` cuando lo necesita un segundo lugar, no antes |
| Repositorio en el cliente | El repositorio es del backend. El servicio del cliente solo es la puerta de enlace |
