# Cómo funciona el calendario, de punta a punta

**Para quién:** quien revisa el piloto y quiere entender el código sin conocer Angular a fondo.
**Pantalla:** Calendario de llegadas (HU-M07-03), en `features/consulta/`.
**Estado:** 556 pruebas en verde, lint en 0, build de producción correcto. Nada commiteado.

## En resumen

Este documento sigue un clic desde que el usuario lo hace hasta que la pantalla se redibuja.
Explica qué hace cada función importante, cómo la llama el HTML y de dónde salen los datos.
Al final explica qué es `consulta-pantallas.spec.ts`, el archivo de pruebas.

Tras tu revisión cambiaron cuatro cosas:

| Lo que preguntaste | Qué se hizo |
|---|---|
| ¿Las constantes de días y meses deberían ser globales? | Sí. Los meses ya estaban repetidos en el selector de periodo de la consolidación. Ahora los dos usan la misma lista, que está en `shared/utils/fecha-hora.ts` |
| ¿Se considera el año bisiesto? | Sí, en el servidor y en el cliente. Se agregó una prueba con febrero y marzo de 2028 |
| Los nombres del servicio (`exportar`, `detalleIngreso`, `calendario`, `inicio`) no se entienden | Se renombraron las siete funciones del servicio con la misma regla del calendario (sección 6) |
| ¿Qué es `consulta-pantallas.spec.ts`? | Son las pruebas automáticas de cuatro pantallas. Se explica en la sección 8 |

---

## 1. Los tres archivos del calendario y quién habla con quién

| Archivo | Qué contiene | A quién llama |
|---|---|---|
| `pages/calendario/calendario.page.html` | Lo que se ve: botones, cuadrícula, resumen | A las funciones y datos del `.ts` |
| `pages/calendario/calendario.page.ts` | Los datos de la pantalla y lo que pasa al tocar algo | Al servicio de consulta |
| `data-access/consulta-api.service.ts` | El único lugar que habla con el servidor de consulta | Al servidor: `GET /api/v1/consulta/calendario/` |

Hay además dos ayudas compartidas que cualquier pantalla puede usar:

| Archivo | Qué ofrece |
|---|---|
| `shared/utils/fecha-hora.ts` | `NOMBRES_DE_LOS_MESES`, `NOMBRES_CORTOS_DE_LOS_DIAS`, `obtenerNombreDelMes(mes)`, `separarFechaYHoraLima(...)` |
| `shared/utils/textos.ts` | `escribirCantidadEnSingularOPlural(cantidad, singular, plural)` |

La regla es que **el HTML nunca habla con el servidor**. El HTML llama al `.ts`, el `.ts` llama al
servicio y el servicio llama al servidor. La respuesta vuelve por el mismo camino.

---

## 2. Un clic de principio a fin: «Mes anterior»

Supongamos que la pantalla muestra **diciembre de 2026** y el usuario toca la flecha izquierda.

| Paso | Dónde pasa | Qué pasa |
|---|---|---|
| 1 | HTML | El botón tiene `(click)="mostrarMesAnterior()"`. Al tocarlo, Angular llama a esa función del `.ts` |
| 2 | `.ts` → `mostrarMesAnterior()` | Calcula el mes anterior: 12 − 1 = 11. Como no es 0, el año sigue siendo 2026 |
| 3 | `.ts` → `mostrarMes(2026, 11)` | Guarda el año y el mes nuevos, quita el día seleccionado y pide los datos |
| 4 | `.ts` → `pedirCalendarioAlServidor()` | Cancela el pedido anterior si aún no respondió, enciende la barra de carga y llama al servicio |
| 5 | Servicio → `obtenerCalendarioDelMes(2026, 11, null)` | Arma la dirección `GET /api/v1/consulta/calendario/?anio=2026&mes=11` y la envía. El `null` del día no viaja |
| 6 | Servidor (Django) | Cuenta los ingresos de cada día de noviembre y responde con los 30 días y el resumen |
| 7 | `.ts` → `next:` | Guarda la respuesta en `calendarioDelMes` y apaga la barra de carga |
| 8 | HTML | Se redibuja **solo**: título «Noviembre de 2026», 6 casillas vacías y los 30 días |

El paso 8 no necesita ninguna orden. El HTML usa `calendarioDelMes()` y, cuando ese dato cambia,
Angular vuelve a dibujar lo que depende de él. Para eso sirven los `signal`, que se explican en
la sección 4.

