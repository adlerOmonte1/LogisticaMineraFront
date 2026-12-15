# Mapa de `src/app`

Qué guarda cada carpeta, en una línea. Las carpetas no se mueven (DR-3); lo nuevo va en la que le
corresponde. Quién puede importar a quién está en `docs/plan-refactor.md` §4.4.

| Carpeta | Qué guarda |
|---|---|
| `core/autorizacion/` | La matriz de permisos por rol, `AutorizacionService.puede()` y la directiva `*appSiPuede` |
| `core/catalogo/` | Los servicios de vehículos, transportistas y tipos de mineral, que también usan otros módulos (D-F26) |
| `core/conectividad/` | Si el navegador tiene red, para la franja de conexión |
| `core/consulta/` | La búsqueda rápida y los avisos de la cabecera (D-F22) |
| `core/dialogos/` | `DialogosService`: abre diálogos, paneles laterales y confirmaciones, todos iguales |
| `core/errores/` | El interceptor que traduce todo error al `ErrorApi` y los textos de las fallas sin mensaje del servidor |
| `core/guards/` | Los guards de sesión, contraseña temporal y permiso |
| `core/http/` | La dirección de la API, el corte a los 30 s (D-F54), descargas, paginación y parámetros |
| `core/i18n/` | Los textos en español del paginador de Material |
| `core/layout/` | El armazón: menú lateral, cabecera, barra inferior, avisos, búsqueda y las páginas de acceso denegado y pendiente |
| `core/notificacion/` | Los avisos breves (snackbar) de éxito y de rechazo |
| `core/sesion/` | La sesión: inicio, cierre, renovación del token (D-F20), reloj inyectable y su interceptor |
| `features/<módulo>/` | Un módulo de la tesis (M01 a M09): `pages/`, `ui/`, `data-access/` y, si hace falta, `domain/` |
| `models/` | Los tipos que llegan del servidor, con sus nombres en `snake_case`; no se renombran |
| `shared/components/` | Las piezas de pantalla que usan varios módulos (insignias, encabezado, estado vacío…) |
| `shared/dialogos/` | Los diálogos de alta de vehículo y de tipo de mineral, reutilizados en el registro |
| `shared/formularios/` | El envío de un formulario y los errores del servidor en su campo |
| `shared/listados/` | `crearPedidoAlServidor` y `crearListadoPaginado`: dos de las tres formas de traer datos |
| `shared/pipes/` | Los pipes de formato (`toneladas`, `fechaLima`, `etiquetaRol`) |
| `shared/utils/` | Fechas, textos, formatos y errores: se usan desde aquí, nunca se copian (catálogo de lo compartido) |
| `testing/` | Las fábricas de datos de prueba y las ayudas de las pruebas |

Las reglas de cómo se escribe cada archivo están en el skill `codigo-legible`, y lo que ya existe en
`shared/`, en `skills/codigo-legible/references/catalogo-compartido.md`.
