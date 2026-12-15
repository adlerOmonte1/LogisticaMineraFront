---
name: codigo-legible
description: Reglas de código legible del frontend Angular de la tesis. Pide nombres de funciones y datos que dicen exactamente qué hacen (nunca `cargar`, `datos` o `base`), fórmulas escritas como receta con un ejemplo de valores, un orden fijo de la clase y una vista que no calcula. Pide también reutilizar desde `shared/` las constantes y fórmulas de fechas, horas, zona horaria, meses, plurales y formatos de toneladas en vez de repetirlas, separar cada componente en `.ts`, `.html` y `.scss`, usar los estilos y fuentes globales (tokens de la maqueta, sin tamaños ni colores escritos a mano) y escribir pruebas que se lean como frases. Úsala siempre que escribas, modifiques, revises o propongas código `.ts` o `.html` bajo `frontend/src/app`, aunque el pedido no mencione legibilidad, nombres, buenas prácticas, SOLID ni refactor. Aplica a componentes, páginas, servicios, funciones, constantes y pruebas.
---

# Código legible

Carga antes `contexto-frontend`. Para refactorizar un módulo entero, sigue además
`refactor-legible-modulo`.

## Para quién se escribe el código

El lector es quien conoce TypeScript básico, como el de un carrito de compras de curso, pero no
Angular a fondo. Tiene que poder abrir un archivo y entender qué hace cada función **por su nombre**,
y cómo calcula cada valor **por su receta**, sin abrir otros diez archivos. La tesis se defiende
con este código, así que leerlo no puede depender de quien lo escribió.

El ejemplo vivo de estas reglas es
`features/consulta/pages/calendario/calendario.page.ts` con su `.html`, más el servicio
`features/consulta/data-access/consulta-api.service.ts`. Léelos antes de tu primer cambio. El plan
que aplica estas reglas a todo el frontend, por etapas, es `docs/plan-refactor.md`.

## Lo que estas reglas no cambian

Estas decisiones las tomó el autor del proyecto:

- **No se reorganizan carpetas** ni se mueven archivos entre `core/`, `shared/`, `models/` y
  `features/` (decisión DR-3 del plan). Lo compartido se agrega a un archivo existente del tema, o a
  uno nuevo en una carpeta existente.
- **No se reescribe desde cero.** Se mejora en el lugar, con las pruebas en verde en cada paso.
- **No se toca el comportamiento** salvo para corregir una falla real, que se informa siempre.
- Siguen en pie las reglas de `frontend-angular`: el servidor manda (D-08), los mensajes del servidor
  se muestran literales, las rutas del servidor no se renombran (D-F13) y nada se borra (D-07).

## Regla 1. Antes de escribir algo, busca si ya existe

Las fechas, horas, meses, días, plurales y formatos de números **parecen propios de una pantalla,
pero los necesitan todas**. Si cada módulo los escribe de nuevo, una corrección (por ejemplo, la
zona horaria) hay que hacerla en cinco lugares, y uno se olvida.

1. Lee `references/catalogo-compartido.md`: lista lo que ya existe en `shared/` con su ejemplo.
2. Busca en el código, con palabras del tema:
   ```bash
   grep -rn "America/Lima\|Intl.DateTimeFormat\|toISOString\|=== 1 ?" frontend/src/app --include='*.ts'
   ```
3. Si ya existe, úsalo. Si existe con un nombre poco claro, úsalo igual y anótalo para el refactor
   de su módulo.

## Regla 2. Dónde va cada constante y cada fórmula

| Si la constante o la fórmula… | Va en… | Ejemplo |
|---|---|---|
| Es universal: calendario, horas, zona horaria, plurales, formatos | `shared/utils/` (`fecha-hora.ts`, `textos.ts`, `decimal.ts`…) | `NOMBRES_DE_LOS_MESES`, `escribirCantidadEnSingularOPlural` |
| La usan dos o más pantallas, de módulos distintos | `shared/utils/`, en el archivo de su tema | `obtenerNombreDelMes(12)` |
| Es regla de presentación de un feature y la usan varias piezas de ese feature | `features/<modulo>/domain/` | `flujo-lote.ts` |
| Solo tiene sentido en una pantalla | Arriba de su archivo, con un comentario | `ALTURA_MINIMA` de las barras del inicio |

