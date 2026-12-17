# Decisiones de implementación del frontend

**Documento:** propio de este repositorio, formato ADR-lite.
**No duplica:** `decisiones_diseno.md` del backend (decisiones D-01 a D-28) ni `decisiones_reformulacion.md` (DR-01 a DR-31). Estas son decisiones de **cómo se construye el cliente**, más finas de grano, que alguien podría cuestionar razonablemente en sustentación o en una revisión de código. Cada una tiene fecha, alternativas descartadas y la razón concreta — no la preferencia.

Numeración propia: **D-F01** en adelante (`F` de frontend), para no confundirlas con las D-nn del backend.

---

## D-F01. Estado con signals, sin NgRx

**Fecha:** 2026-09 (esqueleto inicial)
**Alternativas descartadas:** NgRx, NgXs, un servicio de estado global hecho a mano.

Nueve módulos, siete features, un equipo reducido. NgRx aporta trazabilidad de acciones y time-travel debugging, que rinden en equipos grandes con estado compartido complejo entre muchas pantallas. Aquí cada página tiene su propio estado local (una lista, un formulario, un contador de pendientes) y casi nada se comparte entre features — de hecho, un feature no debe importar de otro (ver `frontend-feature-nuevo`).

Una infraestructura de estado global sin un caso real que la necesite es peor que no tenerla: en sustentación, "¿por qué NgRx?" sin una razón de dominio se defiende mal. Signals por página cubre el caso con menos código y menos conceptos que enseñar.

**Se revisa si:** aparece un estado que de verdad cruza tres o más features (por ejemplo, un contador de notificaciones global visible en toda la app). Hasta entonces, un signal en `core/services/` para ese caso puntual basta; no justifica una librería.

**Actualización (2026-12-12):** `core/services/` nunca se usó; los servicios del núcleo viven en una
carpeta por tema (`core/sesion/`, `core/consulta/`, `core/notificacion/`…). Un estado global nuevo iría
en la carpeta de su tema.

## D-F02. Refresh token en `localStorage`, access token en memoria

**Fecha:** 2026-09
**Alternativa descartada:** cookies `HttpOnly`.

Documentado también en la skill `frontend-http-sesion`, pero merece registro aparte porque es la decisión de seguridad más discutible del proyecto y quien la audite debe encontrarla con su razón, no deducirla.

Una cookie `HttpOnly` es más segura contra XSS porque JavaScript no puede leerla. No se usó porque exige que backend y frontend compartan dominio (o se configure `SameSite`/CORS con credenciales de forma cuidadosa), y este proyecto desplegó backend y frontend en **repositorios y dominios separados** por decisión explícita (D-11 del backend). Forzar cookies aquí habría significado o bien un dominio compartido —contradiciendo esa decisión— o una configuración CORS con `credentials: true` que en la práctica es tan frágil como el propio `localStorage`.

*Revisión 2026-11-03:* la razón original incluía abrir la aplicación sin red con la sesión viva, que ya no es un requisito (DR-01). La decisión se mantiene por la separación de dominios. Como no hay endpoint «yo» en el backend, junto al `refresh` se guarda el usuario que devuelve el login (`id`, `username`, `nombre_completo`, `rol`, `debe_cambiar_clave`), para reconstruir el menú al recargar sin pedir otro login.

*Revisión 2026-11-03 (D-F20):* el `access` también se guarda en `localStorage`. Ver D-F20.

**Mitigación aceptada:** vida corta del access token (30 min, configurable en el backend vía `JWT_ACCESS_MINUTES`), y ningún uso de `[innerHTML]` con datos no saneados del servidor en ningún componente. Es una superficie de riesgo conocida y limitada, no una omisión.

**Se revisa si:** backend y frontend alguna vez comparten dominio (por ejemplo, el frontend servido desde el mismo host que la API mediante un reverse proxy). En ese escenario, cookies `HttpOnly` pasan a ser la opción estrictamente mejor y sin el costo de configuración actual.

## D-F03. Angular Material como única librería de componentes

**Fecha:** 2026-09
**Alternativas descartadas:** PrimeNG, componentes hechos a mano con solo CSS.

Mezclar dos librerías de componentes (p. ej. Material para tablas y PrimeNG para un date-picker que Material no trae bien) duplica el peso del bundle inicial — cada librería trae su propio sistema de theming y sus propias dependencias de CDK/utilidades. El presupuesto de bundle está fijado en 500 kB de aviso / 1 MB de error precisamente porque el sistema debe cargar en un teléfono con conectividad intermitente en planta (ver `entorno.md` §5).

Si un componente que Material no cubre bien aparece (por ejemplo, un selector de fecha con reglas de negocio específicas), la solución es construirlo a mano sobre primitivas HTML + CDK de Angular Material (que ya está instalado), no traer una segunda librería completa por un solo widget.

**Se revisa si:** aparece una necesidad de UI que Angular Material genuinamente no puede resolver ni extender razonablemente (poco probable dado el alcance de 27 historias, ninguna de las cuales pide un dashboard con gráficos).

## D-F04. Sin librería de gráficos

**Fecha:** 2026-09

Ninguna de las historias de usuario documentadas pide un dashboard o una visualización de series de tiempo. Instalar `ngx-charts`, Chart.js o similar "por si acaso" es peso muerto en el bundle que nunca se usa, y una superficie más que mantener actualizada.

*Revisión 2026-11-03:* las dos visualizaciones del alcance vigente —las toneladas de los últimos siete días del inicio (HU-M07-04) y el calendario de llegadas (HU-M07-03)— se resuelven con barras y una cuadrícula en CSS, con la cifra siempre escrita como texto (RNF-M07-11). No justifican una librería.

**Se revisa si:** una historia futura (o un cambio de alcance aprobado) pide explícitamente un gráfico. En ese momento se evalúa la librería más liviana que cubra ese caso puntual, no una general.

## D-F05. Sin SSR (Server-Side Rendering)

**Fecha:** 2026-09 (`--ssr=false` al generar el proyecto)

SSR resuelve el tiempo de primera pintura y la indexación por buscadores, y exige un servidor Node en cada petición. El sistema no tiene páginas públicas —todo está detrás del inicio de sesión— y se despliega como estáticos separados de la API (D-11 del backend), así que SSR añadiría un proceso más que operar sin resolver ningún problema que el proyecto tenga.

*Revisión 2026-11-03:* la razón original citaba la captura sin conexión de M07, que salió del alcance con la reformulación (DR-01). La decisión se mantiene por la razón de arriba.

**Se revisa si:** el alcance de la tesis cambiara para incluir una vitrina pública indexable por buscadores, cosa que no está en ninguna historia actual.

## D-F06. Sin monorepo (Nx u otra herramienta)

**Fecha:** 2026-09

Un monorepo con librerías compartidas rinde cuando hay varias aplicaciones (por ejemplo, una app de escritorio y una web) o varios equipos trabajando en paralelo sobre código compartido. Aquí hay una sola aplicación y un desarrollador. La estructura de `frontend/` con `core/`, `shared/` y `features/` ya resuelve la separación de responsabilidades sin la complejidad de configuración adicional (build targets, cache distribuido) que Nx introduce.

**Se revisa si:** el proyecto creciera para incluir una segunda aplicación real (por ejemplo, un panel administrativo separado de la app de planta) que comparta un volumen significativo de código con esta.

---

# Decisiones de la realineación con el backend terminado (2026-11-03)

Tomadas al formular [`plan-implementacion.md`](plan-implementacion.md), cuando el backend cerró F0 a
F7 y se comprobó que el esqueleto del frontend respondía al alcance anterior de la tesis.

## D-F07. Sin PWA ni service worker

**Fecha:** 2026-11-03 · **Fase:** FB0
**Alternativa descartada:** conservar `@angular/pwa` «por si acaso».

