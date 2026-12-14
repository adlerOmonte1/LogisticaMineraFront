# Defectos que el refactor puede introducir

Catálogo de lo que puede salir mal al refactorizar el frontend, y cómo se evita. La meta es
refactorizar **una sola vez**: si un defecto de esta lista pasa sin que lo note una prueba, el
módulo hay que volver a abrirlo.

Al cerrar cada etapa, revisa las secciones que tocan lo que cambiaste. La columna «Se detecta con»
dice qué lo atrapa: si es «recorrido», alguien tiene que mirarlo en el navegador, porque ninguna
prueba automática lo ve.

| Sección | Revísala si la etapa… |
|---|---|
| A. Renombres y estructura | Cambió nombres o movió código |
| B. Fechas, números y textos | Tocó fechas, horas, decimales, plurales o mensajes |
| C. Asincronía y estado | Cambió cómo se piden los datos, `effect`, el store o la sesión |
| D. Plantillas y estilos | Separó archivos o pasó estilos a los tokens |
| E. Vistas, responsivo y accesibilidad | Cambió cómo se ve una pantalla |
| F. Reglas del dominio y de la tesis | Tocó formularios, permisos, rutas o el registro |
| G. Entorno e integración | Siempre |
| H. Proceso y Git | Siempre |

---

## A. Renombres y estructura

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-01 | Una llamada queda con el nombre viejo | Se renombra un método y falta una plantilla, una prueba o un `createSpyObj` | Renombrar todo en el mismo commit y buscar el nombre viejo con `grep` | Compilador (`strictTemplates` está activo) y pruebas |
| RD-02 | Una página deja de recibir el id de la ruta | Se renombra un `input()` ligado a la ruta (`id` ↔ `:id`): con `withComponentInputBinding` llega `undefined` sin error de compilación | No renombrar entradas de ruta, o cambiar la ruta y la entrada juntas | Prueba de la página con la ruta real y recorrido |
| RD-03 | Se rompe el contrato con el servidor | Se renombra una propiedad de `models/` (`dias_con_llegadas`) | Los modelos no se renombran: son espejo del servidor | Pruebas de servicio con `HttpTestingController` y recorrido con backend |
| RD-04 | Una prueba deja de encontrar un elemento | Se quita o renombra un `data-prueba` que una prueba usa | Quitar solo los que `grep` confirma sin uso | Pruebas |
| RD-05 | El build falla o carga otro archivo | Se escribe mal `templateUrl` o `styleUrl` al separar | Separar con el mismo nombre base del `.ts` | `npx ng build` |
| RD-06 | Dependencia circular o en dirección prohibida | Lo llevado a `shared/` importa de un feature o de `core/` | `shared/` solo importa de `shared/` y `models/` | Lint (`import/no-restricted-paths`) |
| RD-07 | Una clase hija rompe el contrato de su base | Se cambia la firma de `guardar`, `pedir` u otro método abstracto de una clase base | Cambiar la base y todas las hijas en el mismo commit | Pruebas de cada hija |

## B. Fechas, números y textos

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-08 | Una fecha se muestra un día antes | `new Date('2026-12-09')` es medianoche UTC, que en Lima todavía es el día 8 | Las fechas `AAAA-MM-DD` se leen del texto; para mostrar, `fechaLima` | Pruebas con el día 1, el último día del mes y las 00:30 y 23:30 de Lima |
| RD-09 | «Hoy» o «el mes en curso» salen adelantados | Se usa la hora UTC o la del teléfono: a las 19:00 de Lima ya es mañana en UTC | `obtenerFechaDeHoyEnLima(reloj)` con el `RELOJ` inyectado | Pruebas con el reloj fijo en el 31/12 a las 23:30 de Lima |
| RD-10 | Una prueba falla solo en el cambio de mes | La prueba calcula el mes real con `new Date()` | Las pruebas fijan el `RELOJ` | CI repetible |
| RD-11 | Cambia el redondeo de toneladas | Un decimal pasa a `number` y vuelve a texto (`'13.2'` en vez de `'13.20'`, o `0.1 + 0.2`) | Decimales como texto (D-F17), aritmética con `aCentesimas` | Pruebas con valores límite |
| RD-12 | Cambia un texto visible al centralizarlo | La fórmula compartida conjuga distinto que la copia que reemplaza | Comparar el texto exacto antes y después | Pruebas de texto exacto |
| RD-13 | Se reescribe un mensaje del servidor (D-08) | Al «mejorar» una vista se envuelve o traduce `error.mensaje` | Los mensajes del servidor se muestran literales | Pruebas que comparan el literal y `grep` de textos de error escritos en el cliente |