El mismo recorrido, en código:

```html
<!-- calendario.page.html — el botón (sin los atributos de prueba) -->
<button mat-icon-button type="button" aria-label="Mes anterior" (click)="mostrarMesAnterior()">
  <mat-icon>chevron_left</mat-icon>
</button>
```

```ts
// calendario.page.ts — paso 2
protected mostrarMesAnterior(): void {
  let anio = this.anioMostrado();   // 2026
  let mes = this.mesMostrado() - 1; // 12 - 1 = 11
  if (mes === 0) {
    // Antes de enero viene diciembre del año anterior
    mes = 12;
    anio = anio - 1;
  }
  this.mostrarMes(anio, mes);       // mostrarMes(2026, 11)
}

// paso 3
private mostrarMes(anio: number, mes: number): void {
  this.anioMostrado.set(anio);      // guarda 2026
  this.mesMostrado.set(mes);        // guarda 11
  this.diaSeleccionado.set(null);   // ya no hay día tocado
  this.pedirCalendarioAlServidor();
}
```

```ts
// consulta-api.service.ts — paso 5
obtenerCalendarioDelMes(
  anio: number,
  mes: number,
  dia: number | null = null,
): Observable<CalendarioMes> {
  return this.http.get<CalendarioMes>(`${this.urlDeConsulta}calendario/`, {
    // { anio: 2026, mes: 11, dia: null } → ?anio=2026&mes=11
    params: crearParametros({ anio, mes, dia }),
  });
}
```

`crearParametros` (en `core/http/parametros-http.ts`) convierte el objeto en la parte `?anio=…&mes=…`
de la dirección y **omite lo vacío** (`null`, `undefined` o texto vacío). Por eso, sin día
seleccionado, `dia` no se envía. Con el día 3 seleccionado, la dirección sería
`?anio=2026&mes=11&dia=3`.

---

## 3. Cómo el HTML usa el `.ts`: las cinco formas

Todo lo que el HTML usa del `.ts` aparece de una de estas cinco formas:

| Forma | Ejemplo del calendario | Qué significa | Equivalente en el carrito |
|---|---|---|---|
| `{{ … }}` | `{{ tituloDelMes() }}` | Escribe el valor en pantalla | `{{ total }}` |
| `(evento)="…"` | `(click)="mostrarIngresosDelDia(dia)"` | Al tocar, llama a esa función | `(click)="eliminar(item)"` |
| `[propiedad]="…"` | `[class.dia--elegido]="esElDiaSeleccionado(dia)"` | Pone la clase CSS si la respuesta es `true` | `[disabled]="!hayStock"` |
| `@if` / `@for` | `@for (dia of calendario.dias; track dia.fecha)` | Repite o muestra un bloque | `*ngFor` / `*ngIf` |
| `\| pipe` | `{{ dia.toneladas \| toneladas }}` | Da formato: `'13.2'` → `13.20 t` | `\| currency` |

`@if` y `@for` son la forma nueva de `*ngIf` y `*ngFor`. Hacen lo mismo. `track dia.fecha` le dice
a Angular cómo reconocer cada día, para que al redibujar no rehaga las casillas que no cambiaron.

### Cada parte del HTML y la función que la alimenta

| Lo que se ve | En el HTML | En el `.ts` |
|---|---|---|
| Botón «Mes actual» | `(click)="mostrarMesActual()"` | `mostrarMesActual()` |
| Barra de carga | `@if (cargandoCalendario())` | `cargandoCalendario` (signal) |
| Aviso de error | `[error]="errorDelServidor()"` | `errorDelServidor` (signal) |
| Flechas | `(click)="mostrarMesAnterior()"` y `(click)="mostrarMesSiguiente()"` | Las dos funciones del mismo nombre |
| Título «Diciembre de 2026» | `{{ tituloDelMes() }}` | `tituloDelMes` (computed) |
| Resumen «4 ingresos · 42.40 t · 3 días con llegadas» | `{{ escribirCantidadDeIngresos(...) }}` y `{{ escribirCantidadDeDiasConLlegadas(...) }}` | Las dos funciones del mismo nombre |
| Encabezados Lun … Dom | `@for (nombre of nombresCortosDeLosDias; ...)` | `NOMBRES_CORTOS_DE_LOS_DIAS` (compartida) |
| Casillas en blanco antes del día 1 | `@for (casilla of casillasVaciasAntesDelDia1(); ...)` | `casillasVaciasAntesDelDia1` (computed) |
| Número del día | `{{ extraerNumeroDelDia(dia.fecha) }}` | `extraerNumeroDelDia(fecha)` |
| Borde dorado del día tocado | `[class.dia--elegido]="esElDiaSeleccionado(dia)"` | `esElDiaSeleccionado(dia)` |
| Lo que lee el lector de pantalla | `[attr.aria-label]="describirDiaParaLectorDePantalla(dia)"` | `describirDiaParaLectorDePantalla(dia)` |
| Tocar un día | `(click)="mostrarIngresosDelDia(dia)"` | `mostrarIngresosDelDia(dia)` |
| Lista «Día 3» con sus ingresos | `@if (calendario.dia; as dia)` | Lo trae el servidor cuando se pidió un día |

