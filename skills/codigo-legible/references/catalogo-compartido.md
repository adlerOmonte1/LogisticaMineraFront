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
9. Pendientes de unificar (lo que queda para la etapa de cada módulo)

---

## 1. Fechas, horas y calendario: `shared/utils/fecha-hora.ts`

| Qué | Para qué | Ejemplo |
|---|---|---|
| `ZONA_HORARIA_DE_LA_PLANTA`, `DESFASE_DE_LA_PLANTA` | La zona de la planta, escrita una sola vez | `'America/Lima'`, `'-05:00'` |
| `obtenerFechaDeHoyEnLima(ahora)` | Hoy en Lima, con la hora que da `RELOJ` (milisegundos) | a las 23:59 de Lima del 12/12 → `'2026-12-12'` |
| `obtenerMesEnCursoEnLima(ahora)` | El mes en curso en Lima | el 30/11 a las 22:00 de Lima → `{ anio: 2026, mes: 11 }` |
| `obtenerFechaYHoraDeAhoraEnLima(ahora)` | Fecha y hora de ahora en Lima | → `{ fecha: '2026-12-12', hora: '10:30' }` |
| `calcularMesAnterior(mes)`, `calcularMesSiguiente(mes)` | Navegar de mes, cruzando el año | `{ anio: 2027, mes: 1 }` → `{ anio: 2026, mes: 12 }` |
| `compararMeses(primero, segundo)` | Negativo, 0 o positivo, como para ordenar | (nov 2026, ene 2027) → negativo |
| `MesDelAnio` | El tipo `{ anio, mes }` (compatible con `Periodo`) | `{ anio: 2026, mes: 12 }` |
| `NOMBRES_DE_LOS_MESES` | Los doce meses, con mayúscula inicial. La posición 0 es enero | `NOMBRES_DE_LOS_MESES[11]` → `'Diciembre'` |
| `NOMBRES_CORTOS_DE_LOS_DIAS` | Encabezados de una semana que empieza en lunes | `['Lun', 'Mar', …, 'Dom']` |
| `obtenerNombreDelMes(mes)` | Nombre del mes a partir de su número (1 a 12) | `obtenerNombreDelMes(12)` → `'Diciembre'` |
| `separarFechaYHoraLima(iso)` | Fecha y hora de un ISO en la zona de la planta | `separarFechaYHoraLima('2026-12-12T15:30:00Z')` → `{ fecha: '2026-12-12', hora: '10:30' }` |
| `aIsoLima(valorLocal)` | Valor de un `<input type="datetime-local">` a ISO con el desfase de Lima. Vacío → `null` | `aIsoLima('2026-11-03T10:30')` → `'2026-11-03T10:30:00-05:00'` |

Para mostrar fechas: `escribirFechaEnLima(valor, formato)` en `shared/utils/formatos.ts`, y en la
vista el pipe `fechaLima`, que la llama. Formatos `'fecha'`, `'fechaHora'` (por defecto) y `'hora'`.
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
| `elegirPalabraSegunCantidad(cantidad, singular, plural)` | Solo la palabra, cuando la cifra va aparte (en negrita) | `(1, 'elegido', 'elegidos')` → `'elegido'` |
| `unirConComasEY(palabras)` | Une una lista como se escribe en español | `['Oro', 'Plata', 'Cobre']` → `'Oro, Plata y Cobre'` |
| `escribirNombreDelUsuario(usuario)` | El nombre con que se muestra a un usuario: el completo o, si no lo tiene, su usuario | nombre `'Rosa Palomino'` → `'Rosa Palomino'`; nombre vacío y usuario `'rpalomino'` → `'rpalomino'` |

Pantallas que ya tienen un atajo de esta función: `escribirCantidadDeIngresos(n)` y
`escribirCantidadDeDiasConLlegadas(n)`, ambas en el calendario.

Otros textos de presentación (`shared/utils/presentacion-evento.ts`):
`textoValor(valor)`, `etiquetaCampo('peso_bruto_tn')` → `'Peso bruto (t)'`,
`textoRegistro(evento)` → `'Ingreso · ING-2027-00001'`, `tonoDeAccion(accion)`,
`escribirUsuarioDelEvento(evento)` → `'admin.prueba'`, o `'Sin sesión'` si no tiene usuario, y
`escribirOperacionDelEvento(evento)` → `'Corrección'`, o `null` si no tiene operación.
Estados de lote (`shared/utils/presentacion-lote.ts`): `presentarEstadoLote(estado)` y
`presentarEstadoDetalle(lote)`.

## 3. Números y toneladas