## C. Asincronía y estado

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-14 | Una respuesta lenta pisa a una nueva | Dos pedidos seguidos sin cancelar el primero (hoy pasa en 7 páginas) | Patrón con cancelación (Regla 6 de `codigo-legible`) | Prueba con un `Subject` que responde tarde |
| RD-15 | La página no recarga al cambiar el id sin salir | Se quita un `effect` que reaccionaba al `input()` de la ruta | Patrón de datos según una entrada de ruta: `ngOnChanges` con cancelación | Prueba que cambia el id dos veces con `setInput` |
| RD-16 | Se pide dos veces al abrir | `ngOnInit` y `ngOnChanges` piden los dos | Un solo punto de pedido por pantalla | `toHaveBeenCalledTimes(1)` |
| RD-17 | La barra de carga no se apaga | Un camino (error o cancelación) no hace `set(false)` | Apagar la carga en `next` y en `error`; un pedido nuevo vuelve a encenderla | Pruebas del camino de error |
| RD-18 | La vista no se redibuja | Con `OnPush` y signals, se muta un arreglo u objeto en lugar de reemplazarlo | `signal.set([...lista, nuevo])` o `update` con copia | Prueba del DOM tras el cambio |
| RD-19 | Un pedido sigue vivo después de cerrar la pantalla | Falta cancelar en `ngOnDestroy` | `cancelarPedidoEnCurso()` en `ngOnDestroy`, o `DestroyRef` en las ayudas | Prueba con `fixture.destroy()` y `Subject.observed` |
| RD-20 | Queda visible el error del intento anterior | No se limpia el error al pedir de nuevo | `errorDelServidor.set(null)` al empezar cada pedido | Prueba de reintento |
| RD-21 | Se pierde el borrador del registro (D-F15) | Cambia la forma del borrador, `NOMBRE_BD` o `VERSION_BD` de IndexedDB | No cambiar la forma guardada sin una migración de versión | Pruebas de `borrador-local` y recorrido en modo avión |
| RD-22 | Se duplica o se pierde la renovación de sesión | Se reordena el interceptor o la política de renovación (D-F20) | El refactor de `core/sesion` no cambia la política: solo nombres y forma | Pruebas existentes: cinco 401 producen un solo refresh |

## D. Plantillas y estilos

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-23 | Un estilo afecta a otras pantallas | Un estilo propio pasa a global, o una clase global choca con una local | Global solo para las clases del sistema visual. Lo propio, en el `.scss` del componente (encapsulado) | Capturas antes y después de las pantallas vecinas |
| RD-24 | Cambian los tamaños al pasar a tokens | `13.5px` pasa a `14px` o `rem` cambia con la letra base | Usar la escala de la maqueta y revisar cada reemplazo | Capturas a 360, 768 y 1280 px |
| RD-25 | Crece el CSS de cada componente o el bundle inicial | Un parcial con `@use` emite CSS en cada componente que lo importa | Los parciales de tokens solo declaran variables y mixins | `npx ng build` con presupuestos (CI) |
| RD-26 | Sin internet no cargan la fuente ni los íconos | Las fuentes y los Material Icons vienen de Google Fonts (CDN) | Alojar las fuentes en el proyecto (decisión DR-2) | Recorrido con `fonts.googleapis.com` bloqueado |
| RD-27 | Campos de menos de 44 px en teléfono (RNF-M01-05) | Se cambia la densidad o la tipografía del tema de Material | Probar el tema en un teléfono de 360 px | Medición en DevTools |
| RD-28 | Dos sistemas para el mismo control | Conviven `mat-form-field` y `.entrada` nativa para campos parecidos | Un sistema por tipo de control, decidido en la etapa R2 | Revisión del inventario de estilos |