---

## 4. Las piezas del `.ts`, en el orden en que aparecen

El archivo siempre se lee en el mismo orden, con un comentario numerado en cada parte:

```ts
// 1. Datos que muestra la pantalla
// 2. Valores calculados
// 3. Al abrir y al cerrar la pantalla
// 4. Acciones del usuario, en el orden en que aparecen en pantalla
// 5. Textos y preguntas que usa la vista
// 6. Comunicación con el servidor
```

### Parte 1: los datos son `signal`

Un `signal` es **una caja con un valor**. Se lee con paréntesis y se cambia con `.set(...)`:

```ts
protected readonly mesMostrado = signal(0); // la caja empieza con 0

this.mesMostrado();      // leer: devuelve 11
this.mesMostrado.set(12); // cambiar: ahora guarda 12
```

La diferencia con una variable común: cuando cambia un `signal`, Angular redibuja **solo** lo que
lo usa. En el carrito había que acordarse de recalcular el total después de cada cambio. Aquí no.

| Dato | Qué guarda | Ejemplo |
|---|---|---|
| `anioMostrado` | El año que se ve | `2026` |
| `mesMostrado` | El mes que se ve (1 a 12) | `12` |
| `calendarioDelMes` | Lo que respondió el servidor | Los 31 días con sus ingresos, o `null` antes de la primera respuesta |
| `diaSeleccionado` | El día tocado | `9`, o `null` si no se tocó ninguno |
| `cargandoCalendario` | Si se espera al servidor | `true` / `false` |
| `errorDelServidor` | El error que respondió el servidor | `null` si todo salió bien |

Hay además un dato que **no** es `signal`: `pedidoEnCurso`. La vista no lo muestra; solo sirve para
poder cancelar un pedido (sección 5.2).

### Parte 2: los valores calculados son `computed`

Un `computed` es **un valor que se calcula a partir de otros y se recalcula solo** cuando cambian:

```ts
/** Ejemplo: año 2026 y mes 12 → «Diciembre de 2026». */
protected readonly tituloDelMes = computed(() => {
  if (this.anioMostrado() === 0) {
    return ''; // todavía no se eligió ningún mes
  }
  const nombreDelMes = obtenerNombreDelMes(this.mesMostrado()); // 'Diciembre'
  return `${nombreDelMes} de ${this.anioMostrado()}`;
});
```

Cuando `mostrarMes(2026, 11)` cambia `mesMostrado` a 11, el título pasa solo a «Noviembre de 2026».
Nadie llama a `tituloDelMes` a mano.

`() => { … }` es **una función sin nombre**. Se lee: «cuando haga falta el título, haz esto».
Equivale a `function () { … }`.

### Parte 3: al abrir y al cerrar

| Función | Cuándo la llama Angular | Qué hace |
|---|---|---|
| `ngOnInit()` | Al abrir la pantalla | `mostrarMesActual()` |
| `ngOnDestroy()` | Al salir de la pantalla | `cancelarPedidoEnCurso()`, para no esperar una respuesta que ya nadie verá |

Son las mismas que el carrito usaba con `implements OnInit`.

---

## 5. Las funciones importantes, una por una

### 5.1 `contarCasillasVaciasAntesDelDia1(anio, mes)`: la más difícil

**Para qué:** la cuadrícula empieza en lunes. Si el día 1 cae miércoles, antes van dos casillas
vacías (lunes y martes).