La captura sin conexión con cola de sincronización salió del alcance (DR-01; marco de tesis §10:
«operación sin señal de red, salvo la conservación del borrador»), y la guía del frontend del
backend dice expresamente que no se agrega `@angular/pwa`. Un service worker que nadie necesita no
es inocuo: cachea `index.html` y los bundles, y en planta provoca que un teléfono siga ejecutando una
versión vieja después de un despliegue, que es exactamente el cambio no controlado que ARQ-02 §7
quiere evitar durante la operación.

Se retiran `provideServiceWorker`, `ngsw-config.json`, `manifest.webmanifest`, la opción
`serviceWorker` de `angular.json` y la dependencia `@angular/service-worker`.

**Se revisa si:** el alcance vuelve a incluir operación sin señal.

## D-F08. Estructura de `features/` de la guía del backend

**Fecha:** 2026-11-03 · **Fase:** FB0

Siete features: `auth` (M01), `catalogo` (M02), `ingresos` (M03 con M04 y M05), `trazabilidad`
(M06), `consulta` (M07), `consolidacion` (M08) y `auditoria` (M09), según
`GUIA_FRONTEND_ANGULAR.md` §3. M04 y M05 no tienen feature: sus pantallas son parte del mismo flujo
de registro, y separarlas obligaría a M03 a orquestar tres pantallas para una operación que el
usuario percibe como una.

El **detalle del ingreso** vive en `consulta` porque el listado y el detalle son de M07 (D-19 del
backend) y su endpoint compone todos los bloques en una sola respuesta (RNF-M07-02). Las acciones
que modifican el ingreso (corregir, revertir, anular) son páginas de `ingresos` a las que el detalle
navega: así ningún feature importa a otro.

## D-F09. Modelos escritos a mano; esquema del backend completado

**Fecha:** 2026-11-03 · **Fase:** FB0 (paso 0.14, cambio en el backend)
**Alternativas descartadas:** generar el cliente desde el OpenAPI (`openapi-generator`,
`ng-openapi-gen`); escribir los modelos sin tocar el esquema.

El esquema actual declara `object` en todas las `APIView` de M06, M07 y M08, y el cuerpo de las
acciones de `ingresos/` y `lotes/` como el serializer del recurso, no el real. Un cliente generado
desde ahí estaría lleno de `any` y nombres como `Estado76bEnum`. Los modelos se escriben a mano,
espejo de [`contrato-api.md`](contrato-api.md), que es su fuente.

Aun así el esquema es el contrato entre repositorios (guía del frontend, §7), y uno incompleto deja
que un cambio de serializer se descubra en la pantalla. Por eso, en FB0, el backend recibe un cambio
sin lógica: `@extend_schema` con serializers de documentación en esas vistas, la extensión de esquema
para `AutenticacionJWT` y `ENUM_NAME_OVERRIDES`.

**Se revisa si:** el esquema queda completo y estable; entonces puede generarse al menos la capa de
modelos y compararse con la escrita a mano.

## D-F10. La documentación del backend se lee desde el repositorio vecino

**Fecha:** 2026-11-03

Los dos repositorios se clonan lado a lado (`TesisConsmin/LogisticaMinera` y
`TesisConsmin/LogisticaMineraFront`). Las skills y los documentos de este repositorio citan la
documentación del backend con la ruta relativa `../LogisticaMinera/docs/…` y nunca la copian (D-11
del backend: dos copias de una historia divergen).

## D-F11. Pruebas unitarias y revisión manual guiada; sin e2e automatizados

**Fecha:** 2026-11-03
**Alternativas descartadas:** Cypress, Playwright.

Las reglas viven en el servidor y ya tienen 524 pruebas y 858 aserciones de contrato. Lo que el
cliente añade es presentación y flujo. Se prueban con Karma y Jasmine (ya instalados) los servicios
de `data-access/` con `HttpTestingController`, los interceptores y los componentes de `ui/` con
lógica. Los criterios de interfaz y los flujos se verifican con el guion de revisión de cada fase,
que el supervisor ejecuta en la puerta.

Un juego e2e costaría mantener datos sembrados, selectores y un navegador en CI, para cubrir sobre
todo lo que ya cubren Postman y la revisión guiada.

**Se revisa si:** la regresión manual de FB8 encuentra defectos que una prueba e2e habría
detectado antes, o el sistema sigue evolucionando después de la tesis.

## D-F12. Se construye contra la rama del backend con F3 a F7

**Fecha:** 2026-11-03

El código de F3 a F7 está en `feature/M03-registro-ingresos`, sin commit a la fecha. El frontend se
construye contra esa rama, y cada fila de la bitácora anota el commit del backend contra el que se
revisó la puerta. Antes de FB3 se pide al backend el commit y el PR de esas fases (riesgo R1).

## D-F13. Las rutas del cliente son las que fabrica el servidor

**Fecha:** 2026-11-03

El inicio y los avisos de M07 devuelven enlaces del cliente (`/ingresos/destares`,
`/consulta/calendario`, `/consulta/ingresos/{id}`, `/lotes`, `/lotes/{id}`, `/lotes/{id}/cerrar`,
`/consolidacion`) y deciden por rol si los devuelven (HU-M07-04 CA11). El enrutador usa exactamente
esas rutas; donde la maqueta usaba otras (`#/destare`, `#/altas`), gana el servidor. Renombrar una
ruta del cliente sin cambiar el backend rompe un aviso en silencio.

## D-F14. La imagen del ticket se carga como `Blob` autenticado

**Fecha:** 2026-11-03

La imagen solo se entrega con sesión (RNF-M03-11, RNF-M07-05) y un `<img src>` no envía la cabecera
`Authorization`. `shared/components/visor-imagen-protegida` la pide con `HttpClient`
(`responseType: 'blob'`), la muestra con `URL.createObjectURL` y revoca la URL al destruirse. Lo
mismo para las descargas del listado y del consolidado, cuyo error llega como JSON dentro del `Blob`
y se traduce al cuerpo uniforme.

**Actualización (2026-12-12):** la pieza quedó dividida en dos. `TicketImagen`
(`features/consulta/data-access/ticket-imagen.ts`) descarga el `Blob` con sesión y crea y revoca la
URL; `shared/components/visor-imagen` solo la muestra y la amplía. El nombre `visor-imagen-protegida`
ya no existe.

Descartado: un token en la URL de la imagen (queda en historiales y registros del servidor) o pedir
al backend una ruta pública firmada (contradice RNF-M03-11 tal como está escrito).

## D-F15. El borrador del registro vive en IndexedDB

**Fecha:** 2026-11-03 · **Fase:** FB3
**Alternativa descartada:** `localStorage`, como sugiere el boceto de la guía del frontend §5.3.

RNF-M03-05 exige conservar **la imagen y los campos editados** y reanudar sin volver a fotografiar.
`localStorage` solo guarda texto: la imagen tendría que ir en base64 (un tercio más pesada) dentro de
un límite de unos 5 MB por origen, compartido con la sesión. IndexedDB guarda el `Blob` de la imagen
reducida tal cual y no tiene ese límite práctico. Se usa con `idb` (ya instalado, ~1 kB).

El borrador guarda: la imagen reducida (solo hasta que el servidor devuelve el token, porque desde
entonces la imagen ya está en el servidor dentro del borrador firmado, D-25), el token, la respuesta
del borrador, los campos editados, las justificaciones, el paso y el momento. Se descarta al
confirmar, al recibir el 409 de borrador ya registrado, y al cerrar sesión si pertenece a otro
usuario. Nunca se reenvía solo: el usuario confirma (guía §5.3).

## D-F16. Catálogos en memoria durante la sesión

**Fecha:** 2026-11-03 · **Fase:** FB2

RNF-M02-02 pide conservar los catálogos en el cliente y recargarlos solo al detectar un cambio. El
backend no ofrece un indicador de cambio, así que el servicio de cada catálogo guarda la lista
completa en un `signal` y la invalida: en cada escritura propia, al volver a la pantalla del catálogo
y con el botón «Actualizar». Un tipo de mineral creado por otro usuario aparece, a más tardar, al
recargar la página. Es suficiente para un catálogo que cambia pocas veces al mes.

## D-F17. Decimales como cadena y fechas en la zona de Lima

**Fecha:** 2026-11-03

