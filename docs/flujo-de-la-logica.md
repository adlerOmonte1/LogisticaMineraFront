# Cómo fluye la lógica del frontend

**Para qué es esta guía:** para leer o escribir un módulo en orden, parte por parte, como en el
backend se va del modelo al repositorio y al servicio. Explica qué hace cada capa del frontend,
por dónde pasa un pedido al servidor de punta a punta y qué pieza de lo compartido (`shared/`) se
usa en cada paso. Habla de **lógica**, no de estilos (los estilos están en
`skills/codigo-legible/references/sistema-visual.md`).

**Fecha:** 14/12/2026, al cerrar la etapa R3 del refactor (`docs/plan-refactor.md`). Rutas desde
`frontend/src/app/`.

---

## 1. Las capas, en el orden en que se leen

Si conoces el backend, la equivalencia es casi directa. La gran diferencia: **las reglas de
negocio viven en el servidor** (D-08). El frontend no decide si un ingreso es válido ni calcula un
total que el servidor ya calculó; pide, muestra y deja que el servidor responda.

| N.° | Backend (Django) | Frontend (Angular) | Carpeta | Qué hace | Ejemplo |
|---|---|---|---|---|---|
| 1 | Modelo | **Modelo** | `models/` | La forma de los datos que llegan del servidor. Es un espejo del contrato: sus propiedades no se renombran (`dias_con_llegadas`) | `CalendarioMes`, `Ingreso` |
| 2 | Repositorio | **Servicio de datos** | `features/<módulo>/data-access/` | Habla con el servidor: arma la dirección y los parámetros y devuelve la respuesta. No guarda estado ni muestra nada | `ConsultaApiService.obtenerCalendarioDelMes(2026, 12)` |
| 3 | Servicio (reglas) | *(no existe: lo decide el servidor)* | — | — | — |
| 4 | Utilidades | **Lo compartido** | `shared/utils`, `shared/listados`, `shared/formularios`, `shared/pipes` | Fórmulas y piezas que usan todas las pantallas: fechas, textos, formatos, errores y la forma de pedir datos | `obtenerMesEnCursoEnLima(…)`, `PedidoAlServidor` |
| 5 | — | **Dominio del módulo** | `features/<módulo>/domain/` | Reglas de presentación propias de un módulo, sin Angular | `describirEtapas(['Chancado', 'Molienda'])` → `'Chancado y molienda'` |
| 6 | Vista (controlador) | **Página** | `features/<módulo>/pages/` | Coordina: recibe la acción del usuario, pide los datos y guarda lo que la pantalla muestra | `CalendarioPage` |
| 7 | Plantilla | **Componente de presentación** | `features/<módulo>/ui/`, `shared/components/` | Solo muestra lo que recibe y avisa lo que el usuario toca. No pide datos ni navega | `TablaIngresosComponent`, `app-aviso-error` |
| — | Middleware | **Núcleo** | `core/` | Lo que rodea a todas las pantallas: sesión, permisos, interceptores, menú, cabecera | `erroresInterceptor`, `RELOJ` |

**Quién puede usar a quién** (lo vigila el lint):

```
página  →  ui, domain, data-access del mismo módulo
módulo  →  shared/, core/, models/
core/   →  shared/, models/
shared/ →  models/            (nunca core/ ni un módulo)
```

Por eso lo compartido se puede probar solo: no depende de la sesión ni de ninguna pantalla.

---

## 2. Un pedido de punta a punta: el usuario pasa al mes anterior

Pantalla: el calendario de ingresos (M07). El usuario está en diciembre de 2026 y toca «‹».

| Paso | Dónde | Qué pasa | Valores de ejemplo |
|---|---|---|---|
| 1 | Plantilla (`calendario.page.html`) | El botón llama a la acción de la página | `(click)="mostrarMesAnterior()"` |
| 2 | Página (`calendario.page.ts`) | Calcula el mes anterior con la fórmula compartida | `calcularMesAnterior({ anio: 2026, mes: 12 })` → `{ anio: 2026, mes: 11 }` |
| 3 | Página | Pide los datos y **cancela el pedido anterior** si todavía no respondió | `pedirCalendarioAlServidor()` |
| 4 | Servicio de datos | Arma la dirección | `GET /api/v1/consulta/calendario/?anio=2026&mes=11` |
| 5 | Núcleo (interceptores) | Agrega el token de la sesión; si el servidor rechaza, deja el error en una sola forma (`ErrorApi`) | `{ codigo, mensaje, detalles }` |
| 6 | Servidor | Responde con la forma del modelo | `CalendarioMes` con sus `dias` |
| 7 | Página | Guarda la respuesta en un `signal` | `calendarioDelMes.set(respuesta)` |
| 8 | Página (valores calculados) | Lo que depende de ese dato se recalcula solo | `tituloDelMes()` → `'Noviembre 2026'` |
| 9 | Plantilla | Muestra; no calcula | `{{ tituloDelMes() }}` |
| — | Si falla | El error pasa por `comoErrorApi` y la vista muestra el **mensaje literal del servidor** | `app-aviso-error` |