```ts
export function contarCasillasVaciasAntesDelDia1(anio: number, mes: number): number {
  // getUTCDay() numera los días así: 0 = domingo, 1 = lunes, …, 6 = sábado.
  // Se usa UTC para que la zona horaria del teléfono no mueva el día.
  const primerDiaDelMes = new Date(Date.UTC(anio, mes - 1, 1));
  const diaDeLaSemana = primerDiaDelMes.getUTCDay();
  if (diaDeLaSemana === 0) {
    return 6; // el domingo es la última columna: van 6 casillas vacías antes
  }
  return diaDeLaSemana - 1; // lunes → 0, martes → 1, …, sábado → 5
}
```

**Paso a paso con noviembre de 2026:**

1. `Date.UTC(2026, 10, 1)` arma el 1 de noviembre. JavaScript cuenta los meses desde 0, por eso va
   `mes - 1` = 10.
2. `getUTCDay()` devuelve `0`, porque ese día es domingo.
3. Como es `0`, la función devuelve `6`: el domingo va en la séptima columna y antes quedan 6 vacías.

| El día 1 cae… | `getUTCDay()` | Casillas vacías |
|---|---|---|
| Lunes | 1 | 0 |
| Martes | 2 | 1 |
| Miércoles | 3 | 2 |
| Jueves | 4 | 3 |
| Viernes | 5 | 4 |
| Sábado | 6 | 5 |
| Domingo | 0 | 6 |

**¿Y por qué va fuera de la clase?** Porque tiene lógica de verdad y no usa nada de Angular. Así se
prueba sola, con años y meses concretos, sin abrir la pantalla.

**Quién la usa:** el valor calculado `casillasVaciasAntesDelDia1`. Ese valor convierte el número en
una lista, porque `@for` necesita algo que recorrer: `6` → `[1, 2, 3, 4, 5, 6]`, y la vista dibuja
una casilla vacía por cada elemento.

### 5.2 `pedirCalendarioAlServidor()`: pedir y esperar la respuesta

```ts
private pedirCalendarioAlServidor(): void {
  this.cancelarPedidoEnCurso();          // si había un pedido sin respuesta, se descarta
  this.cargandoCalendario.set(true);     // la vista muestra la barra de carga
  this.errorDelServidor.set(null);       // se borra el error anterior

  this.pedidoEnCurso = this.consultaApi
    .obtenerCalendarioDelMes(this.anioMostrado(), this.mesMostrado(), this.diaSeleccionado())
    .subscribe({
      next: (calendario) => {             // el servidor respondió bien
        this.calendarioDelMes.set(calendario);
        this.cargandoCalendario.set(false);
      },
      error: (error: unknown) => {        // el servidor respondió con error, o no hubo red
        this.errorDelServidor.set(comoErrorApi(error));
        this.cargandoCalendario.set(false);
      },
    });
}
```

| Palabra | Qué significa |
|---|---|
| `Observable` | Lo que devuelve el servicio: **una respuesta que llegará más tarde**. Nada se envía hasta que alguien hace `subscribe` |
| `subscribe({ next, error })` | «Envía el pedido y, cuando responda, haz esto». Es lo mismo que hacía el carrito |
| `next` | Lo que se hace si sale bien. Recibe la respuesta: aquí, `calendario` |
| `error` | Lo que se hace si falla. `comoErrorApi` deja el error en la forma `codigo / mensaje / detalles` del servidor, y la vista muestra el `mensaje` tal cual |
| `Subscription` | Lo que devuelve `subscribe`: un control del pedido, que sirve para cancelarlo |

**Por qué se cancela el pedido anterior.** Sin cancelarlo, podía pasar esto:

| Momento | Qué ocurre |
|---|---|
| 0,0 s | El usuario toca «anterior»: se pide octubre, que tarda |
| 0,2 s | Toca «siguiente»: se pide noviembre, que responde rápido |
| 0,3 s | Llega noviembre y la pantalla lo muestra |
| 2,0 s | Llega octubre **tarde** y la pantalla muestra octubre, aunque el usuario pidió noviembre |

Ahora, al pedir noviembre, se cancela el pedido de octubre y su respuesta se ignora. Se probó en
el navegador: el pedido de octubre quedó cancelado (`ERR_ABORTED`) y la pantalla se quedó en
noviembre.