Las toneladas llegan como cadena (`"12.50"`) y así se tipan en `models/`: convertirlas a `number` al
recibirlas introduce errores de coma flotante en sumas que el servidor ya hace exactas. El cliente
solo convierte para mostrar (pipe `toneladas`) o para una vista previa que no se envía (la suma de
fracciones al dividir). Se envían como cadena con punto decimal.

Las fechas se muestran siempre en `America/Lima` con el formato de la maqueta (`dd/mm/aaaa hh:mm`),
sin depender de la zona horaria del teléfono.

## D-F18. Tema de Material con los tokens de la maqueta

**Fecha:** 2026-11-03 · **Fase:** FB0

La maqueta define su identidad con variables CSS (fuente Barlow; `--gold` y `--accent` como color de
acción; `--sidebar` oscuro; `--green`, `--orange`, `--red`, `--blue` para los estados). El tema de
Angular Material se construye con esa paleta y las variables se copian a `styles.scss` para lo que
Material no cubre (insignias de estado, marca sin respaldo, calendario). Barlow se carga desde Google
Fonts con `display=swap`, solo los pesos 400, 500, 600 y 700.

## D-F19. Revalidación solo al confirmar

**Fecha:** 2026-11-03 · **Fase:** FB3

El backend valida V1 a V5 al crear el borrador y al confirmar; no ofrece un endpoint para revalidar
mientras el usuario corrige. Inventar uno, o replicar las cinco reglas en el cliente, contradice D-08
del backend. La revisión muestra las inconsistencias de la propuesta; cuando el usuario cambia un
dato señalado, la alerta se marca «por revalidar» y se resuelve con la respuesta de la confirmación.
El cliente solo **anticipa** V2 (tara ≥ bruto) y V5 (fecha posterior a hoy) como ayuda visual, porque
tiene a mano todos sus datos, y nunca bloquea por ellas.

**Se revisa si:** la revisión de FB3 muestra que el usuario confirma varias veces seguidas para
descubrir inconsistencias; entonces se pide al backend una revalidación del borrador.

---

# Decisiones de la construcción de FB0 a FB2 (2026-11-03)

## D-F20. El `access` es la ventana de inactividad: se renueva por actividad, nunca ante un 401

**Fecha:** 2026-11-03 · **Fase:** FB0
**Alternativa descartada:** el patrón habitual de «ante un 401, pedir un refresh y reintentar».

`backend/apps/accounts/autenticacion.py` usa la vida del `access` (`JWT_ACCESS_MINUTES`) como la
ventana de inactividad de HU-M01-01 CA06: un token vencido responde 401 `SESION_EXPIRADA` con el
mensaje literal «Su sesión ha expirado. Ingrese nuevamente». Si el cliente renovara ante ese 401,
con un `refresh` de siete días la sesión nunca expiraría y el criterio no se cumpliría.

Por eso el cliente renueva **antes** de que venza y **solo** si el usuario trabajó en los últimos
cinco minutos (`core/sesion/politica-renovacion.ts`, una función pura con sus pruebas). Lo revisa
el interceptor antes de cada petición y un temporizador cada minuto, para quien llena un formulario
largo sin hacer peticiones. Varias peticiones comparten una sola renovación. La actividad son los
eventos `pointerdown`, `keydown` y `touchstart` del documento.

Consecuencia sobre D-F02: el `access` también se guarda en `localStorage`. Si solo viviera en
memoria, al recargar no habría token que enviar y el servidor respondería «Credenciales inválidas
o ausentes» en lugar del mensaje de sesión expirada. No aumenta la superficie de riesgo: el
`refresh`, más poderoso, ya estaba ahí.

Verificado contra el backend: con la pestaña inactiva más de 30 minutos, la siguiente acción llevó
al inicio de sesión con el mensaje literal.

## D-F21. Material se configura en las rutas diferidas; el snackbar se carga en diferido

**Fecha:** 2026-11-03 · **Fase:** FB0

Con los tokens de Material en `app.config.ts` y el interceptor de errores dependiendo del snackbar,
el bundle inicial medía 826 kB (presupuesto: aviso a 500 kB). Importar
`MAT_FORM_FIELD_DEFAULT_OPTIONS` o `MatPaginatorIntl` desde el arranque arrastra form-field, select
y paginator a un trozo compartido que pasa a ser inicial.

- `core/layout/provide-interfaz.ts` declara esos tokens en las rutas diferidas (`login.routes.ts`
  y `rutas-con-sesion.routes.ts`). `DialogosService` se vuelve a proveer ahí y abre los diálogos con
  ese inyector, para que sus campos tengan la misma apariencia.
- `NotificacionService` importa el snackbar con `import()` la primera vez que se usa.
- El armazón y el inicio de sesión se cargan en diferido; el arranque solo trae los guards.
- `styles.scss` incluye los temas de los componentes usados, no `all-component-themes`.

Resultado: **367 kB** iniciales (100 kB transferidos). El CI trata el aviso de presupuesto como
falla.

## D-F22. Los límites entre capas los hace cumplir ESLint

**Fecha:** 2026-11-03 · **Fase:** FB0

Las reglas de la estructura (README §Reglas) se verifican en cada PR, no en la revisión manual:

| Regla | Mecanismo |
|---|---|
| Un feature no importa de otro | `import/no-restricted-paths` con una zona por feature |
| `core/` y `shared/` no dependen de features; `models/` de nada | `import/no-restricted-paths` |
| Solo `data-access/` y el núcleo usan `HttpClient` | `no-restricted-imports` de `@angular/common/http` en `pages/`, `ui/` y `shared/` |
| Todo componente es `OnPush` | `@angular-eslint/prefer-on-push-component-change-detection` |
| Sin `any` | `@typescript-eslint/no-explicit-any` |

Se descartó `no-restricted-imports` con patrones relativos para los features: no distingue
`../../data-access` del mismo feature de uno vecino. `no-restricted-paths` resuelve la ruta real.

## D-F23. El cliente no adelanta una regla que el servidor responde con un mensaje literal

**Fecha:** 2026-11-03 · **Fase:** FB1

Si el formulario valida antes una regla que tiene criterio con mensaje propio, el usuario nunca ve
ese mensaje y el criterio queda sin verificar en la interfaz. Por eso no hay validadores de cliente
para: longitud mínima y coincidencia de la contraseña (HU-M01-02 CA07, CA11), formato de placa
(HU-M02-01 CA03, D-24), transportista de un externo (CA04), motivo del cambio de tara (CA10),
código y nombre del tipo de mineral (HU-M02-02 CA05, CA06, CA08), RUC (HU-M02-03 CA02). El cliente
sí valida lo que no tiene mensaje de criterio: campos requeridos genéricos y el formato decimal.
Desactivar la propia cuenta tampoco se oculta: lo rechaza el servidor (HU-M01-02 CA09).

## D-F24. Guards y menú por permiso, no por rol

**Fecha:** 2026-11-03 · **Fase:** FB1

Las rutas usan `permisoGuard('GESTIONAR_CATALOGO')`, no listas de roles. La correspondencia permiso →
roles es una sola tabla, `core/autorizacion/permisos.ts`, que lee `permissions.py`: de ella salen el
menú de cada rol, los guards, los botones condicionados (`*appSiPuede`) y la pantalla de Permisos.
Si el backend cambia un permiso, se cambia una línea.

## D-F25. Formularios presentacionales y diálogos que reciben qué guardar

**Fecha:** 2026-11-03 · **Fase:** FB1

Los formularios (`formulario-vehiculo`, `formulario-usuario`…) solo reciben datos y emiten el valor.
Los diálogos extienden `DialogoEnvioBase`, que recibe de la página una función `guardar` y se
encarga del envío, del error literal y del cierre; no inyectan servicios. Así el mismo formulario
de vehículo sirve en el catálogo (FB2) y en el alta desde el registro (FB3), y cada pieza se prueba
sin `HttpTestingController`.

Las pantallas de catálogo comparten `PaginaCatalogoBase` (baja, reactivación, inactivos, diálogos)
y todas las listas el marco `app-marco-listado` y el estado `ListadoPaginado`.