## E. Vistas, responsivo y accesibilidad

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-29 | El diseño se mueve en tableta | Unificar 10 puntos de corte en 3 cambia qué regla aplica entre 600 y 760 px | Revisar cada `@media` reemplazado | Capturas a 600, 760, 1100 y 1180 px |
| RD-30 | Desplazamiento horizontal en teléfono | Una tabla nueva o modificada no pasa a tarjetas | Usar la clase global de tabla (tarjetas en teléfono) | Recorrido a 360 px de cada listado |
| RD-31 | Contraste insuficiente | Un token mal aplicado deja texto gris claro sobre blanco | Solo los colores de texto de la maqueta (`--label`, `--label-2`, `--label-3`) | Inspector de contraste (AA) |
| RD-32 | Se pierde el foco | Al rehacer un diálogo o el panel lateral el foco no entra ni vuelve | Usar `MatDialog` y el panel existente, sin reemplazos caseros | Recorrido con teclado |
| RD-33 | Información solo por color (RNF-M07-11) | Un estado queda con color y sin ícono o texto | Insignias con ícono y texto | Pruebas de insignias y revisión visual |
| RD-34 | Se pierde un `aria-*` | Se copia parcialmente la plantilla al separarla | Mover la plantilla entera, sin retocarla en el mismo commit | Pruebas de `aria-label` y diff del `.html` |

## F. Reglas del dominio y de la tesis

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-35 | Lo que asigna el servidor se vuelve editable o se envía (D-01, D-02) | Al rehacer un formulario se agrega el código, una marca de tiempo, la tara o el neto | Esos campos se muestran como texto | Pruebas del cuerpo enviado |
| RD-36 | Un rol ve una acción que no puede hacer | Se quita `*siPuede` o el `permisoGuard` al rehacer una vista | Conservar los permisos de la vista | Pruebas por rol y recorrido con las tres cuentas |
| RD-37 | Fallan los enlaces del servidor (D-F13) | Se renombra una ruta que el servidor fabrica en avisos e inicio | Las rutas no se tocan | Pruebas de rutas y recorrido de avisos |
| RD-38 | El registro necesita más toques (I1, I2, I3) | Se agrega un paso o un clic en la captura o la revisión | El flujo del registro no cambia; solo su código | Contar los toques del guion T01 y T02 antes y después |
| RD-39 | Una validación del cliente bloquea un envío (D-08) | Al «mejorar» un formulario se exige algo que solo debe validar el servidor | Las validaciones del cliente son ayuda, no bloqueo de reglas de negocio | Revisión del diff y prueba de envío |

## G. Entorno e integración

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-40 | Pasa en local y falla en el CI | Node 24 en la máquina y Node 20 en el CI (`.nvmrc`) | El CI es la referencia: no se fusiona con el CI en rojo. Node 20 en la máquina es opcional | CI |
| RD-41 | El recorrido se hace contra otro contrato | El backend local está en otra rama (hoy `feature/M08-consolidacion`) | Backend en `main` o `staging`, con su commit anotado | Recorrido |
| RD-42 | Falla el build de preproducción | Cambio en `environments/` o en `fileReplacements` | No tocar los entornos sin decisión | `npx ng build --configuration preproduction` (CI) |
| RD-43 | Un recorrido no se puede repetir | La base del backend quedó con datos de otra prueba | `flush` y `cargar_datos_prueba` antes de cada recorrido | Recorrido |
| RD-44 | Pruebas lentas o intermitentes | Temporizadores reales (búsqueda con espera, renovación, avisos) | `fakeAsync` o el `RELOJ` inyectado | CI repetido |

## H. Proceso y Git

| ID | Qué puede fallar | Cómo pasaría | Prevención | Se detecta con |
|---|---|---|---|---|
| RD-45 | Conflictos difíciles de resolver | El PR #48 sigue abierto, o una rama de etapa vive mucho | Resolver DR-1 en R0. Una etapa por vez, ramas cortas desde `staging` | `git merge` |
| RD-46 | Un commit no se puede revisar ni revertir por partes | Se mezclan cambios mecánicos, visuales y de comportamiento | Secuencia de commits por tipo (plan, sección «Commits de una etapa») | Revisión del PR |
| RD-47 | Documentos y skills otra vez desactualizados | Se cambia el código sin actualizar `pantallas.md`, `decisiones.md` o el catálogo | Cada etapa actualiza sus documentos en su último commit | `scripts/validar_docs.py` (ampliado en R1 para revisar rutas) |
| RD-48 | Baja la cobertura o la cantidad de pruebas | Se borran pruebas por «obsoletas» | Línea base al empezar; nunca menos pruebas | `npm run test:ci` (mínimo 80 %) |
| RD-49 | Una etiqueta marca algo que no está en `main` | Se etiqueta una rama sin fusionar (pasó con `v1.0.0`) | Etiquetas solo en `main`, después de la puerta | `git merge-base --is-ancestor` |
