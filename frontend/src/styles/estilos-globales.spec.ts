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
});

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