Cuando una fórmula que vivía en una pantalla hace falta en una segunda, **se mueve a `shared/` en ese
mismo cambio**, con su prueba, y la primera pantalla pasa a importarla. Copiarla es lo que se quiere
evitar. Un archivo nuevo en `shared/utils/` solo se crea si ningún archivo existente es del tema.

Las listas fijas se declaran `readonly` para que nadie las modifique por error:

```ts
export const NOMBRES_DE_LOS_MESES: readonly string[] = ['Enero', 'Febrero', /* … */ 'Diciembre'];
```

Toda constante o fórmula nueva de `shared/` se agrega a `references/catalogo-compartido.md`. Si no
está en el catálogo, el siguiente no la encuentra.

## Regla 3. Los nombres dicen exactamente qué hacen

Es la regla más importante. Una función llamada `cargar()` obliga a leer su cuerpo para saber qué
carga y de dónde. `pedirCalendarioAlServidor()` no.

| Qué es | Cómo se nombra | Ejemplos |
|---|---|---|
| Acción del usuario (botón, toque) | Verbo + lo que se ve después | `mostrarMesAnterior()`, `mostrarIngresosDelDia(dia)`, `abrirDialogoDeAnulacion(ingreso)` |
| Comunicación con el servidor, en la página | `pedir…AlServidor`, `enviar…AlServidor` | `pedirCalendarioAlServidor()`, `enviarAnulacionAlServidor(motivo)` |
| Pregunta de sí o no | `es…`, `tiene…`, `hay…`, `puede…` | `esElDiaSeleccionado(dia)`, `hayIngresosEnProceso()`, `puedeCerrarElLote()` |
| Cálculo que devuelve un valor | Verbo de la operación + qué | `contarCasillasVaciasAntesDelDia1(anio, mes)`, `calcularPesoNeto(bruto, tara)`, `extraerNumeroDelDia(fecha)` |
| Texto para la vista | `escribir…`, `describir…` | `escribirCantidadDeIngresos(3)`, `describirDiaParaLectorDePantalla(dia)` |
| Dato de la pantalla (`signal`) | Sustantivo que dice qué guarda | `calendarioDelMes`, `mesMostrado`, `diaSeleccionado`, `cargandoCalendario`, `errorDelServidor` |
| Valor calculado (`computed`) | Sustantivo del resultado | `tituloDelMes`, `casillasVaciasAntesDelDia1`, `totalDeToneladas` |
| Constante | MAYÚSCULAS con su contenido | `NOMBRES_CORTOS_DE_LOS_DIAS`, `ZONA_HORARIA_DE_LA_PLANTA` |
| Servicio inyectado | Nombre del servicio sin la palabra `Service` | `consultaApi`, `trazabilidadApi`, `notificacion` |
| Método de un servicio de `data-access/` | `obtener…`, `buscar…`, `listar…`, `exportar…`, `registrar…`, `actualizar…`, `anular…` + qué + cómo | `obtenerDetalleDelIngreso(id)`, `buscarIngresosPorPlacaYFecha(filtro)`, `exportarIngresosEnCsv(filtro)` |

**Nombres que no se usan solos**, porque no dicen nada: `cargar`, `datos`, `data`, `info`, `item`,
`res`, `resp`, `valor`, `procesar`, `manejar`, `hacer`, `ejecutar`, `actualizar` (sin decir qué),
`aux`, `temp`, `base`, `api` (como nombre del servicio inyectado) y las letras sueltas
(`s`, `l`, `t`, `p`, `x`, `e`, `i`), incluidas las de las funciones flecha
(`(l) => l.etapas` pasa a ser `(linea) => linea.etapas`).

Más reglas de nombres:

- El dominio va en español (`Ingreso`, `Lote`, `Destare`). Lo que exige Angular queda como Angular lo
  pide (`ngOnInit`, `signal`, `transform`).
- Mejor largo y claro que corto y ambiguo. Entre dos y seis palabras suele bastar.
- Si para explicar qué hace la función necesitas un "y", probablemente son dos funciones.
- Las propiedades de los modelos **no se renombran**: llegan del servidor en `snake_case` y así se
  quedan (`dias_con_llegadas`).
- Al renombrar algo que se usa en otros archivos, cámbialo **en todos en el mismo cambio**: llamadas,
  pruebas y los textos de `jasmine.createSpyObj(...)`. El compilador marca lo que falte.