### 5.3 `mostrarIngresosDelDia(dia)`: tocar un día

```ts
protected mostrarIngresosDelDia(dia: DiaCalendario): void {
  this.diaSeleccionado.set(this.extraerNumeroDelDia(dia.fecha)); // '2026-12-03' → 3
  this.pedirCalendarioAlServidor();                              // ahora con ?dia=3
}
```

`dia` es una de las casillas que mandó el servidor, por ejemplo
`{ fecha: '2026-12-03', ingresos: 2, toneladas: '13.20', con_en_proceso: true, con_anulados: false }`.
El servidor vuelve a enviar el mes, y además el bloque `dia` con los ingresos del día 3. El HTML lo
muestra con `@if (calendario.dia; as dia)`.

### 5.4 `describirDiaParaLectorDePantalla(dia)`: armar un texto por partes

```ts
protected describirDiaParaLectorDePantalla(dia: DiaCalendario): string {
  const numeroDelDia = this.extraerNumeroDelDia(dia.fecha);               // 5
  const cantidadDeIngresos = this.escribirCantidadDeIngresos(dia.ingresos); // '1 ingreso'
  const partes = [`${numeroDelDia}: ${cantidadDeIngresos}`];              // ['5: 1 ingreso']
  if (dia.ingresos > 0) {
    partes.push(`${dia.toneladas} t`);                                    // + '9.00 t'
  }
  if (dia.con_en_proceso) {
    partes.push('con ingresos en proceso');
  }
  if (dia.con_anulados) {
    partes.push('con anulados');                                          // + 'con anulados'
  }
  return partes.join(', ');                                               // '5: 1 ingreso, 9.00 t, con anulados'
}
```

`partes` es una lista de frases. `push` agrega una frase al final y `join(', ')` las une con coma.
Una persona ciega que usa lector de pantalla escucha esa frase al llegar a la casilla; el requisito
RNF-M07-11 pide que la información no dependa solo del color.

### 5.5 `escribirCantidadEnSingularOPlural(cantidad, singular, plural)`: compartida

```ts
export function escribirCantidadEnSingularOPlural(cantidad: number, singular: string, plural: string): string {
  if (cantidad === 1) {
    return `1 ${singular}`;
  }
  return `${cantidad} ${plural}`;
}
```

| Llamada | Resultado |
|---|---|
| `escribirCantidadEnSingularOPlural(1, 'ingreso', 'ingresos')` | `'1 ingreso'` |
| `escribirCantidadEnSingularOPlural(3, 'ingreso', 'ingresos')` | `'3 ingresos'` |
| `escribirCantidadEnSingularOPlural(1, 'día con llegadas', 'días con llegadas')` | `'1 día con llegadas'` |

Antes el resumen escribía «1 días con llegadas». La pantalla tiene dos atajos con nombre propio,
`escribirCantidadDeIngresos` y `escribirCantidadDeDiasConLlegadas`, para que el HTML no repita las
palabras.

### 5.6 `mostrarMesActual()`: qué mes es hoy, con la hora de Lima

```ts
protected mostrarMesActual(): void {
  const fechaDeHoy = separarFechaYHoraLima(new Date().toISOString()).fecha; // '2026-12-12'
  const anio = Number(fechaDeHoy.slice(0, 4)); // los caracteres 0 a 3: '2026' → 2026
  const mes = Number(fechaDeHoy.slice(5, 7));  // los caracteres 5 y 6: '12' → 12
  this.mostrarMes(anio, mes);
}
```

Se usa la hora de Lima. `new Date().toISOString()` da la hora UTC, que va 5 horas adelante: sin la
conversión, el 31 de diciembre a las 8 p. m. de Lima ya sería 1 de enero, y el calendario abriría
en enero.

---

## 6. El servicio `ConsultaApiService`

### Qué es un servicio

Es una clase que **solo habla con el servidor**. No dibuja nada ni guarda lo que muestra la pantalla.
En el carrito había un único `apiService` para todo. Aquí hay uno por módulo, y este es el de
consulta (M07). Cada función corresponde a una dirección del servidor.

### Nombres antes y ahora