---

# Decisiones de la construcción de FB3 (2026-11-03)

## D-F26. Los datos de referencia viven en `core/catalogo/`; los diálogos de alta, en `shared/`

**Fecha:** 2026-11-03 · **Fase:** FB3
**Alternativa descartada:** que el registro importe los servicios de `features/catalogo/`.

El registro de un ingreso necesita listar tipos de mineral y dar de alta un vehículo o un tipo de
mineral; los lotes (FB5) y los filtros de consulta (FB6) necesitarán lo mismo. La regla «un feature
no importa de otro» (D-F22) lo impide, y duplicar las llamadas en cada feature repetiría las URL y
la caché. Los tres servicios del catálogo y su clase base `RecursoCatalogoApi` son singletons con
una caché en memoria (D-F16): pasan a `core/catalogo/`. El feature `catalogo` conserva sus páginas
y componentes de presentación, y sus diálogos de vehículo y tipo de mineral suben a
`shared/dialogos/` porque el registro los reutiliza.

## D-F27. El registro tiene un almacén de estado por visita, sin librería

**Fecha:** 2026-11-03 · **Fase:** FB3

`RegistroIngresoStore` (provisto a nivel de la página, así cada visita empieza limpia) concentra el
estado del flujo captura → revisión → confirmación y todas sus transiciones, con signals. La página
solo une el formulario con el almacén y abre los diálogos; los componentes de `ui/` solo pintan.
Es la separación que permite probar el flujo completo —reintento sin red, recuperación del
borrador, rechazos, consulta del vehículo con espera— sin tocar el DOM (30 pruebas del almacén).
Descartado: NgRx (D-F01); poner el estado en la página, que la haría imposible de probar aparte.

## D-F28. Dónde se guarda el borrador, y qué contiene

**Fecha:** 2026-11-03 · **Fase:** FB3 · Precisa D-F15

El servicio vive en `features/ingresos/data-access/` (es acceso a un almacén de datos, y solo el
registro lo usa), no en `core/`. Guarda la imagen reducida **hasta confirmar**, y no solo hasta
recibir el token como decía D-F15: la revisión necesita mostrarla al recuperar el borrador. Lleva el
`usuarioId`; al abrir la pantalla, el borrador de otro usuario se descarta. Un fallo de
IndexedDB (modo privado, cuota) nunca interrumpe el registro.

## D-F29. Un `effect` no debe ser el único responsable de que algo se dibuje

**Fecha:** 2026-11-03 · **Fase:** FB3

Dos defectos reales de la misma raíz aparecieron al construir la revisión y el destare:

- Las cajas de justificación se creaban en un `effect` sobre un `FormRecord`; un componente `OnPush`
  no se entera de que se agregó un control. **Solución:** `ListaInconsistenciasComponent` escucha el
  `valueChanges` del registro (`toSignal`), que se emite al agregar un control.
- `*appSiPuede` creaba su vista dentro de un `effect`, fuera de una pasada de detección de
  cambios: el texto estático se veía, pero `mat-icon` no ejecutaba su inicialización y los iconos
  salían como texto. **Solución:** `createEmbeddedView(...).detectChanges()`, con su prueba de
  regresión (falla sin la corrección).

Cuando el estado cabe en un `signal` (las justificaciones del destare), se usa un `signal`, no un
`FormRecord` mutado desde un `effect`.

## D-F30. Sin validadores de «obligatorio» en la revisión

**Fecha:** 2026-11-03 · **Fase:** FB3 · Aplica D-F23

El formulario de revisión no marca campos requeridos: el servidor reclama los ausentes con su mensaje
literal y su lista en `detalles.campos` (HU-M03-01 CA03), que se pinta sobre cada campo. Solo se
cuida el formato decimal del peso, que no tiene criterio con mensaje propio. Consecuencia: «Confirmar»
siempre está habilitado, salvo mientras se envía. Un caso distinto es `PLACA_NO_REGISTRADA`, que
también trae `detalles.campos: ["placa"]` pero no es un campo ausente: ahí se muestra el mensaje
literal, no «Campo obligatorio».

## D-F31. La coma decimal se normaliza antes de enviar

**Fecha:** 2026-11-03 · **Fase:** FB3

El teclado numérico de un teléfono en español escribe `40,00`. El validador la acepta y **todo
valor decimal se normaliza con `normalizarDecimal` justo antes de enviarse** (peso del registro,
corrección, tara, capacidad). El defecto apareció al probar contra el backend: el servidor
rechazaba `"40,00"` con «Datos inválidos». Los pesos y las toneladas se muestran siempre con punto
(`ToneladasPipe`), como el servidor los devuelve.

## D-F32. El historial del ingreso usa los eventos del detalle; el enlace a la auditoría, el permiso

**Fecha:** 2026-11-03 · **Fase:** FB4 · Aplica D-F24

La pestaña **Historial** pinta `historial` de `GET consulta/ingresos/{id}/` —los mismos eventos, en el
mismo orden, que devuelve `GET ingresos/{id}/historial/`— y ofrece el enlace a la auditoría con
`*appSiPuede="'CONSULTAR_AUDITORIA'"`, no con el `puede_ver_auditoria` de ese otro endpoint. El
cliente **no consume** `ingresos/{id}/historial/`.

- *Alternativa descartada:* pedir `historial/` al abrir la pestaña para leer la bandera. Cuesta una
  petición más por cada apertura y rompe RNF-M07-02 (el detalle es una sola llamada) a cambio de un
  dato que la matriz de permisos ya tiene (D-F24): `PuedeConsultarAuditoria` y
  `puede_ver_auditoria` son hoy el mismo conjunto, solo el Administrador.
- *Qué mira el criterio:* HU-M09-02 CA05 se cumple porque el enlace no se dibuja; el servidor
  rechaza la auditoría al resto con 403 de todos modos.
- *Cuándo se revisaría:* si el backend separa la bandera del permiso de la auditoría, o si el
  detalle deja de traer `historial`.

## D-F33. Las pestañas de Administración se arman fuera de los features

**Fecha:** 2026-11-03 · **Fase:** FB4 · Aplica D-F22

`/administracion` agrupa Usuarios y Permisos (M01, `features/auth/`) y Auditoría (M09,
`features/auditoria/`) bajo una misma barra de pestañas. Como un feature no importa de otro,
`auth.routes.ts` exporta `rutasAdministracion(pestanasDeOtrosFeatures)` y
`rutas-administracion.routes.ts` (junto a `rutas-con-sesion.routes.ts`, fuera de todo feature) la
llama con `AUDITORIA_ROUTES`. La lista de pestañas visible sigue en `AdministracionPage`.

- *Alternativas descartadas:* importar `auditoria` desde `auth` (rompe D-F22 y el lint lo marca);
  sacar la Auditoría de las pestañas con ruta propia (se aleja de la maqueta, que la pone junto a
  Usuarios y Permisos).
- *Cuándo se revisaría:* si otro feature aporta una pestaña a una pantalla que no le pertenece, la
  composición se repite con el mismo patrón.

## D-F34. La auditoría filtra al pulsar «Buscar», no al teclear

**Fecha:** 2026-11-03 · **Fase:** FB4

Los filtros de usuario, acción y texto se envían juntos al pulsar **Buscar** (o Intro). El filtro
`texto` busca en la referencia y dentro del JSON de valores y motivo de cada evento: es la consulta
más costosa del backend, y una por tecla sobre una tabla que solo crece no lo justifica. La
auditoría la usa un solo rol, con propósito (revisar un caso), no la exploración rápida.

- Entrar desde el historial de un ingreso abre `/administracion/auditoria?texto=<código>` y filtra
  de inmediato; el campo muestra el texto recibido.
- El detalle de un evento (antes, después, motivo, IP) se abre en un diálogo. El evento de un
  ingreso enlaza al ingreso; el de un lote, a los ingresos que afecta (`ingresos_relacionados`).
  **El enlace al lote se agrega en FB5**, cuando exista `/lotes/:id`.