## Regla 4. La clase se lee siempre en el mismo orden

```ts
export class CalendarioPage implements OnInit, OnDestroy {
  private readonly consultaApi = inject(ConsultaApiService); // servicios inyectados, primero
  private pedidoEnCurso: Subscription | null = null;         // estado interno que la vista no usa

  // 1. Datos que muestra la pantalla
  // 2. Valores calculados: se vuelven a calcular solos cuando cambian sus datos
  // 3. Al abrir y al cerrar la pantalla
  // 4. Acciones del usuario, en el orden en que aparecen en pantalla
  // 5. Textos y preguntas que usa la vista
  // 6. Comunicación con el servidor
}
// Fórmulas de apoyo que no usan Angular, exportadas y con su propia prueba
```

Los comentarios numerados se escriben en el archivo. Son el índice para quien lo abre por primera
vez. Una sección vacía se omite.

## Regla 5. Las fórmulas se escriben como una receta

Un paso por línea, variables intermedias con nombre y un comentario con un **ejemplo de valores
reales**. Se usan `for` e `if`. No se usan `reduce`, `flatMap`, ternarios anidados ni cadenas de más
de dos métodos.

```ts
// Antes: correcto, pero hay que descifrarlo
return (new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay() + 6) % 7;

// Ahora: se lee de arriba abajo
// getUTCDay() numera los días así: 0 = domingo, 1 = lunes, …, 6 = sábado.
const primerDiaDelMes = new Date(Date.UTC(anio, mes - 1, 1));
const diaDeLaSemana = primerDiaDelMes.getUTCDay();
if (diaDeLaSemana === 0) {
  return 6; // el domingo es la última columna: van 6 casillas vacías antes
}
return diaDeLaSemana - 1; // lunes → 0, martes → 1, …, sábado → 5
```

Se permiten `map` y `filter` de una sola línea, con un parámetro de nombre completo:
`ingresos.filter((ingreso) => ingreso.estado === 'REGISTRADO')`.

Una fórmula con lógica propia, que no usa Angular, va **fuera de la clase**, exportada y con su
prueba. Una de una o dos líneas que solo usa esa pantalla puede quedar como método.

## Regla 6. Pocas herramientas de Angular, y tres formas de traer datos

En páginas y componentes se usan `signal`, `computed`, `input`, `output`, `inject`,
`ngOnInit`/`ngOnChanges`/`ngOnDestroy` y `subscribe({ next, error })`. Los datos del servidor se
traen de **una de tres formas**, y todas cancelan el pedido anterior para que una respuesta lenta no
pise a una nueva (hoy 7 páginas tienen esa falla):

| Caso | Forma |
|---|---|
| Pedido simple de la pantalla | `crearPedidoAlServidor<T>()` de `shared/listados/pedido-al-servidor.ts`: `pedir(observable)`, `respuesta()`, `cargando()`, `error()` |
| Datos que dependen de una entrada de ruta (`id`) | `ngOnChanges` pide de nuevo con el id nuevo, con cancelación. No un `effect`: si se quita el `effect` sin esto, la página deja de recargar al pasar de un id a otro sin salir |
| Listado paginado con filtros | `crearListadoPaginado` de `shared/listados/` |

El patrón explícito, que `PedidoAlServidor` encapsula (algunas páginas todavía lo usan, hasta la etapa de su módulo):

```ts
private pedirCalendarioAlServidor(): void {
  this.cancelarPedidoEnCurso();
  this.cargandoCalendario.set(true);
  this.errorDelServidor.set(null);
  this.pedidoEnCurso = this.consultaApi.obtenerCalendarioDelMes(/* … */).subscribe({
    next: (calendario) => {
      this.calendarioDelMes.set(calendario);
      this.cargandoCalendario.set(false);
    },
    error: (error: unknown) => {
      this.errorDelServidor.set(comoErrorApi(error));
      this.cargandoCalendario.set(false);
    },
  });
}

private cancelarPedidoEnCurso(): void {
  if (this.pedidoEnCurso !== null) {
    this.pedidoEnCurso.unsubscribe();
    this.pedidoEnCurso = null;
  }
}
// y en ngOnDestroy(): this.cancelarPedidoEnCurso();
```

