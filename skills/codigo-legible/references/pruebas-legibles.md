# Pruebas legibles

Las pruebas (`*.spec.ts`) son la red que deja refactorizar sin miedo. También demuestran la tesis:
cada criterio de aceptación (CA) tiene una prueba que lo respalda. Por eso deben leerse tan bien
como el código, aunque quien las lea no conozca Jasmine.

## Vocabulario que el lector debe poder seguir

| En el código | Se lee como |
|---|---|
| `describe('CalendarioPage (HU-M07-03)', () => { … })` | «Pruebas del calendario» |
| `it('abre en el mes en curso (CA01)', () => { … })` | «Prueba: abre en el mes en curso» |
| `expect(a).toBe(b)` | «Espero que a sea b» |
| `jasmine.createSpyObj<Servicio>(…)` | Un servicio falso, que no llama a nadie |
| `espia.metodo.and.returnValue(of(datos))` | «Cuando te pidan esto, responde esto» |
| `toHaveBeenCalledOnceWith(…)` | «Se llamó una sola vez, con estos datos» |

## Reglas

1. **Las ayudas se nombran por lo que hacen.** `pagina()`, `textos()` y `hay()` obligan a buscar
   su cuerpo. `abrirCalendarioConServidorFalso()`, `leerTextosMarcados(raiz, 'resumen-mes')` y
   `existeElementoMarcado(raiz, 'del-dia')` no.
2. **El nombre del `it` es una frase** sobre lo que ve o hace el usuario, con su criterio entre
   paréntesis: `'un día sin llegadas muestra el mensaje del servidor (CA05)'`.
3. **Tres partes separadas por una línea en blanco:** preparar, actuar y comprobar.
4. **El servidor falso es una función con nombre**, no ternarios dentro de `callFake`:
   `responderComoElServidor(anio, mes, dia)`, con un comentario sobre qué días tienen datos.
5. **Sin índices mágicos.** `[2].click()` para tocar el día 3 se cambia por una ayuda
   `tocarElDia(raiz, 3)`, o por un comentario `// [2] es el día 3: se cuenta desde 0`.
6. **Los datos de prueba salen de `testing/fabricas.ts`** (`crearCalendario`, `crearFilaIngreso`…).
   Si un dato se arma en dos pruebas, va a la fábrica.
7. **Leer o cambiar un dato interno de la página** (`fixture.componentInstance['mesMostrado']`) solo
   se hace cuando no hay forma de llegar desde la pantalla, y con un comentario que diga por qué.
8. **Nunca se debilita una comprobación** para que una prueba pase. Si una prueba falla después de
   un refactor que solo cambió nombres, el refactor rompió algo.
9. **La cantidad de pruebas no baja.** Toda fórmula nueva en `shared/` lleva su prueba, y toda
   falla corregida, una prueba que la habría detectado.
10. **Al renombrar un método de un servicio**, cambia también los textos de `createSpyObj([...])`, las
    llamadas `espia.metodo.and…` y los `expect(espia.metodo)`. El compilador marca lo que falte.

## Antes y después

**Antes** (`consulta-pantallas.spec.ts`):

```ts
function pagina() {
  api = espiaConsulta();
  api.obtenerCalendarioDelMes.and.callFake((anio: number, mes: number, dia: number | null = null) =>
    of(
      crearCalendario(anio, mes, {
        dia: dia
          ? {
              fecha: `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
              ingresos: dia === 3 ? [crearFilaIngreso()] : [],
              mensaje: dia === 3 ? null : 'No llegaron volquetes este día',
            }
          : undefined,
      }),
    ),
  );
  return montar(CalendarioPage, [{ provide: ConsultaApiService, useValue: api }]);
}

it('elegir un día lista sus ingresos con hora, placa, código, mineral, neto y estado (CA04, CA07)', () => {
  const { fixture, raiz } = pagina();
  raiz.querySelectorAll<HTMLButtonElement>('[data-prueba="dia"]')[2].click();
  estabilizar(fixture);
  const [anio, mes] = mesActual();
  expect(api.obtenerCalendarioDelMes.calls.mostRecent().args).toEqual([anio, mes, 3]);
  // …
});
```

**Después:**

```ts
/**
 * Servidor falso del calendario: el día 3 tiene un ingreso; cualquier otro día, ninguno, con el
 * mensaje que manda el servidor real.
 */
function responderComoElServidor(anio: number, mes: number, dia: number | null) {
  if (dia === null) {
    return of(crearCalendario(anio, mes));
  }
  const fecha = escribirFechaIso(anio, mes, dia); // (2026, 12, 3) → '2026-12-03'
  if (dia === 3) {
    return of(crearCalendario(anio, mes, { dia: { fecha, ingresos: [crearFilaIngreso()], mensaje: null } }));
  }
  return of(crearCalendario(anio, mes, { dia: { fecha, ingresos: [], mensaje: 'No llegaron volquetes este día' } }));
}

function abrirCalendarioConServidorFalso() {
  consultaApi = crearConsultaApiFalsa();
  consultaApi.obtenerCalendarioDelMes.and.callFake(responderComoElServidor);
  return montar(CalendarioPage, [{ provide: ConsultaApiService, useValue: consultaApi }]);
}

function tocarElDia(raiz: HTMLElement, numeroDelDia: number): void {
  const casillas = raiz.querySelectorAll<HTMLButtonElement>('[data-prueba="dia"]');
  casillas[numeroDelDia - 1].click(); // la lista empieza en 0: el día 3 está en la posición 2
}

it('elegir un día lista sus ingresos con hora, placa, código, mineral, neto y estado (CA04, CA07)', () => {
  const { fixture, raiz } = abrirCalendarioConServidorFalso();

  tocarElDia(raiz, 3);
  estabilizar(fixture);

  const [anio, mes] = obtenerMesEnCursoEnLima();
  expect(consultaApi.obtenerCalendarioDelMes.calls.mostRecent().args).toEqual([anio, mes, 3]);
  // …
});
```

El archivo de pruebas sigue en su lugar; un refactor de pruebas no crea archivos nuevos. Separar un
archivo grande por pantalla (por ejemplo, `consulta-pantallas.spec.ts`, de 774 líneas y 4
pantallas) es una decisión del autor: proponla, pero no la tomes por tu cuenta.