| Qué | Dónde | Ejemplo |
|---|---|---|
| `escribirToneladas(valor, conUnidad)` | `shared/utils/formatos.ts` | `'32.4'` → `'32.40 t'`. Vacío → `—`. Úsala en el TypeScript; nunca `new ToneladasPipe()` |
| Pipe `toneladas` | `shared/pipes/toneladas.pipe.ts` | `{{ '32.4' \| toneladas }}` → `32.40 t`. Llama a `escribirToneladas` |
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
| `crearPedidoAlServidor<T>()` | `shared/listados/pedido-al-servidor.ts` | Un pedido simple de la pantalla: `pedir(observable)`, `respuesta()`, `cargando()`, `error()`. Cancela el pedido anterior y el que esté en curso al cerrar la pantalla. En M01 evita abrir una ficha anterior al editar usuarios |
| `crearListadoPaginado(...)` | `shared/listados/listado-paginado.ts` | Listado paginado con filtros: `filtrar(cambios)`, `irAPagina(n)`, `pedirPaginaAlServidor()`, `filas()`, `paginaRecibida()`. Cancela la consulta anterior |
| `crearParametros(objeto)` | `core/http/parametros-http.ts` | Objeto → `?clave=valor`, sin lo vacío. `{ anio: 2026, dia: null }` → `?anio=2026` |
| `pedirTodasLasPaginas(http, url)` | `core/http/paginacion.ts` | Todas las páginas de un listado, juntas. Página 1 → [A, B], página 2 → [C] → [A, B, C] |
| `DescargaService` | `core/http/descarga.service.ts` | `obtenerArchivo(url, parametros)` pide un CSV o XLSX con el nombre que manda el servidor; `guardarEnElEquipo(archivo)` lo entrega como descarga |
| `NotificacionService` | `core/notificacion/` | Avisos breves: `mostrarExito(mensaje)`, `mostrarError(mensaje)` y `mostrarRechazo(error)`, que no repite lo que ya avisó el interceptor (403, red, 5xx) |
| `DialogosService` | `core/dialogos/` | `abrirDialogo(componente, contenido)`, `abrirPanelLateral(…)` y `pedirConfirmacion(confirmacion)` → `true` solo si se confirma |
| Servicios del catálogo | `core/catalogo/` | `listarPorPagina(filtro, pagina)`, `listarTodosLosVigentes()` (guardados en memoria, D-F16), `obtenerPorId`, `registrarNuevo`, `actualizarPorId`, `desactivarPorId`, `reactivarPorId` y, en vehículos, `actualizarTara` |
| `TIEMPO_MAXIMO_DE_ESPERA_MS` | `core/http/tiempo-de-espera.interceptor.ts` | 30 s: lo más que se espera una respuesta (D-F54). El interceptor lo aplica a todo pedido; no se escribe en ningún servicio |

Cómo encajan con las páginas, con un pedido de punta a punta: `docs/flujo-de-la-logica.md`.

## 6. Errores

| Qué | Dónde | Para qué |
|---|---|---|
| `comoErrorApi(error)` | `shared/utils/errores.ts` | Cualquier error → `ErrorApi` (`codigo`, `mensaje`, `detalles`). Úsalo en todo `error:` |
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
clases comunes (`.tarjeta`, `.tabla`, `.banda`, `.dato`, `.entrada`, diálogos y panel lateral). En el
teléfono, `.tabla` presenta cada fila como tarjeta, también la fila de total al pie (DEF-F004). La
tabla de cada token, con su tamaño y su uso en la maqueta, está en
[`sistema-visual.md`](sistema-visual.md). Un token nuevo se agrega allí y en su parcial.

---

## 9. Pendientes de unificar

La lógica repetida que se encontró el 12/12/2026 (zona horaria, «hoy» y el mes en curso, mes
anterior y siguiente, pipes creados como constante, plurales con ternario y uniones con «y») quedó
unificada en la etapa R3 (14/12/2026): no queda lógica por unificar. Si aparece una copia nueva,
se anota aquí con su etapa.

Nombres que quedan para la etapa de su módulo (detectados en R4, 15/12/2026):

| Qué | Dónde está hoy | Etapa |
|---|---|---|
| El servicio inyectado se llama `api` | Páginas del catálogo, inicio, listado de ingresos y otras de cada módulo | La de cada módulo (R5 a R12) |
| `confirmarYEjecutar` usa `Parameters<DialogosService['pedirConfirmacion']>[0]` en lugar de `DatosConfirmacion` | `features/catalogo/pages/pagina-catalogo.base.ts` | R6 |
| Letra suelta `i` en el `for` de `estabilizar` | `testing/estabilizar.ts` | R13 |
| `textoValor`, `etiquetaCampo` y `textoRegistro` no empiezan con `escribir…` (detectado en R5) | `shared/utils/presentacion-evento.ts`; los usan la auditoría y el historial del ingreso | R8, junto al historial |
| `?.` y `??` en la plantilla (`resultado()?.mensaje ?? 'Sin resultados'`) | Listado de ingresos | R8 |
| Cifras del mes como tarjetas (`kpi` de la maqueta): la consolidación las mostraría con `app-cifra-inicio`, que hoy es de `consulta` | Consolidación | R8, al llevar `cifra-inicio` a `shared/` |

Estilos que quedan para la etapa de su módulo (detectados en el recorrido de R2, 14/12/2026):

| Qué | Dónde está hoy | Etapa |
|---|---|---|
| Barra de filtros antigua con campos de Material (`.filtros` + `mat-form-field`), en vez de `app-barra-filtros` con `.entrada` (DR-11). La auditoría ya la cambió (R5) | Vehículos y usuarios | R6 y R7 |
| Botones segmentados (30–32 px) y «Limpiar filtros» (34 px) por debajo de 44 px en el teléfono | `app-control-segmentado` y `app-barra-filtros` | R3 dejó sus estilos con tokens; la zona táctil queda como falla a corregir con su prueba (R8, junto al listado de ingresos) |
| Estilos dentro del `.ts` (`styles:`), que el validador no lee: tamaños con `rem` o `font: 600 16px …` | 47 componentes, según el inventario | La de cada módulo, al separar los archivos |

Para volver a buscar repeticiones en un módulo:
`bash skills/refactor-legible-modulo/scripts/inventario.sh features/<modulo>`.