| Antes | Ahora | Dirección del servidor | Quién la usa |
|---|---|---|---|
| `buscar(filtro, pagina)` | `buscarIngresosPorPlacaYFecha(filtro, pagina)` | `GET consulta/ingresos/?placa=…&fecha=…` | Consulta por placa y fecha |
| `listar(filtro, pagina)` | `listarIngresosConFiltros(filtro, pagina)` | `GET consulta/ingresos/?estado=…` | Listado de ingresos |
| `exportar(filtro)` | `exportarIngresosEnCsv(filtro)` | `GET consulta/ingresos/exportar/` | Botón «Exportar» del listado |
| `detalleIngreso(id)` | `obtenerDetalleDelIngreso(id)` | `GET consulta/ingresos/331/` | Detalle del ingreso y vista previa |
| `ticketIngreso(id)` | `obtenerImagenDelTicket(id)` | `GET consulta/ingresos/331/ticket/` | Foto del ticket |
| `calendario(anio, mes, dia)` | `obtenerCalendarioDelMes(anio, mes, dia)` | `GET consulta/calendario/?anio=…&mes=…` | Calendario |
| `inicio()` | `obtenerResumenDelInicio()` | `GET consulta/inicio/` | Pantalla de inicio |
| `base` | `urlDeConsulta` | `/api/v1/consulta/` | Dentro del servicio |

**La regla para los nombres del servicio:**

| Empieza con | Cuándo | Ejemplo |
|---|---|---|
| `obtener…` | Trae un dato concreto | `obtenerDetalleDelIngreso(331)` |
| `buscar…` | Busca con criterios que escribe el usuario | `buscarIngresosPorPlacaYFecha(...)` |
| `listar…` | Trae una lista paginada con filtros | `listarIngresosConFiltros(...)` |
| `exportar…` | Descarga un archivo | `exportarIngresosEnCsv(...)` |

Después del verbo va **qué** se trae (`DetalleDelIngreso`, `CalendarioDelMes`) y, si hace falta,
**cómo** (`PorPlacaYFecha`, `EnCsv`). Los cambios llegaron a las cinco pantallas de consulta y a sus
pruebas, y las 556 pruebas siguen en verde.

### Un detalle que confunde: `buscarIngresosPorPlacaYFecha` siempre manda `placa`

```ts
let params = new HttpParams().set('placa', filtro.placa.trim()); // placa siempre, aunque vaya vacía
if (filtro.fecha) {
  params = params.set('fecha', filtro.fecha);                     // la fecha, solo si se escribió
}
```

El servidor usa la misma dirección para la búsqueda y para el listado. Las distingue porque la
búsqueda trae la clave `placa`. Si la placa no viajara, el servidor respondería con el listado y
no con «falta un criterio» (CA06).

---

## 7. Las constantes y el año bisiesto

### ¿Dónde van las constantes?

| Constante | Antes | Ahora |
|---|---|---|
| Nombres de los meses | Una copia en el calendario y otra en el selector de periodo | Una sola en `shared/utils/fecha-hora.ts`, que usan los dos |
| Nombres cortos de los días | Solo en el calendario | En el mismo archivo compartido, lista para otra pantalla |

**La regla para el skill:** una constante va a `shared/` si la usan dos o más pantallas, o si es
universal y no depende del negocio (meses, días). Si solo tiene sentido en una pantalla (por
ejemplo, `ALTURA_MINIMA` de las barras del inicio), se queda en su archivo.

Las dos listas son `readonly`, así ninguna pantalla puede cambiarlas por error. Para no repetir el
`- 1` (enero está en la posición 0), hay una función con nombre:

```ts
export function obtenerNombreDelMes(mes: number): string {
  const posicionEnLaLista = mes - 1; // la lista empieza en 0: enero está en la posición 0
  return NOMBRES_DE_LOS_MESES[posicionEnLaLista];
}
// obtenerNombreDelMes(12) → 'Diciembre'
```

Como los nombres ya llegan con mayúscula, se quitó del `.scss` la regla que ponía en mayúscula la
primera letra del título.

### ¿Y el año bisiesto?

| Quién | Qué calcula | Cómo resuelve el bisiesto |
|---|---|---|
| Servidor | Cuántos días tiene el mes | `calendar.monthrange(2028, 2)` de Python devuelve 29 |
| Cliente | En qué columna cae el día 1 | `Date.UTC` de JavaScript ya conoce los bisiestos |