- `Pagina<T>` gana un `mensaje` opcional: la auditoría lo llena con el texto del servidor cuando
  no hay resultados (HU-M09-03 CA04), y se muestra literal como estado vacío.

---

# Decisiones de la construcción de FB5 (2026-11-03)

> Numeradas desde D-F35: D-F32 a D-F34 son de FB4 (rama `feature/M09-auditoria`).

## D-F35. El cierre de lotes pide el resumen de cada fila de la página

**Fecha:** 2026-11-03 · **Fase:** FB5

`GET lotes/` no trae los pendientes de cada lote, y «Cierre de lotes» debe decir cuáles están
listos (HU-M06-05). El cliente no los deduce (riesgo de FB5 en el plan): de cada lote de la
página —25 como máximo— pide `GET lotes/{id}/resumen/` en paralelo y muestra «Listo para cerrar»,
«n pendientes» o «No disponible» si un resumen falla; un fallo no tumba la lista.

- *Alternativa descartada:* calcular «listo» en el cliente desde el detalle. Duplicaría reglas del
  servidor (D-08).
- *Cuándo se revisaría:* si hay más de unas decenas de lotes en recorrido a la vez. Entonces se
  pide al backend un conteo de pendientes en la fila de la lista; es un cambio sin lógica de
  negocio nueva.

## D-F36. Un paso se registra con `etapas/`; el secado de un tardío, con su propio endpoint

**Fecha:** 2026-11-03 · **Fase:** FB5

El «Siguiente paso» se construye solo con `siguientes` (RNF-M06-07). Cada entrada lleva `parte`,
`ingreso`, `etapa` y `elegir_ruta`, y con ellas basta para decidir la llamada:

| Entrada de `siguientes` | Llamada |
|---|---|
| `elegir_ruta: true` | `POST lotes/{id}/etapas/` con `ruta`, sin `etapa` |
| `etapa` y sin `ingreso` | `POST lotes/{id}/etapas/` con `etapa` y `parte` |
| `etapa: SECADO` con `ingreso` (tardío) | `POST lotes/{id}/ingresos/{ingreso}/secado/`, con `fracciones` si el lote está dividido |
| `etapa` con `ingreso` y `parte` | `POST lotes/{id}/etapas/` con `ingreso` y `parte` |

El diálogo de la etapa pregunta solo lo que esa etapa necesita (ruta, horas de molienda,
bigbags, reparto) y propone la fecha en «ahora»: registrar son dos toques, tres si hay que elegir
ruta (RNF-M06-06). El reparto de un tardío se propone con las fracciones de las partes y es
editable; la suma de fracciones se muestra mientras se escribe y **no bloquea** el envío
(RNF-M06-10): quien rechaza lo que no cierra la unidad es el servidor (HU-M06-04 CA04). Las
fracciones se leen con `parsearFraccion` (`1/3`, `0.5`, `0,25`) solo para mostrar la suma.

## D-F37. La pestaña Trazabilidad usa el dato del detalle; `recorrido-etapas` es solo suyo

**Fecha:** 2026-11-03 · **Fase:** FB5 · Aplica D-F32 (FB4)

`GET consulta/ingresos/{id}/` ya trae `trazabilidad` con la misma forma que
`GET ingresos/{id}/trazabilidad/`; la pestaña usa ese dato y el cliente **no consume** el segundo
endpoint (RNF-M07-02: el detalle es una sola llamada). `pantallas.md` §6 preveía
`recorrido-etapas` también para el detalle del lote, pero lo que el lote trae —`recorrido`— son
pasos ya registrados (etapa, carga, usuario), no las líneas de una ruta con etapas pendientes. El
detalle del lote tiene su propio `recorrido-lote` en `features/trazabilidad/ui/`, y
`shared/components/recorrido-etapas/` lo usa únicamente la pestaña (en `shared/` porque la
pestaña es de `consulta` y un feature no importa de otro).