Lo importante del paso 3: si el usuario toca «‹» dos veces rápido, salen dos pedidos. Sin
cancelar, la respuesta del primero (más lenta) podría llegar al final y la pantalla mostraría el
mes equivocado. Eso es una **carrera**, y es lo que resuelven las tres formas de traer datos.

---

## 3. Las tres formas de traer datos (y solo tres)

Todas cancelan el pedido anterior y el que esté en curso al cerrarse la pantalla.

| Caso | Pieza | Dónde |
|---|---|---|
| Un pedido simple de la pantalla | `crearPedidoAlServidor<T>()` | `shared/listados/pedido-al-servidor.ts` |
| Datos que dependen de un `id` de la ruta | `ngOnChanges` pide de nuevo con el id nuevo, usando la pieza de arriba | En la página |
| Un listado paginado con filtros | `crearListadoPaginado(…)` | `shared/listados/listado-paginado.ts` |

**Pedido simple**, como se escribe en una página:

```ts
protected readonly calendario = crearPedidoAlServidor<CalendarioMes>();

private pedirCalendarioAlServidor(): void {
  this.calendario.pedir(this.consultaApi.obtenerCalendarioDelMes(2026, 11));
}
```

Y la vista lee tres datos: `calendario.cargando()` (`true` mientras espera),
`calendario.respuesta()` (lo que llegó) y `calendario.error()` (el rechazo, con su mensaje).

El calendario de hoy hace lo mismo escrito a mano (guarda el pedido en curso y lo cancela antes
del siguiente, como en la sección 2); pasa a esta pieza en la etapa de su módulo (R8).

**Listado paginado:** `listado.filtrar({ rol: 'SUPERVISOR' })` vuelve a la página 1 y pide;
`listado.irAPagina(2)` pide la segunda; `listado.pedirPaginaAlServidor()` repite el pedido actual.
La vista lee `listado.filas()`, `listado.total()`, `listado.cargando()` y `listado.error()`.

**Datos que dependen del id de la ruta** (`/consulta/ingresos/:id`):

```ts
readonly id = input.required<string>(); // el mismo nombre que el parámetro de la ruta

ngOnChanges(): void {
  this.pedirDetalleAlServidor(Number(this.id())); // '331' → 331
}
```

> **Estado al cerrar R3:** las tres piezas existen y tienen pruebas. Las siete pantallas que hoy
> tienen una carrera (auditoría, consolidación, consulta por placa, detalle del ingreso, acciones
> sobre un ingreso, cierre de lotes y cerrar lote) pasan a estas formas en la etapa de su módulo
> (R5 a R12), cada una con su commit `fix` y su prueba.

---

## 4. Lo compartido, pieza por pieza

En el orden en que una página suele necesitarlo.

### 4.1 Fechas y horas de la planta: `shared/utils/fecha-hora.ts`

La planta está en Huánuco: todo se calcula con la hora de Lima, nunca con la del teléfono (D-F17).

| Pieza | Ejemplo |
|---|---|
| `ZONA_HORARIA_DE_LA_PLANTA`, `DESFASE_DE_LA_PLANTA` | `'America/Lima'`, `'-05:00'` |
| `obtenerFechaDeHoyEnLima(ahora)` | a las 23:59 de Lima del 12/12 → `'2026-12-12'` |
| `obtenerMesEnCursoEnLima(ahora)` | el 30/11 a las 22:00 de Lima → `{ anio: 2026, mes: 11 }` |
| `obtenerFechaYHoraDeAhoraEnLima(ahora)` | → `{ fecha: '2026-12-12', hora: '10:30' }` |
| `calcularMesAnterior(mes)`, `calcularMesSiguiente(mes)` | enero 2027 → diciembre 2026 |
| `compararMeses(primero, segundo)` | (nov 2026, ene 2027) → negativo |
| `separarFechaYHoraLima(iso)` | `'2026-12-12T15:30:00Z'` → `{ fecha: '2026-12-12', hora: '10:30' }` |
| `aIsoLima(valor)` | `'2026-11-03T10:30'` → `'2026-11-03T10:30:00-05:00'` |
| `obtenerNombreDelMes(12)` | `'Diciembre'` |

**¿De dónde sale «ahora»?** De `RELOJ` (`core/sesion/reloj.ts`), que la página recibe con
`inject(RELOJ)`. Las fórmulas reciben la hora como dato, en milisegundos, en vez de leer el reloj
ellas mismas: así una prueba puede fijar «son las 23:59 del 31 de diciembre» y comprobar el
resultado.

```ts
private readonly reloj = inject(RELOJ);
const mesEnCurso = obtenerMesEnCursoEnLima(this.reloj()); // { anio: 2026, mes: 12 }
```

### 4.2 Textos: `shared/utils/textos.ts`