Para datos que dependen del id de la ruta, el punto de entrada es `ngOnChanges`, que Angular llama
al abrir la pantalla y cada vez que la ruta trae otro id:

```ts
readonly id = input.required<string>(); // llega de la ruta /consulta/ingresos/:id; no se renombra

ngOnChanges(): void {
  this.pedirDetalleAlServidor(Number(this.id())); // '331' → 331
}
```

Su prueba cambia el id dos veces con `fixture.componentRef.setInput('id', …)` y comprueba que se
muestra el último. El nombre del `input()` debe coincidir con el parámetro de la ruta (`:id`): si no,
llega `undefined` sin error de compilación.

`effect`, `untracked`, `toSignal`, `toObservable` y los operadores de RxJS (`pipe`, `switchMap`,
`debounceTime`, `tap`) van en servicios y ayudas de `shared/`, con un comentario que diga por qué
hacen falta. Si una página ya los usa y se puede pasar al patrón de arriba sin cambiar su
comportamiento, se pasa. Si no se puede, se dejan, con un comentario.

## Regla 7. La vista no calcula

La plantilla muestra, no decide. No lleva ternarios, operaciones, textos armados, `??` ni cadenas
de `?.`. Cada texto o decisión tiene un nombre en el `.ts`.

```html
<!-- Antes -->
{{ dia.ingresos }} {{ dia.ingresos === 1 ? 'ingreso' : 'ingresos' }}
<!-- Ahora -->
{{ escribirCantidadDeIngresos(dia.ingresos) }}
```

Se permite una comparación simple de un solo valor (`@if (resumen.en_proceso > 0)`,
`[class.dia--con-llegadas]="dia.ingresos > 0"`) y los pipes de formato (`| toneladas`,
`| fechaLima`). Los atributos `data-prueba` son para las pruebas: se conservan, y uno que ninguna
prueba usa se puede quitar después de confirmarlo con `grep`.

## Regla 8. Los comentarios explican con un ejemplo

Cada función lleva arriba qué hace y un ejemplo con valores reales (`'2026-12-09' → 9`). Las líneas
con un paso no obvio llevan al lado el valor que producen (`// 'Diciembre'`). Se conservan las
referencias a la tesis (HU-M07-03, CA05, D-08, RNF-M07-11): conectan el código con el requisito. No
se comenta lo que el código ya dice (`// suma 1` sobre `total + 1`).

## Regla 9. Tipos simples en las páginas

En páginas y componentes se usan los tipos de `models/` tal cual. Los tipos avanzados (`Pick`,
`Omit`, `Record` con claves calculadas, tipos condicionales) quedan en `models/` o en `domain/`, con
un nombre que diga qué representan.

## Regla 10. Las pruebas se leen como frases

Las pruebas siguen las mismas reglas de nombres. Están en `references/pruebas-legibles.md`, con un
ejemplo antes y después. En resumen:

- Una ayuda se nombra por lo que hace: `abrirCalendarioConServidorFalso()`, no `pagina()`.
- El nombre del `it(...)` es una frase con su criterio: `'abre en el mes en curso (CA01)'`.
- Primero se preparan los datos, luego se actúa y al final se comprueba, con una línea en blanco
  entre cada parte.
- Una comprobación nunca se debilita para que una prueba pase. Si cambió el comportamiento a
  propósito, se explica en el informe.

## Regla 11. Tamaños

Son orientativos; al pasarlos, conviene partir:

| Pieza | Hasta | Al pasarlo |
|---|---|---|
| Función o método | ~30 líneas | Sacar pasos a funciones con nombre |
| Clase de página o componente | ~250 líneas de TypeScript | Sacar un componente de `ui/` o fórmulas a `domain/` |
| Plantilla | ~120 líneas | Sacar un componente de `ui/` |

## Regla 12. Cada componente en sus archivos, con los estilos globales

Tener TypeScript, HTML y CSS en un solo archivo fue un atajo por apuro (43 componentes) y se
corrige. Cada componente vive así:

```
calendario.page.ts       la lógica, en el orden de la Regla 4
calendario.page.html     la vista, sin cálculos (Regla 7)
calendario.page.scss     solo la disposición propia del componente; si no tiene, no existe
calendario.page.spec.ts  sus pruebas, junto a la pantalla
```