El cliente **no cuenta los días**: dibuja los que manda el servidor. Así no hay dos cálculos que
puedan dar resultados distintos. La prueba nueva lo comprueba: en 2028, que es bisiesto, febrero
empieza en martes (1 casilla vacía) y marzo en miércoles (2). En 2027, que no lo es, los dos
empiezan en lunes.

---

## 8. ¿Qué es `consulta-pantallas.spec.ts`?

### En una frase

Son **pruebas automáticas**: un robot abre cada pantalla con datos falsos, toca botones y comprueba
que se vea lo correcto. Nunca llegan al usuario; solo corren con `npm run test:ci` y en GitHub antes
de aceptar un cambio. Si alguien rompe el calendario, una prueba falla y avisa.

Todo archivo que termina en `.spec.ts` es de pruebas. Este agrupa las de cuatro pantallas de
consulta: búsqueda por placa, listado, calendario e inicio. Tiene 774 líneas y 56 pruebas, y el
calendario tiene 16.

### El vocabulario, palabra por palabra

| Palabra | Qué significa | En castellano |
|---|---|---|
| `describe('CalendarioPage (HU-M07-03)', () => { … })` | Agrupa las pruebas de una pantalla | «Pruebas del calendario» |
| `it('abre en el mes en curso (CA01)', () => { … })` | Una prueba. `it` es «ello» en inglés: se lee *«it (la pantalla) abre en el mes en curso»* | «Prueba: abre en el mes en curso» |
| `expect(a).toBe(b)` | Comprueba que `a` sea `b`. Si no, la prueba falla | «Espero que a sea b» |
| `toEqual`, `toContain`, `toBeNull` | Variantes: igual en contenido, contiene el texto, está vacío | |
| `jasmine.createSpyObj(...)` | Un **servidor falso**: un servicio con las mismas funciones, que no llama a nadie | «Doble del servicio» |
| `api.obtenerCalendarioDelMes.and.callFake(...)` | «Cuando la pantalla pida el calendario, responde esto» | |
| `of(datos)` | Una respuesta falsa que llega al instante | |
| `toHaveBeenCalledOnceWith(2026, 12, null)` | «Se llamó una sola vez, con estos datos» | |
| `montar(CalendarioPage, …)` | Abre la pantalla dentro de la prueba | |
| `fixture` | La pantalla abierta en la prueba | |
| `raiz` | El HTML de esa pantalla | |
| `raiz.querySelector('[data-prueba="dia"]')` | Busca en el HTML el elemento marcado con `data-prueba="dia"` | |
| `estabilizar(fixture)` | Espera a que la pantalla se redibuje después de un clic | |
| `crearCalendario(...)` | Datos de prueba ya armados, en `testing/fabricas.ts` | |

Los atributos `data-prueba="…"` del HTML existen **solo** para que las pruebas encuentren cada cosa.
No cambian nada de lo que ve el usuario.

### Una prueba, línea por línea

```ts
it('elegir un día lista sus ingresos con hora, placa, código, mineral, neto y estado (CA04, CA07)', () => {
  const { fixture, raiz } = pagina();                                  // 1
  raiz.querySelectorAll<HTMLButtonElement>('[data-prueba="dia"]')[2].click(); // 2
  estabilizar(fixture);                                                // 3
  const [anio, mes] = mesActual();                                     // 4
  expect(api.obtenerCalendarioDelMes.calls.mostRecent().args).toEqual([anio, mes, 3]); // 5
  const lista = raiz.querySelector('[data-prueba="del-dia"]') as HTMLElement; // 6
  expect(lista.querySelectorAll('[data-prueba="fila-ingreso"]').length).toBe(1); // 7
  expect(lista.textContent).toContain('V2K-841');                     // 8
  expect(lista.textContent).toContain('13.20 t');
});
```

1. Abre el calendario con el servidor falso. `pagina()` es una ayuda definida al comienzo del
   bloque del calendario.
2. Busca todas las casillas de días y toca la tercera (`[2]`, porque se cuenta desde 0): el día 3.
3. Espera a que la pantalla reaccione.
4. Calcula el mes de hoy en Lima, para saber qué debió pedirse.
5. Comprueba que el último pedido al servidor fue «este año, este mes, día 3».
6. Busca el bloque «Día 3» que aparece debajo de la cuadrícula.
7. Comprueba que el bloque tiene una fila de ingreso.
8. Comprueba que esa fila muestra la placa y el peso neto.

