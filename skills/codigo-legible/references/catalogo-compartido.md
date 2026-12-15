# Catálogo de lo compartido

Lo que ya existe y se reutiliza. **Léelo antes de escribir una constante o una fórmula.** Al
agregar algo a `shared/`, agrégalo también aquí, en su sección y con un ejemplo. Si no está en el
catálogo, el siguiente que lo necesite no lo va a encontrar.

Rutas desde `frontend/src/app/`. Alias de importación: `@shared/…`, `@core/…` y `@models/…`.

## Contenido

1. Fechas, horas y calendario
2. Textos
3. Números y toneladas
4. Formularios
5. Listados y pedidos al servidor
6. Errores
7. Componentes compartidos
8. Estilos: tokens y piezas comunes
9. Pendientes de unificar (lógica y estilos que hoy están repetidos)

---

## 1. Fechas, horas y calendario: `shared/utils/fecha-hora.ts`

| Qué | Para qué | Ejemplo |
|---|---|---|
| `NOMBRES_DE_LOS_MESES` | Los doce meses, con mayúscula inicial. La posición 0 es enero | `NOMBRES_DE_LOS_MESES[11]` → `'Diciembre'` |
| `NOMBRES_CORTOS_DE_LOS_DIAS` | Encabezados de una semana que empieza en lunes | `['Lun', 'Mar', …, 'Dom']` |
| `obtenerNombreDelMes(mes)` | Nombre del mes a partir de su número (1 a 12) | `obtenerNombreDelMes(12)` → `'Diciembre'` |
| `separarFechaYHoraLima(iso)` | Fecha y hora de un ISO en la zona de la planta | `separarFechaYHoraLima('2026-12-12T15:30:00Z')` → `{ fecha: '2026-12-12', hora: '10:30' }` |
| `aIsoLima(valorLocal)` | Valor de un `<input type="datetime-local">` a ISO con el desfase de Lima. Vacío → `null` | `aIsoLima('2026-11-03T10:30')` → `'2026-11-03T10:30:00-05:00'` |

Pipe para mostrar fechas: `fechaLima` (`shared/pipes/fecha-lima.pipe.ts`), con los formatos
`'fecha'`, `'fechaHora'` (el formato por defecto) y `'hora'`.
Ejemplo: `{{ ingreso.fecha_hora_pesaje | fechaLima: 'hora' }}` → `16:33`.

Reglas del tema:

- La zona es siempre la de la planta (`America/Lima`, sin horario de verano, −05:00), nunca la del
  teléfono (D-F17).
- Una fecha sola `AAAA-MM-DD` se lee del texto (`fecha.slice(8, 10)`), sin convertirla a `Date`, para
  que la zona horaria no la corra un día.
- El número de días de un mes y los años bisiestos los resuelve el servidor (`calendar.monthrange`).
  El cliente dibuja los días que recibe. Si necesitas en qué columna cae el día 1, usa
  `Date.UTC(...)`, que ya conoce los bisiestos.

## 2. Textos: `shared/utils/textos.ts`

| Qué | Para qué | Ejemplo |
|---|---|---|
| `escribirCantidadEnSingularOPlural(cantidad, singular, plural)` | Cantidad con su palabra bien conjugada. Reemplaza al ternario `=== 1 ? … : …` | `(1, 'ingreso', 'ingresos')` → `'1 ingreso'`; `(3, …)` → `'3 ingresos'` |

Pantallas que ya tienen un atajo de esta función: `escribirCantidadDeIngresos(n)` y
`escribirCantidadDeDiasConLlegadas(n)`, ambas en el calendario.

Otros textos de presentación (`shared/utils/presentacion-evento.ts`):
`textoValor(valor)`, `etiquetaCampo('peso_bruto_tn')` → `'Peso bruto (t)'`,
`textoRegistro(evento)` → `'Ingreso · ING-2027-00001'` y `tonoDeAccion(accion)`.
Estados de lote (`shared/utils/presentacion-lote.ts`): `presentarEstadoLote(estado)` y
`presentarEstadoDetalle(lote)`.

## 3. Números y toneladas