No se usan `template:` ni `styles:` dentro del `.ts`. Al separar un componente, la plantilla se
mueve **entera y sin retocar** en un commit, y se mejora en otro. Así el diff demuestra que no se
perdió nada (por ejemplo, un `aria-label`).

**Los estilos son globales.** El sistema visual vive en `src/styles/` y sale de la maqueta
(`../LogisticaMinera/Mockup/index.html`): colores, escala de letra, espacios, radios, sombras y
puntos de corte. Un componente **nunca** escribe:

| No se escribe | Se usa |
|---|---|
| `font-size: 13px`, `0.8rem`, `font: 600 16px …` | `var(--letra-pequena)`, `var(--letra-base)`… (escala de la maqueta, base 14 px); íconos con `var(--icono-…)` |
| `font-family: …` | La tipografía global (Barlow; Barlow Semi Condensed para cifras y títulos) |
| `#1c1a17`, `#ffffff` | `var(--label)`, `var(--surface)`… (variables de la maqueta) |
| `@media (max-width: 767px)` | `@include telefono { … }`, `@include barra-compacta`, `@include columnas-apiladas` (760, 1100 y 1180 px) |
| `border-radius: 14px` | `var(--radio-control)`, `var(--radio-tarjeta)`… (radios de la maqueta: 1 a 8 px) |
| `::ng-deep`, `!important` | Una clase global en `src/styles/componentes/` |

Antes de escribir CSS en un componente, busca si ya hay una clase global que lo resuelva (`.tarjeta`,
`.tabla`, `.banda`, `.dato`, `.formulario`, `.filtros`, `.entrada`, `.panel-lateral`…). Las clases
siguen el estilo BEM en español que ya usa el proyecto (`.dia__numero`, `.dia--elegido`).

Qué token o pieza usar, con su tamaño y dónde lo usa la maqueta, está en
`references/sistema-visual.md`. Los tokens se leen con `var(--…)` sin importar nada; el único parcial
que un componente importa es `@use 'puntos-de-corte' as *;`, porque solo trae mixins.

**Responsivo:** toda pantalla funciona a 360 px sin desplazamiento horizontal, con zonas táctiles de
al menos 44 px, y se revisa también a 768 y 1280 px.

## SOLID y patrones de diseño

Qué significa cada principio en este frontend, qué lo incumple hoy, cómo se verifica, y qué patrones
se usan, se adoptan o se evitan: `references/solid-y-patrones.md`. En corto:

- **Una responsabilidad:** cada función hace una cosa y su nombre la dice. El servicio solo habla con
  el servidor, la página coordina y `ui/` solo muestra (no inyecta servicios ni navega).
- **Abierto a extender:** una fórmula compartida o un token se usan desde un módulo nuevo sin
  copiarlos ni tocarlos.
- **Liskov:** una clase hija de una de las cuatro bases respeta lo que la base promete.
- **Segregación de interfaces:** cada componente recibe solo lo que dibuja; hay un servicio por
  módulo.
- **Inversión de dependencias:** la página recibe el servicio con `inject` y la hora con `RELOJ`;
  `shared/` no depende de `core/`.

## Antes de dar por terminado un cambio

- [ ] Busqué en el catálogo y en el código antes de crear constantes o fórmulas.
- [ ] Nada de fechas, horas, meses, plurales o formatos quedó repetido. Lo nuevo de `shared/` está en el catálogo.
- [ ] Ninguna función, dato ni ayuda de prueba tiene un nombre de la lista de prohibidos.
- [ ] La clase sigue el orden de la Regla 4, con sus comentarios numerados.
- [ ] Ninguna fórmula usa `reduce`, `flatMap` ni ternarios anidados. Cada una tiene su ejemplo de valores.
- [ ] La plantilla no tiene ternarios, operaciones ni textos armados.
- [ ] Los pedidos usan una de las tres formas de la Regla 6 y se cancelan al pedir de nuevo y al cerrar.
- [ ] El componente tiene su `.html` (y su `.scss` si lo necesita): nada de `template:` ni `styles:`.
- [ ] Ningún tamaño de letra, color, radio, fuente ni punto de corte escrito a mano.
- [ ] La pantalla funciona a 360, 768 y 1280 px.
- [ ] Pasaron `npx prettier --check`, `npx ng lint`, `npm run test:ci` y `npx ng build`.