El nombre de la prueba termina en **(CA04, CA07)**: son los criterios de aceptación de la historia
HU-M07-03 que esta prueba demuestra. Así, cada criterio de la tesis tiene una prueba que lo respalda.

### Las 16 pruebas del calendario

| Prueba | Qué comprueba |
|---|---|
| abre en el mes en curso (CA01) | Al abrir, se pide el mes de hoy y ningún día |
| cada día con llegadas dice sus ingresos y toneladas como texto | El día 3 muestra «2 ingresos» y «13.20 t» |
| marca con icono y palabra los días con En proceso y con anulados (CA02, CA03) | Icono y palabra, no solo color |
| cada día se describe completo para un lector de pantalla | El `aria-label` del día 3 |
| el resumen del mes dice ingresos, toneladas, días con llegadas y los En proceso | La línea del resumen |
| el resumen escribe en singular… | «1 ingreso · 9.00 t · 1 día con llegadas» |
| si se cambia de mes antes de que responda el servidor, el pedido anterior se cancela | La cancelación de la sección 5.2 |
| al salir de la pantalla se cancela el pedido que no respondió | `ngOnDestroy` |
| navegar de mes recalcula los días y el resumen (CA06) | Las flechas piden el mes correcto |
| el año cambia al pasar de diciembre a enero y de enero a diciembre | 12/2026 → 1/2027 → 12/2026 |
| elegir un día lista sus ingresos… (CA04, CA07) | La prueba explicada arriba |
| un día sin llegadas muestra el mensaje del servidor (CA05) | «No llegaron volquetes este día» |
| cambiar de mes deja de mostrar el día elegido | El bloque «Día N» desaparece |
| la semana empieza en lunes… | `contarCasillasVaciasAntesDelDia1` con cuatro meses |
| respeta los años bisiestos… | Febrero y marzo de 2027 y 2028 |
| el número del día se lee del texto de la fecha… | `'2026-11-30'` → 30 |

### Por qué cuesta leerlo, y qué cambiaría el skill

El contenido es correcto, pero el archivo tiene los mismos problemas que tenía el código de las
pantallas:

| Problema | Ejemplo | Cómo quedaría |
|---|---|---|
| Ayudas con nombres cortos | `pagina()`, `textos()`, `hay()` | `abrirCalendarioConServidorFalso()`, `leerTextosMarcados()`, `existeElemento()` |
| Datos falsos armados con ternarios en línea | `dia === 3 ? [crearFilaIngreso()] : []` | Una función con nombre: `responderComoServidorDePrueba(anio, mes, dia)` |
| Un archivo para cuatro pantallas | 774 líneas: búsqueda, listado, calendario e inicio | Una decisión pendiente: separarlo por pantalla da archivos más cortos, pero son más archivos |
| Índices sin explicar | `[2].click()` para el día 3 | Una ayuda `tocarElDia(3)` |

Esto se aplicaría con el skill, igual que en las pantallas. Primero tienes que aprobar el estilo.

---

## 9. Qué cambió en esta vuelta

| Archivo | Cambio |
|---|---|
| `shared/utils/fecha-hora.ts` | Nuevas `NOMBRES_DE_LOS_MESES`, `NOMBRES_CORTOS_DE_LOS_DIAS` y `obtenerNombreDelMes` |
| `shared/components/selector-periodo/…component.ts` | Usa la lista compartida en lugar de su copia |
| `features/consulta/pages/calendario/calendario.page.ts` | Usa las constantes compartidas |
| `features/consulta/pages/calendario/calendario.page.scss` | Sin la regla de la primera letra en mayúscula |
| `features/consulta/data-access/consulta-api.service.ts` | Las siete funciones con nombres nuevos |
| Las cuatro pantallas restantes de consulta y `ticket-imagen.ts` | Llaman a los nombres nuevos |
| Cinco archivos de pruebas de consulta y `shared/utils/utils.spec.ts` | Nombres nuevos y tres pruebas más |

**Verificación:** 556 pruebas en verde (eran 553), lint y formato en 0, build de producción
correcto con el mismo tamaño inicial (371,5 kB).

**Lo que sigue:** revisas este documento y el código. Si el estilo queda aprobado, se escribe el
skill con estas reglas (nombres, constantes compartidas, orden del archivo, pruebas legibles) y se
aplica pantalla por pantalla.