| Qué | Dónde | Ejemplo |
|---|---|---|
| Pipe `toneladas` | `shared/pipes/toneladas.pipe.ts` | `{{ '32.4' \| toneladas }}` → `32.40 t`. Vacío → `—` |
| `aCentesimas(valor)` / `deCentesimas(centesimas)` | `shared/utils/decimal.ts` | `aCentesimas('32.40')` → `3240`. Restas sin errores de coma flotante |
| `calcularNeto(bruto, tara)` | `shared/utils/decimal.ts` | Vista previa de bruto − tara. El neto real lo calcula el servidor (D-17) |
| `parsearFraccion(texto)`, `sumarFracciones(textos)`, `textoSuma(valor)` | `shared/utils/fraccion.ts` | `parsearFraccion('1/3')` → `0.333…` |
| `normalizarDecimal(valor)` | `shared/formularios/validadores.ts` | `'12,5'` → `'12.5'` (la coma del teclado en español) |
| `normalizarPlaca(valor)` | `shared/utils/placa.ts` | `' abc 123 '` → `'ABC123'` |

Los decimales viajan y se guardan como texto (`'32.40'`, D-F17). Solo se convierten para mostrar o
para una vista previa.

## 4. Formularios: `shared/formularios/`

| Qué | Para qué |
|---|---|
| `EnvioFormulario` | Estado del envío de un formulario: si está enviando y el último error del servidor |
| `aplicarErrorEnFormulario(formulario, error)` | Pone en cada control el error de campo que mandó el servidor |
| `textoDeError(errores)` | Texto a mostrar bajo un control, o `null` |
| `decimalPositivo()` | Validador de experiencia; el servidor vuelve a validar (D-08) |
| `cambiosRespectoDe(original, valor)` (`shared/utils/cambios.ts`) | Solo lo que cambió, para los `PATCH` parciales |
| `DialogoEnvioBase` (`shared/dialogos/`) | Base de los diálogos que envían algo. La página decide qué se guarda |

## 5. Listados y pedidos al servidor

| Qué | Dónde | Para qué |
|---|---|---|
| `crearListadoPaginado(...)` | `shared/listados/listado-paginado.ts` | Listado paginado con filtros. Ya cancela la consulta anterior: úsalo para cualquier tabla paginada |
| `crearParametros(objeto)` | `core/http/parametros-http.ts` | Objeto → `?clave=valor`, sin lo vacío. `{ anio: 2026, dia: null }` → `?anio=2026` |
| `DescargaService` | `core/http/descarga.service.ts` | Descargas (CSV) con el nombre que manda el servidor |
| `NotificacionService` | `core/notificacion/` | Avisos breves de éxito o de rechazo |

Para un pedido que no es un listado paginado, sigue el patrón `pedir…AlServidor` +
`cancelarPedidoEnCurso` de la Regla 6 del skill.

## 6. Errores

| Qué | Dónde | Para qué |
|---|---|---|
| `comoErrorApi(error)` | `core/errores/error-inesperado.ts` | Cualquier error → `ErrorApi` (`codigo`, `mensaje`, `detalles`). Úsalo en todo `error:` |
| `<app-aviso-error [error]="…">` | `shared/components/aviso-error` | Muestra el `mensaje` del servidor, literal |

## 7. Componentes compartidos: `shared/components/`

| Selector | Qué muestra |
|---|---|
| `app-encabezado-pagina` | Título de la pantalla, descripción, acciones a la derecha y enlace «volver» |
| `app-aviso-error` | El mensaje general de un rechazo del servidor |
| `app-estado-vacio` | Lista sin resultados, con el mensaje del servidor |
| `app-marco-listado` | Marco de un listado paginado: filtros, error, progreso, vacío, tabla y paginador |
| `app-barra-filtros` | La barra de filtros única del sistema, como la de la maqueta |
| `app-control-segmentado` | Opciones excluyentes en una sola pieza (`.seg` de la maqueta) |
| `app-selector-periodo` | Mes y año con flechas, con un límite opcional |
| `app-insignia-estado` / `app-insignia-ingreso` | Estado con icono y texto, nunca solo color |
| `app-marca-sin-respaldo` | «Sin respaldo fotográfico», con su motivo |
| `app-indicador-confianza` | Confianza de una lectura del ticket |
| `app-linea-eventos` / `app-cambios-evento` | Historial de eventos y qué cambió en cada uno |
| `app-tarjeta-etapa` | Una etapa del recorrido del lote en su tarjeta |
| `app-visor-imagen` | Imagen del ticket, ampliable |
| `app-pestanas-ruta` | Pestañas que son rutas hijas |
| `app-dialogo-confirmacion` | Confirmación de una acción |
| `app-formulario-vehiculo` / `app-formulario-tipo-mineral` | Formularios del catálogo, reutilizados en el registro |
| `app-acciones-registro` | Acción adicional de un registro (restablecer contraseña, modificar tara) |