| Pieza | Ejemplo |
|---|---|
| `escribirCantidadEnSingularOPlural(n, singular, plural)` | `(1, 'ingreso', 'ingresos')` → `'1 ingreso'`; `(3, …)` → `'3 ingresos'` |
| `elegirPalabraSegunCantidad(n, singular, plural)` | `(1, 'elegido', 'elegidos')` → `'elegido'` (cuando la cifra va aparte, en negrita) |
| `unirConComasEY(palabras)` | `['Oro', 'Plata', 'Cobre']` → `'Oro, Plata y Cobre'` |

La vista no escribe `n === 1 ? 'ingreso' : 'ingresos'`: la página tiene un método con nombre,
por ejemplo `escribirCantidadDeIngresos(n)`, que llama a la función compartida.

### 4.3 Formatos para mostrar: `shared/utils/formatos.ts` y los pipes

| Pieza | Ejemplo |
|---|---|
| `escribirToneladas(valor)` | `'32.4'` → `'32.40 t'`; sin dato → `'—'` |
| `escribirFechaEnLima(valor, formato)` | `'2026-12-12T15:30:00Z'` → `'12/12/2026 10:30'`; con `'hora'` → `'10:30'` |
| Pipes `toneladas` y `fechaLima` | En la vista: `{{ ingreso.peso_neto_tn | toneladas }}` |

Los pipes llaman a esas mismas funciones. Cuando un texto se arma en el TypeScript (por ejemplo,
el subtítulo de un lote), se usa la función, no `new ToneladasPipe()`.

### 4.4 Errores: `shared/utils/errores.ts`

`comoErrorApi(error)` recibe cualquier cosa que llegue a un `error:` y devuelve un `ErrorApi`:

- si ya es el error normalizado del servidor, lo devuelve igual (su `mensaje` se muestra
  **literal**, D-08);
- si es una falla de programación, la registra en la consola y devuelve el aviso de la interfaz
  «No se pudo completar la operación.»

Antes vivía en `core/`; ahora vive en `shared/` y `core/` la usa desde aquí.

### 4.5 Formularios: `shared/formularios/` y `shared/dialogos/`

| Pieza | Qué hace |
|---|---|
| `EnvioFormulario` | Envía, marca «enviando», guarda el error y pinta en cada campo los errores de `detalles` |
| `aplicarErrorEnFormulario(formulario, error)` | Pone el error del servidor en el campo que corresponde (`capacidad_tn`…) |
| `DialogoEnvioBase` | Base de los diálogos que guardan algo: recibe `datosDelDialogo` (título y qué guardar) y se cierra con el resultado |

### 4.6 Componentes compartidos: `shared/components/`

Solo muestran. Reciben datos por `input()` y avisan por `output()`; no inyectan servicios. Los
principales: `app-encabezado-pagina`, `app-aviso-error`, `app-estado-vacio`, `app-marco-listado`,
`app-barra-filtros`, `app-insignia-estado`, `app-visor-imagen`. La lista completa, con qué ofrece
cada uno, está en el catálogo de lo compartido
(`skills/codigo-legible/references/catalogo-compartido.md`).

---

## 5. El orden para leer (o escribir) un módulo

1. **Modelos** (`models/<tema>.model.ts`): qué forma tienen los datos.
2. **Servicio de datos** (`data-access/`): qué pedidos existen y con qué parámetros.
3. **Dominio** (`domain/`), si el módulo lo tiene: sus fórmulas de presentación.
4. **Lo compartido** que use (sección 4): fechas, textos, formatos, errores, la forma de pedir.
5. **Página** (`pages/`), en el orden fijo de la clase:
   1. datos que muestra la pantalla (`signal`);
   2. valores calculados (`computed`);
   3. al abrir y al cerrar la pantalla;
   4. acciones del usuario;
   5. textos y preguntas que usa la vista;
   6. comunicación con el servidor.
6. **Plantilla** (`.html`): solo muestra lo que la página ya calculó.
7. **Componentes de `ui/`**: piezas de presentación del módulo.
8. **Pruebas** (`.spec.ts`), junto a lo que prueban: se leen como frases y fijan la hora con `RELOJ`.

---

## 6. Qué cambió en la etapa R3

- Fechas, horas, textos, formatos y errores están **una sola vez**, en `shared/utils/`, y los
  módulos usan esas funciones: se quitaron 14 plurales con ternario, 6 pipes creados como
  constante, 4 cálculos de «hoy», la zona horaria escrita a mano, 2 navegaciones de mes y 2 formas
  de unir con «y».
- Nueva pieza `PedidoAlServidor`, con pruebas de que una respuesta lenta no pisa a una nueva.
- `shared/` ya no depende de `core/`.
- Los componentes compartidos tienen su `.html` y su `.scss`, con los tokens del sistema visual.
- Nombres que dicen qué hacen: `listado.pedirPaginaAlServidor()` y `listado.paginaRecibida()` (antes
  `cargar()` y `datos()`), `datosDelDialogo` (antes `datos`), el tono `informativo` (antes `info`).
- Todo `shared/` está protegido por las reglas automáticas (lint y validador de estilos).
