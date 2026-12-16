/**
 * Pruebas de los estilos globales (`src/styles/`) que dependen del ancho de la pantalla.
 *
 * Karma abre el navegador con un ancho fijo, así que el teléfono se simula con un marco (`iframe`)
 * de 360 px que recibe los mismos estilos globales: dentro de él, `@include telefono` (hasta
 * 760 px) sí se aplica.
 */
describe('Estilos globales según el ancho de la pantalla', () => {
  let marco: HTMLIFrameElement | null = null;

  afterEach(() => {
    marco?.remove();
    marco = null;
  });

  it('en el teléfono, la entrada de la barra de filtros mide 44 px y escribe en 16 px (RNF-M01-05, DEF-F001)', async () => {
    marco = await abrirMarcoConLosEstilosGlobales(360);

    const entrada = agregarEntradaDeFiltro(marco);

    expect(entrada.getBoundingClientRect().height).toBe(44);
    expect(leerEstiloCalculado(marco, entrada).fontSize).toBe('16px');
  });

  it('en el escritorio, la entrada de la barra de filtros mide 40 px, como la de la maqueta', async () => {
    marco = await abrirMarcoConLosEstilosGlobales(1280);

    const entrada = agregarEntradaDeFiltro(marco);

    expect(entrada.getBoundingClientRect().height).toBe(40);
    expect(leerEstiloCalculado(marco, entrada).fontSize).toBe('15px');
  });

  it('en el teléfono, una tabla con fila de total presenta cada fila como tarjeta a todo el ancho (DEF-F004)', async () => {
    marco = await abrirMarcoConLosEstilosGlobales(360);

    const tabla = agregarTablaConFilaDeTotal(marco);
    const filaDeMineral = tabla.querySelector('tr.mat-mdc-row');
    const filaDeTotal = tabla.querySelector('tr.mat-mdc-footer-row');
    const celdaDeToneladas = tabla.querySelector('td.numero');

    expect(filaDeMineral?.getBoundingClientRect().width).toBe(tabla.getBoundingClientRect().width);
    expect(filaDeTotal?.getBoundingClientRect().width).toBe(tabla.getBoundingClientRect().width);
    expect(celdaDeToneladas === null ? '' : leerEstiloCalculado(marco, celdaDeToneladas).textAlign).toBe(
      'left',
    );
  });
});

/**
 * Pone en el marco una tabla como la de la consolidación: una fila de un mineral y la fila de
 * total al pie, con las clases que les pone Angular Material. Devuelve la tabla.
 */
function agregarTablaConFilaDeTotal(marcoAbierto: HTMLIFrameElement): HTMLTableElement {
  const documentoDelMarco = obtenerDocumentoDelMarco(marcoAbierto);
  // La regla propia de la tabla de la consolidación: en el escritorio, las cifras a la derecha.
  const estiloDelComponente = documentoDelMarco.createElement('style');
  estiloDelComponente.textContent = '.numero[_ngcontent-prueba] { text-align: right; }';
  documentoDelMarco.head.appendChild(estiloDelComponente);
  const tabla = documentoDelMarco.createElement('table');
  tabla.className = 'tabla';
  tabla.style.borderSpacing = '0'; // lo pone Material en sus tablas
  tabla.innerHTML = `
    <thead><tr class="mat-mdc-header-row"><th class="mat-mdc-header-cell">Tipo de mineral</th></tr></thead>
    <tbody>
      <tr class="mat-mdc-row">
        <td class="mat-mdc-cell">OXIDO</td>
        <td class="mat-mdc-cell numero" _ngcontent-prueba data-etiqueta="Toneladas">11.74 t</td>
      </tr>
    </tbody>
    <tfoot>
      <tr class="mat-mdc-footer-row">
        <td class="mat-mdc-footer-cell">Total</td>
        <td class="mat-mdc-footer-cell numero" _ngcontent-prueba data-etiqueta="Toneladas">11.74 t</td>
      </tr>
    </tfoot>`;
  documentoDelMarco.body.appendChild(tabla);
  return tabla;
}

/** Abre un marco del ancho pedido (360 → teléfono) con una copia de los estilos de la página. */
async function abrirMarcoConLosEstilosGlobales(anchoEnPixeles: number): Promise<HTMLIFrameElement> {
  const marcoNuevo = document.createElement('iframe');
  marcoNuevo.style.width = `${anchoEnPixeles}px`;
  marcoNuevo.style.height = '600px';
  document.body.appendChild(marcoNuevo);

  // Karma enlaza los estilos globales con una dirección relativa (`_karma_webpack_/styles.css`), que
  // el marco vacío no sabe resolver: se copia cada enlace con su dirección completa (`enlace.href`).
  const documentoDelMarco = obtenerDocumentoDelMarco(marcoNuevo);
  const hojasPorCargar: Promise<void>[] = [];
  for (const enlaceDeLaPagina of Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
  )) {
    const enlaceDelMarco = documentoDelMarco.createElement('link');
    enlaceDelMarco.rel = 'stylesheet';
    enlaceDelMarco.href = enlaceDeLaPagina.href; // 'http://localhost:9876/_karma_webpack_/styles.css'
    hojasPorCargar.push(esperarQueCargue(enlaceDelMarco));
    documentoDelMarco.head.appendChild(enlaceDelMarco);
  }
  await Promise.all(hojasPorCargar);
  return marcoNuevo;
}

/** Pone en el marco una entrada como la de `app-barra-filtros` y la devuelve. */
function agregarEntradaDeFiltro(marcoAbierto: HTMLIFrameElement): HTMLInputElement {
  const documentoDelMarco = obtenerDocumentoDelMarco(marcoAbierto);
  const entrada = documentoDelMarco.createElement('input');
  entrada.className = 'entrada';
  documentoDelMarco.body.appendChild(entrada);
  return entrada;
}

function leerEstiloCalculado(marcoAbierto: HTMLIFrameElement, elemento: Element): CSSStyleDeclaration {
  const ventanaDelMarco = marcoAbierto.contentWindow;
  if (ventanaDelMarco === null) {
    throw new Error('El marco de la prueba no tiene ventana.');
  }
  return ventanaDelMarco.getComputedStyle(elemento);
}

function obtenerDocumentoDelMarco(marcoAbierto: HTMLIFrameElement): Document {
  const documentoDelMarco = marcoAbierto.contentDocument;
  if (documentoDelMarco === null) {
    throw new Error('El marco de la prueba no tiene documento.');
  }
  return documentoDelMarco;
}

/** Espera a que una hoja de estilo termine de cargar (o falle, para no colgar la prueba). */
function esperarQueCargue(enlace: HTMLLinkElement): Promise<void> {
  return new Promise((alTerminar) => {
    enlace.addEventListener('load', () => alTerminar());
    enlace.addEventListener('error', () => alTerminar());
  });
}