**Actualización (2026-12-12):** con el rediseño según la maqueta (PR #49), `recorrido-etapas` dejó
de existir. La pestaña (`features/consulta/ui/pestana-trazabilidad`) y el detalle del lote
(`features/trazabilidad/ui/flujo-lote`) dibujan cada etapa con `shared/components/tarjeta-etapa`. La
regla de esta decisión sigue: la pestaña usa el dato del detalle y no consume el segundo endpoint.

## D-F38. Todo `<form (ngSubmit)>` lleva `[formGroup]`

**Fecha:** 2026-11-03 · **Fase:** FB5

Defecto encontrado al probar los diálogos de lotes: `ReactiveFormsModule` no incluye `NgForm`, así
que un `<form (ngSubmit)="…">` sin `[formGroup]` **no emite `ngSubmit`**; el clic en «Guardar»
hacía un envío nativo del navegador y recargaba la página (en Karma, desconectaba el navegador).
Regla: un formulario con `(ngSubmit)` siempre se asocia a un `FormGroup` (`[formGroup]`), aunque
tenga un solo control. Está anotada en la skill `frontend-formularios`.

---

# Decisiones de la construcción de FB6 (2026-11-03)

## D-F39. La búsqueda y los avisos de la cabecera viven en `core/consulta/`

**Fecha:** 2026-11-03 · **Fase:** FB6 · Aplica D-F22 y D-F26

La búsqueda rápida y la campana son parte del armazón, y `core/` no depende de ningún feature. Su
acceso a la API (`ConsultaCabeceraApiService`) y el estado de los avisos (`AvisosService`) están
en `core/consulta/`; sus componentes, en `core/layout/`. Lo demás de M07 (consulta, listado,
calendario, inicio) es del feature `consulta`.

Los avisos los calcula el servidor al consultarse y ya vienen filtrados por rol (HU-M07-04 CA08):
el cliente no decide qué mostrar. Se recargan al abrir la sesión, al abrir el panel, al volver a
la pestaña del navegador y **tras cada navegación**: un registro o un destare propio termina
navegando, así que el aviso desaparece sin que el armazón conozca esos flujos (RNF-M07-16). Al
destruirse el armazón (cerrar sesión) se limpian.

- *Alternativa descartada:* que cada pantalla que cambia algo avise a la campana. Acopla la
  cabecera con cada feature.
- *Cuándo se revisaría:* si la lectura tras cada navegación pesa en planta; se pasaría a recargar
  solo tras `POST` propios con un interceptor.

## D-F40. Búsqueda y listado: dos pantallas, un endpoint, y `placa` viaja siempre

**Fecha:** 2026-11-03 · **Fase:** FB6 · Aplica D-27 del backend

El servidor distingue la búsqueda del listado por la **presencia** de la clave `placa` o `fecha`.
La pantalla de consulta envía `placa` siempre, aunque vaya vacía, y así «sin criterios» vuelve
con el mensaje del servidor (HU-M07-01 CA06) en lugar de convertirse en un listado. El listado
nunca envía `placa` ni `fecha` (sus filtros vacíos se omiten), así que sin fechas recibe el mes
en curso y la pantalla muestra el rango que el servidor aplicó (HU-M07-02 CA08). Una prueba fija
ambos comportamientos.

## D-F41. El ticket se abre junto a los datos, en la misma pantalla de consulta

**Fecha:** 2026-11-03 · **Fase:** FB6

La tarea T03 mide cuánto tarda recuperar un respaldo: elegir un resultado no navega, abre debajo
de la lista el ticket ampliable, los datos y el lote con su recorrido, reutilizando las piezas
del detalle (`pestana-ticket`, `pestana-datos`, `pestana-trazabilidad`). La imagen se pide con
`TicketImagen`, el cargador compartido con el detalle del ingreso (Blob autenticado, D-F14): se
libera al cambiar de ingreso y no se descarga dos veces. El detalle completo sigue a un enlace.

## D-F42. Calendario e inicio: presentación sin cálculo propio

**Fecha:** 2026-11-03 · **Fase:** FB6 · Aplica D-F04, RNF-M07-11

- El calendario empieza la semana en **lunes** y calcula las celdas previas con UTC para que el
  desfase del teléfono no mueva el día. Los días con En proceso o con anulados llevan icono **y**
  palabra. En teléfono la celda no muestra las toneladas (no caben en 360 px); quedan el número, los
  ingresos y las marcas, y las toneladas del día están en su lista y en el resumen del mes.
- Las barras de siete días son CSS (sin librería de gráficos): la altura es proporcional al mayor
  de la semana, un día con toneladas siempre se ve (mínimo 4 %) y la cifra va escrita bajo cada
  barra, de modo que la altura nunca es el único dato.
- Las cifras del inicio no se calculan en el cliente: el `enlace` de cada una lo manda el
  servidor, y `null` significa que el rol no tiene esa pantalla (HU-M07-04 CA11).

## D-F43. Un valor ausente no se envía como `null`; y «ahora» no se envía si no se tocó

**Fecha:** 2026-11-03 · **Fase:** FB4–FB6 · Corrige un defecto hallado en el recorrido contra el backend

Dos defectos del cliente que solo aparecieron al usar el backend real:

- **`null` explícito.** «Cerrar lote» sin destino y «Agregar mineral» sin elegir enviaban
  `{destino: null}` y `{tipo_mineral: null}`; el serializador los rechaza como tipo inválido y la
  respuesta era el genérico «Datos inválidos» en lugar del mensaje del criterio (HU-M06-05 CA03,
  HU-M06-01 CA17). Ahora el campo ausente **no viaja** y el servidor contesta con su mensaje.
- **Fecha «ahora».** El diálogo de una etapa propone la hora actual redondeada al minuto; enviada
  tal cual, quedaba antes del paso anterior si se registraba en el mismo minuto (23:03:00 frente a
  23:03:41) y el servidor la rechazaba. Ahora la fecha **solo viaja si el usuario la cambió**; si no,
  la asigna el servidor, como en el resto del sistema (D-01). Corrige lo dicho en D-F36.

---

# Decisiones de la construcción de FB7 (2026-11-04)

## D-F44. `selector-periodo` limita el futuro; el calendario conserva su navegación

**Fecha:** 2026-11-04 · **Fase:** FB7 · Aplica HU-M08-01 CA04 · Precisa `pantallas.md` (componentes compartidos)

`pantallas.md` preveía `shared/components/selector-periodo` para el calendario y la consolidación.
Al construirlo, el calendario (FB6) ya tenía su propia navegación de mes, que **sí** permite ir a
meses futuros (un mes sin llegadas es un estado válido de la consulta), mientras que la
consolidación **no** debe ofrecerlos (CA04). Se decide:

- `selector-periodo` es presentacional, con `limite` opcional: con él, la flecha «siguiente» se
  deshabilita en el límite, la lista de meses del año límite se corta en el mes límite y la de años
  termina en el año límite. Lo usa la consolidación con el mes en curso de Lima (D-F17).
- El calendario **no** se migra: cambiar una pantalla ya recorrida contra el backend no aporta y
  mezclaría FB6 en el commit de FB7.
- El periodo va en la URL (`?anio=&mes=`), así que un mes se puede enlazar. Un periodo futuro
  forzado así **no se corrige en el cliente**: se envía y el servidor responde «No se puede
  consolidar un periodo futuro», que se muestra literal. Un valor que no es un mes válido cae en el
  mes en curso.
- El cliente no suma ni redondea: la tabla y el total son los del servidor, con las mismas columnas
  y en el mismo orden que el XLSX, para comparar fila por fila (HU-M08-02 CA03).

## D-F48. Fase FR: refactor del frontend con la plantilla del piloto, antes de FB8

**Fecha:** 2026-12-12 · **Fase:** FR · Plan: [`plan-refactor.md`](plan-refactor.md) · Skills `codigo-legible` y `refactor-legible-modulo`

FB0 a FB7 dejaron el sistema funcionando (556 pruebas, 93,6 % de cobertura), pero con un código
difícil de leer y de mantener:
- 43 componentes con TypeScript, HTML y CSS en un solo archivo.
- Estilos con 29 tamaños de letra, 39 colores y 10 puntos de corte, en lugar de los de la maqueta.
- Fechas, horas y textos repetidos entre módulos, y 7 pantallas con carrera entre pedidos.

Se decide una fase propia, FR, entre FB7 y FB8, que rehace cada archivo con la plantilla del piloto
del calendario (M07). No es una reparación de defectos sueltos.

- **14 etapas, R0 a R13**, de lo compartido a lo más delicado (Ingresos al final). El detalle está en
  el plan.
- **Ramas** `refactor/Rn-…`. Una etapa empieza cuando la anterior está terminada (commits y rama en
  GitHub), sin esperar a que se fusione su PR: sale de la rama anterior y se pone al día con
  `staging` después.
- **Lo previsto es una guía.** Si una etapa necesita tocar otros archivos para quedar bien, los toca y
  lo explica en su informe.
- **No se mueven carpetas** entre `core/`, `shared/`, `models/` y `features/`. Solo se borran las
  vacías.
- **Guardas automáticas**: reglas de lint y un validador de estilos propio, sin dependencias nuevas,
  activados por carpeta a medida que avanza el refactor.
- **Las capturas de pantalla son opcionales.** La verificación de cada etapa son las pruebas, el
  lint, los validadores, los builds y, cuando el backend está disponible, un recorrido.
- Las propuestas que precedieron al plan se retiraron de `docs/`.
- El tiempo máximo de espera de los pedidos (30 s) se registrará en su etapa (R4).

**Si se revierte:** cada módulo seguiría con su propia forma de nombrar, de pedir datos y de dar
estilos, y la regresión de FB8 se haría sobre un código que después habría que volver a abrir.

## D-F49. Código: archivos separados, nombres descriptivos y tres formas de traer datos

**Fecha:** 2026-12-12 · **Fase:** FR · Reglas completas en el skill `codigo-legible`

- **Archivos:** cada componente vive en `.ts`, `.html` y `.scss` (este último solo si tiene estilos
  propios). No se usan `template:` ni `styles:` dentro del `.ts`.
- **Nombres:** dicen qué hacen (`pedirCalendarioAlServidor`, `esElDiaSeleccionado`). Los servicios
  usan `obtener…`, `buscar…`, `listar…`, `exportar…`, `registrar…`, `actualizar…` o `anular…`. Los
  modelos no se renombran: son espejo del servidor.
- **Fórmulas como receta**, con `for` e `if` y un ejemplo de valores; la vista no calcula.
- **Tres formas de traer datos, y todas cancelan el pedido anterior:**
  - `PedidoAlServidor` para un pedido simple.
  - `ngOnChanges` para los datos que dependen de una entrada de ruta.
  - `crearListadoPaginado` para los listados.
- **Lo universal va a `shared/`**: fechas, horas, plurales y formatos, con un catálogo de lo
  compartido.
- **Pruebas por pantalla**, junto a ella (`calendario.page.spec.ts`), con nombres que se leen como
  frases.

**Si se revierte:** volverían las carreras entre pedidos y la lógica copiada, y cada archivo habría
que leerlo entero para saber qué hace.

## D-F50. Estilos y fuentes globales con los tokens de la maqueta

**Fecha:** 2026-12-12 · **Fase:** FR (etapa R2) · Amplía D-F18

- **Un sistema visual en `src/styles/`**, sacado de la maqueta: colores, escala de letra (base
  14 px), espacios, radios, sombras y tres puntos de corte (760, 1100 y 1180 px) como mixins.
- **Los componentes no escriben** tamaños de letra, colores, radios, fuentes ni `@media` con
  píxeles: usan los tokens y las clases globales.
- **Barlow, Barlow Semi Condensed y los íconos se alojan en el proyecto**, en vez de cargarlos de
  Google Fonts: en planta la señal es mala y sin internet los íconos se verían como texto.
- **Tema oscuro:** queda preparado (los colores como variables), pero no se implementa ahora.
- **Un sistema de campos por contexto:** Material en formularios y diálogos; la entrada nativa
  `.entrada` solo en la barra de filtros, como la dibuja la maqueta.

**Si se revierte:** cada pantalla seguiría eligiendo su tamaño y su color, y un ajuste visual
global habría que hacerlo archivo por archivo.

## D-F51. La línea del rediseño es `main` (PR #49); el PR #48 se cerró y `v1.0.0` espera a FB8

**Fecha:** 2026-12-12 · **Fase:** FR (etapa R0)

El rediseño según la maqueta se hizo dos veces:
- **PR #48** (`feature/M06-rediseno-trazabilidad`, 6/11), con D-F45, D-F46 y D-F47. Nunca se fusionó.
- **PR #49** (`feature/M06-maqueta-filtros`, 10/12), fusionado en `staging` y en `main`.

Además, la etiqueta `v1.0.0` apuntaba al PR #48. Se decide:

- **`main` es la línea canónica.** El PR #48 se cerró sin fusionar, y sus commits quedan en la
  etiqueta `archivo/rediseno-pr48`.
- **`v1.0.0` se borró.** Se crea en FB8 sobre `main`, el mismo día que el backend congele (paso 8.8
  del plan).
- **Los números D-F45 a D-F47 quedan usados** por esa rama y no se reasignan. Lo que tenía y `main`
  no tiene se evalúa en su etapa:
  - El formato de diálogos de hoja y de alerta (D-F47: `cabecera-dialogo` y `_dialogos.scss`), en R2
    y R10.
  - Las piezas `ficha`, `cifra`, `segmentos` y `aviso-franja`, que en `main` ya tienen su
    equivalente (insignias, `cifra-inicio`, `control-segmentado` y la clase `.banda`), en R2 y R8.


## D-F52. El sistema visual queda en `src/styles/`: escala, íconos, diálogos y campos

**Fecha:** 2026-12-14 · **Fase:** FR (etapa R2) · Aplica D-F50 y retoma D-F46 y D-F47 · Guía:
`skills/codigo-legible/references/sistema-visual.md`

- **`styles.scss` solo reúne parciales** de `src/styles/`: tema de Material, colores, fuentes,
  letra, espacios, radios, sombras, base, piezas comunes (`componentes/`) y utilidades. Los tokens son
  variables CSS de `:root`; el único parcial que importa un componente es `puntos-de-corte`, que solo
  trae los mixins `telefono` (760 px), `barra-compacta` (1100 px) y `columnas-apiladas` (1180 px).
- **La escala de letra tiene 12 tamaños** (11 a 28 px), no los 6 del plan: la maqueta usa de verdad
  12, 13 y 13.5 px. A eso se suman `--letra-campo-tactil` (16 px) y 6 tamaños de ícono (12 a
  56 px). Los tamaños sueltos de la maqueta (14.5, 18, 20 px…) se llevan al más cercano con su módulo.
- **Diálogos (D-F47, parte global):** `DialogosService.abrir()` pone la clase `dialogo-central`:
  filete dorado arriba, radio de 6 px, título de 22 px y pie con fondo; en el teléfono, hoja que sube
  desde abajo. Se ajustan con las variables de Material, sin `::ng-deep`. La cabecera con «Cerrar»
  (`cabecera-dialogo`) y la confirmación con formato de alerta quedan para R3 y R10.
- **Tarjeta (D-F46):** radio de 6 px y 20 px de relleno (16 en el teléfono). Desaparece `--radio`
  (14 px).
- **Tabla de Material:** encabezado de 12.5 px sobre `--surface-2` y filas con el filete `--sep`,
  como `.tbl`.
- **Campos (DR-11):** `.entrada` solo en la barra de filtros; Material en formularios y diálogos. En
  el teléfono, los dos miden al menos 44 px y escriben en 16 px, porque con menos iOS amplía la página
  al tocar el campo (DEF-F001).
- **Fuentes alojadas (DR-2):** Barlow, Barlow Semi Condensed y Material Icons en
  `src/assets/fuentes/`, con sus licencias; `index.html` ya no pide nada a Google Fonts.
- **No se copia de la maqueta**, a propósito: el `body` sigue en 16 px (bajar a 15 px mueve todas las
  pantallas a la vez; se decide en R13), los enlaces conservan el subrayado (RD-33) y el panel lateral
  ocupa toda la pantalla en el teléfono. Las piezas `ficha`, `cifra`, `segmentos` y `aviso-franja` del
  PR #48 no vuelven: `main` ya tiene sus equivalentes.
- **Lo que cambia de ancho al unificar los puntos de corte:** entre 600 y 760 px, el formulario pasa a
  una columna y el calendario oculta las toneladas de cada día; entre 761 y 767 px, las tablas se ven
  como tabla en lugar de tarjetas.
- **El validador de estilos bloquea** desde R2 los tamaños de letra (también en el atajo `font:`), los
  radios y los `@media` con píxeles, y el `@use` de un parcial que emite CSS.

**Si se revierte:** cada componente volvería a elegir tamaños, radios y anchos, y los diálogos, las
tarjetas y los campos se verían distintos de una pantalla a otra.

## D-F53. Lo compartido: una sola versión de fechas, textos, formatos, errores y pedidos

**Fecha:** 2026-12-14 · **Fase:** FR (etapa R3) · Aplica D-F49 · Guía: `docs/flujo-de-la-logica.md`

- **Fechas y horas de la planta** en `shared/utils/fecha-hora.ts`: la zona (`ZONA_HORARIA_DE_LA_PLANTA`)
  se escribe una sola vez; «hoy», el mes en curso y «ahora» se calculan con
  `obtenerFechaDeHoyEnLima`, `obtenerMesEnCursoEnLima` y `obtenerFechaYHoraDeAhoraEnLima`, que
  **reciben la hora** en milisegundos. Las páginas la toman de `RELOJ`, así las pruebas fijan el
  momento. La navegación de meses es `calcularMesAnterior`, `calcularMesSiguiente` y `compararMeses`
  (reemplazan a las del selector de periodo y a las del calendario).
- **Textos y formatos:** `elegirPalabraSegunCantidad` y `unirConComasEY` en `textos.ts`;
  `escribirToneladas` y `escribirFechaEnLima` en `formatos.ts` (nuevo). Los pipes las llaman, y el
  TypeScript que arma un texto las usa directo: ya no se crean pipes con `new`.
- **`comoErrorApi` baja a `shared/utils/errores.ts`**, con el texto del error inesperado. `core/` lo
  usa desde allí: `shared/` deja de depender de `core/`, y el lint lo convierte en error.
- **`PedidoAlServidor`** (`shared/listados/pedido-al-servidor.ts`) es la forma de un pedido simple:
  cancela el anterior y el que esté en curso al cerrar la pantalla. Las siete páginas con carrera la
  adoptan en la etapa de su módulo, cada una con su `fix` y su prueba.
- **Nombres:** `ListadoPaginado.cargar()` y `datos` pasan a `pedirPaginaAlServidor()` y
  `paginaRecibida`; los datos de un diálogo que envía algo, a `datosDelDialogo`; el del diálogo de
  confirmación, a `confirmacion`; el tono de insignia `info`, a `informativo` (el ícono de Material
  sigue siendo `info`).
- **Componentes compartidos** con su `.html` y su `.scss` (plantilla y estilos movidos sin
  retocar, y después pasados a tokens). Las insignias toman el radio de la maqueta (3 px, antes
  redondeadas) y el título de la pantalla, 28 px (antes 25,6 px).
- **En las pruebas** (`*.spec.ts`) no aplican `max-lines-per-function` (un `describe` agrupa, no
  calcula) ni `component-max-inline-declarations` (un componente de prueba proyecta contenido con
  su plantilla). Siguen aplicando los nombres, las letras sueltas y los ternarios.

**Si se revierte:** cada pantalla volvería a calcular «hoy» con la hora del teléfono, a escribir
sus plurales y a pedir datos sin cancelar el pedido anterior.

## D-F54. Un pedido que no responde se corta a los 30 segundos

**Fecha:** 2026-12-15 · **Fase:** FR (etapa R4) · Aplica DR-7 · Corrige DEF-F002

Con la señal débil de la planta, un pedido podía quedar sin respuesta y la pantalla, cargando sin
fin: el usuario no sabía si esperar o reintentar (DEF-F002).

- `tiempoDeEsperaInterceptor` (`core/http/tiempo-de-espera.interceptor.ts`) corta todo pedido que
  pase **30 s** sin respuesta. El navegador lo abandona de verdad y se entrega como falla de red
  (`status` 0, código `SIN_CONEXION`), con un texto propio de la interfaz, no del dominio: «El
  servidor no respondió a tiempo. Sus datos siguen en pantalla; intente de nuevo.»
- Va **último** en `withInterceptors`, junto al servidor: así el corte pasa por `erroresInterceptor`,
  que lo traduce y lo avisa como cualquier falla de red. La pantalla conserva lo que tenía.
- La renovación del `access` no pasa por los interceptores (D-F20): `SesionApiService` le aplica el
  mismo límite. Si se agota, la petición sigue con el `access` que había y el servidor decide.
- 30 s deja margen a los pedidos más lentos que fijan los requisitos: el reconocimiento del ticket
  responde en menos de 8 s (RNF-M03-02) y la exportación del consolidado en menos de 5 s
  (RNF-M08-02).

*Descartado:* un límite por pantalla (cada página tendría que recordarlo) y no tener límite (la
falla que se corrige).

**Si se revierte:** una respuesta que nunca llega vuelve a dejar la pantalla esperando sin aviso.

## D-F55. El núcleo: armazón en tres anchos y nombres que dicen qué hacen

**Fecha:** 2026-12-15 · **Fase:** FR (etapa R4) · Aplica D-F49 y D-F50

- **Armazón como la maqueta**, con sus anchos (`telefono` 760 px y `barra-compacta` 1100 px):
  - Escritorio: menú lateral fijo y completo (252 px).
  - Tableta (761 a 1100 px): menú fijo como **riel de íconos** (76 px). Antes, hasta 1023 px, el menú
    se ocultaba tras un botón y aparecía la barra inferior. El nombre de cada entrada sigue en la
    página para el lector de pantalla y se ve al pasar el puntero.
  - Teléfono: menú oculto que se abre completo con su botón, barra inferior con el registro como
    botón dorado, cabecera oscura con filete dorado. La búsqueda se reduce a un acceso a la consulta
    hasta 760 px (antes, hasta 599 px).
  - El código solo distingue el teléfono (`BreakpointObserver`); el riel lo resuelve el CSS, y
    Material recalcula el margen del contenido al cambiar el ancho de la ventana.
- **Nombres en `core/`**, cambiados también en quienes los llaman:
  - Sesión: `guardarSesionIniciada`, `reemplazarAccess`, `olvidarSesion`, `elegirRutaDeEntrada`,
    `descartarMotivoDeCierre` y `vigilarCadaMinuto`. La política de renovación (D-F20) no cambia.
  - `SesionApiService`: `obtenerSesionConCredenciales`, `anularTokenDeRenovacion` y
    `obtenerAccessRenovado`.
  - Catálogo: `listarPorPagina`, `listarTodosLosVigentes`, `obtenerPorId`, `registrarNuevo`,
    `actualizarPorId`, `desactivarPorId`, `reactivarPorId`, `actualizarTara` y
    `olvidarVigentesGuardados`.
  - `NotificacionService`: `mostrarExito`, `mostrarError` y `mostrarRechazo`. `DialogosService`:
    `abrirDialogo`, `abrirPanelLateral` y `pedirConfirmacion`. `DescargaService`: `obtenerArchivo`
    y `guardarEnElEquipo`.
  - Cabecera: `buscarIngresoOPlacaPorTexto` y `obtenerAvisosPendientes`; `AvisosService` decide
    cuándo volver a pedir los avisos (`vigilarMientrasDureLaPantalla`), y la campana ya no usa RxJS.
- **La pantalla pendiente** recibe su título y su fase como `input()` desde el `data` de la ruta, sin
  `toSignal`.
- **`data:`** (lo piden Material y el router con ese nombre) lleva una excepción de lint en su línea,
  con el motivo: es lo único de `core/` que no sigue la lista de nombres prohibidos.
- `src/app/LEEME.md` es el mapa de carpetas, una línea por carpeta (DR-3). Se borraron las tres
  carpetas vacías (`core/interceptors`, `core/services`, `shared/directives`).

**Si se revierte:** en la tableta volvería el menú tras un botón, que esconde la navegación justo en
el ancho del supervisor con tableta; y los servicios del núcleo volverían a llamarse `crear`,
`editar` o `exito`, sin decir qué hacen.

## D-F56. Consolidación y auditoría: el periodo y el texto de la URL se leen en `ngOnChanges`

**Fecha:** 2026-12-15 · **Fase:** FR (etapa R5) · Aplica D-F49 y DR-11 · Corrige DEF-F003 y DEF-F004

- **Lo que llega de la URL** (`?anio=&mes=` en la consolidación, `?texto=` en la auditoría) se lee en
  `ngOnChanges`, como el `id` de una ruta (Regla 6 de `codigo-legible`), en lugar de un `effect` con
  `untracked`. El router entrega siempre esos `input()`, también vacíos, así que `ngOnChanges` corre
  al abrir la pantalla y cada vez que la URL cambia con la pantalla abierta. Una prueba con
  `RouterTestingHarness` lo comprueba en cada página.
- **Consolidación:** el total del mes usa `crearPedidoAlServidor`, que cancela el pedido anterior y el
  que siga en curso al cerrar la pantalla. Antes, al cambiar de mes dos veces seguidas, una respuesta
  lenta del mes anterior podía llegar al final y quedar en pantalla (DEF-F003). Mientras llega el mes
  nuevo no se muestra el total del anterior, como antes del cambio. El aviso de En proceso usa la banda
  global `.banda--aviso`, como `bn('orange')` de la maqueta.
- **Auditoría:** los filtros pasan a la barra de la maqueta (`app-barra-filtros` con `.entrada`,
  DR-11): usuario y texto se aplican al pulsar Enter o salir del campo, y la acción al elegirla, como en
  el listado de ingresos; «Limpiar filtros» dice cuántos hay activos. Desaparece el botón «Buscar».
  El listado ya cancelaba la consulta anterior (`crearListadoPaginado`, R3); una prueba lo deja fijado.
- **Tablas en el teléfono:** la fila de total (al pie) también se presenta como tarjeta, y las cifras
  se leen desde la izquierda. Antes, la tabla de la consolidación conservaba sus columnas y la tarjeta
  de cada mineral quedaba encogida en la primera, con toneladas y participación cortadas (DEF-F004).
- **Nombres:** `obtenerConsolidadoDelMes`, `exportarConsolidadoEnXlsx` y `listarEventosDeAuditoria` en
  los servicios; «Sin sesión» y la operación de un evento salen de `shared/utils/presentacion-evento.ts`
  (`escribirUsuarioDelEvento`, `escribirOperacionDelEvento`), que también usa la línea de eventos del
  historial.

**Si se revierte:** volvería la carrera de la consolidación (un total de otro mes bajo el mes
elegido, justo el dato de I5), la auditoría tendría otra barra de filtros que el resto de los listados
y la tabla del total sería ilegible en el teléfono.

## D-F57 · La edición abre la última ficha solicitada

**Fecha:** 2026-12-16 · **Fase:** FR (R7, M01) · Aplica D-F49 · Corrige DEF-F005

Si se elige a una segunda persona mientras se carga la primera, solo debe abrirse la segunda ficha.
Usuarios usa `crearPedidoAlServidor` para cancelar la consulta anterior al elegir otra ficha o cerrar
la pantalla. Al iniciar un alta también cancela la lectura pendiente. La prueba de Usuarios entrega
las respuestas en orden inverso y comprueba qué persona aparece en el único diálogo abierto.

El cambio afecta a la consulta del detalle. Las operaciones de escritura conservan sus confirmaciones
y los mensajes del servidor. La matriz de permisos sigue leyendo `DEFINICION_PERMISOS`.