## 8. Estilos: `frontend/src/styles/`

Colores, escala de letra, íconos, espacios, radios, sombras, los mixins de puntos de corte y las
clases comunes (`.tarjeta`, `.tabla`, `.banda`, `.dato`, `.entrada`, diálogos y panel lateral). La
tabla de cada token, con su tamaño y su uso en la maqueta, está en
[`sistema-visual.md`](sistema-visual.md). Un token nuevo se agrega allí y en su parcial.

---

## 9. Pendientes de unificar

Encontrados en el análisis del 12/12/2026. Se resuelven en la etapa R3 del plan
(`docs/plan-refactor.md`). Al resolverlo, se borra de aquí y se agrega arriba lo nuevo.

| Lógica repetida | Dónde está hoy | Cómo quedaría en `shared/` |
|---|---|---|
| La zona `'America/Lima'` escrita tres veces | `shared/utils/fecha-hora.ts`, `shared/pipes/fecha-lima.pipe.ts`, `features/consulta/ui/barras-semana/barras-semana.component.ts` | `ZONA_HORARIA_DE_LA_PLANTA` y `DESFASE_DE_LA_PLANTA` en `fecha-hora.ts` |
| «Hoy» y «el mes en curso» en Lima, calculados a mano | `calendario.page.ts` (`mostrarMesActual`), `consolidacion.page.ts` (`mesEnCurso`), `abrir-lote.page.ts` (`hoy`), `dialogo-etapa.component.ts` | `obtenerFechaDeHoyEnLima()` → `'2026-12-12'` y `obtenerMesEnCursoEnLima()` → `{ anio: 2026, mes: 12 }` |
| Mes anterior y mes siguiente | `selector-periodo.component.ts` (`periodoAnterior`, `periodoSiguiente`, con ternarios) y `calendario.page.ts` (`mostrarMesAnterior`, `mostrarMesSiguiente`) | `calcularMesAnterior({ anio, mes })` y `calcularMesSiguiente({ anio, mes })`, escritas con `if` |
| Pipes creados como constantes para dar formato desde el TypeScript | `new ToneladasPipe()` en `dialogo-etapa`, `dialogo-division`, `calculo-bigbags` y `flujo-lote`; `new FechaLimaPipe()` en `dialogo-etapa` y `lote-detalle` | Funciones `escribirToneladas(valor)` y `escribirFechaEnLima(valor, formato)` en `shared/utils/`; los pipes las llaman por dentro |
| Singular y plural con `=== 1 ? … : …` | 14 lugares en 11 archivos: `campana-avisos`, `pestana-trazabilidad`, `listado-ingresos.page.html`, `pendientes-destare`, `formulario-destare`, `consolidacion.page.html`, `dialogo-asignar` (2), `tabla-cierre`, `flujo-lote`, `composicion-lote` (3) y `lote-detalle.page.html` | `escribirCantidadEnSingularOPlural` (ya existe) |
| Unir una lista con «y» | `lote-detalle.page.ts` (`minerales.slice(0, -1).join(', ')` + `at(-1)`) | `unirConComasEY(['Oro', 'Plata', 'Cobre'])` → `'Oro, Plata y Cobre'` en `textos.ts` |

Estilos que quedan para la etapa de su módulo (detectados en el recorrido de R2, 14/12/2026):

| Qué | Dónde está hoy | Etapa |
|---|---|---|
| Barra de filtros antigua con campos de Material (`.filtros` + `mat-form-field`), en vez de `app-barra-filtros` con `.entrada` (DR-11) | Auditoría, vehículos y usuarios | R5, R6 y R7 |
| Botones segmentados (30–32 px) y «Limpiar filtros» (34 px) por debajo de 44 px en el teléfono | `app-control-segmentado` y `app-barra-filtros` | R3 |
| Estilos dentro del `.ts` (`styles:`), que el validador no lee: tamaños con `rem` o `font: 600 16px …` | 47 componentes, según el inventario | La de cada módulo, al separar los archivos |

Para volver a buscar repeticiones en un módulo:
`bash skills/refactor-legible-modulo/scripts/inventario.sh features/<modulo>`.
