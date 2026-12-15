import {
  CatalogoRecorrido,
  CodigoEtapa,
  CodigoRuta,
  EtapaCatalogo,
  IngresoDeComposicion,
  Lote,
  PasoRecorrido,
  RegistroBigbags,
  RutaCatalogo,
  SiguientePaso,
} from '@models/lote.model';
import { EstadoEtapa } from '@models/trazabilidad.model';
import { escribirToneladas } from '@shared/utils/formatos';
import { unirConComasEY } from '@shared/utils/textos';

/**
 * Modelo de presentación del recorrido de un lote, como lo dibuja la maqueta: el secado común,
 * la división, cada línea (el lote o sus partes) con una tarjeta por etapa de su ruta y los
 * ingresos tardíos con su secado propio.
 *
 * Solo **ordena** lo que manda el servidor: las etapas de cada ruta vienen del catálogo, lo
 * hecho de `recorrido` y lo que se ofrece registrar de `siguientes` (RNF-M06-07). Una tarjeta
 * es «siguiente» únicamente si `siguientes` trae esa carga y esa etapa; el cliente nunca
 * deduce qué etapa sigue. Lo que no encaja en ninguna tarjeta queda en `sueltos` para que
 * igual se pueda registrar.
 */
export interface EtapaFlujo {
  codigo: CodigoEtapa;
  nombre: string;
  estado: EstadoEtapa;
  paso: PasoRecorrido | null;
  /** La entrada de `siguientes` que registra esta etapa, si el servidor la ofrece. */
  siguiente: SiguientePaso | null;
}

export interface BigbagsLinea {
  cantidad: number;
  /** Suma de cantidad × peso aproximado: estimación (RNF-M06-09). */
  ensacadoTn: number;
}

export interface LineaFlujo {
  clave: string;
  nombre: string;
  parte: number | null;
  ruta: CodigoRuta | null;
  /** Nombre corto de la ruta en el catálogo («Zaranda», «Molido»…). */
  rutaNombre: string | null;
  /** La ruta contada con sus etapas: «Zarandeo, molienda y ensacado». */
  rutaDescripcion: string | null;
  /** «Molienda y ensacado, 1/2 del lote, ≈ 5,42 t»: lo que se lee bajo el nombre. */
  detalle: string;
  fraccion: string | null;
  /** Toneladas de la línea; `null` si el servidor no las da (porción de un tardío). */
  toneladas: string | null;
  /** Las de una parte son fracción × total: estimación, nunca total (RNF-M06-09). */
  estimacion: boolean;
  etapas: EtapaFlujo[];
  /** Tras el secado, el servidor pide la ruta de esta línea (HU-M06-02 CA02). */
  elegirRuta: SiguientePaso | null;
  ensacada: boolean;
  completa: boolean;
  bigbags: BigbagsLinea;
}

export type EstadoTardio = 'secado-pendiente' | 'en-proceso' | 'completo';

export interface TardioFlujo {
  ingreso: IngresoDeComposicion;
  secado: EtapaFlujo;
  porciones: LineaFlujo[];
  estado: EstadoTardio;
}

export interface FlujoLote {
  secado: EtapaFlujo;
  dividido: boolean;
  lineas: LineaFlujo[];
  tardios: TardioFlujo[];
  sueltos: SiguientePaso[];
  avance: { hechas: number; total: number };
}

const NOMBRE_POR_DEFECTO: Readonly<Record<CodigoEtapa, string>> = {
  SECADO: 'Secado',
  ZARANDEO: 'Zarandeo',
  MOLIENDA: 'Molienda',
  ENSACADO: 'Ensacado',
};

/** Una ruta sin definir cuenta, para el avance, como sus dos etapas mínimas (maqueta). */
const ETAPAS_RUTA_SIN_DEFINIR = 2;

export function construirFlujo(lote: Lote, catalogo: CatalogoRecorrido | null): FlujoLote {
  const contexto = new ContextoFlujo(lote, catalogo);
  const secado = contexto.etapa('SECADO', null, null);
  const lineas = contexto.lineas();
  const tardios = contexto.tardios();
  const hechas = lote.recorrido.length;
  const total =
    1 +
    lineas.reduce((s, l) => s + (l.ruta ? l.etapas.length : ETAPAS_RUTA_SIN_DEFINIR), 0) +
    tardios.reduce((s, t) => s + 1 + t.porciones.reduce((p, l) => p + l.etapas.length, 0), 0);
  return {
    secado,
    dividido: lote.partes.length > 0,
    lineas,
    tardios,
    sueltos: lote.siguientes.filter((s) => !contexto.usados.has(s)),
    avance: { hechas, total: Math.max(total, hechas) },
  };
}

/** Carga a la que se refiere un paso o un siguiente: parte e ingreso tardío. */
function mismaCarga(
  a: { parte: number | null },
  parte: number | null,
  ingreso: number | null,
  ingresoDe: number | null,
): boolean {
  return a.parte === parte && ingresoDe === ingreso;
}

class ContextoFlujo {
  readonly usados = new Set<SiguientePaso>();
  private readonly nombres: Map<CodigoEtapa, string>;
  private readonly rutas: Map<CodigoRuta, RutaCatalogo>;

  constructor(
    private readonly lote: Lote,
    catalogo: CatalogoRecorrido | null,
  ) {
    this.nombres = new Map((catalogo?.etapas ?? []).map((e: EtapaCatalogo) => [e.codigo, e.nombre]));
    this.rutas = new Map((catalogo?.rutas ?? []).map((r) => [r.codigo, r]));
  }

  /**
   * `bloqueada`: la carga aún no tiene el secado del que proviene. Lo que el servidor ofrezca
   * para ella se reserva (no se ofrece suelto) pero no se presenta como siguiente: en planta,
   * primero se seca (maqueta, RN-M06-06).
   */
  etapa(codigo: CodigoEtapa, parte: number | null, ingreso: number | null, bloqueada = false): EtapaFlujo {
    const paso =
      this.lote.recorrido.find(
        (p) => p.etapa === codigo && mismaCarga(p, parte, ingreso, p.ingreso_tardio),
      ) ?? null;
    const siguiente = paso
      ? null
      : (this.lote.siguientes.find(
          (s) => !s.elegir_ruta && s.etapa === codigo && mismaCarga(s, parte, ingreso, s.ingreso),
        ) ?? null);
    if (siguiente) {
      this.usados.add(siguiente);
    }
    const ofrecida = bloqueada ? null : siguiente;
    let estado: EstadoEtapa = 'pendiente';
    if (paso) {
      estado = 'hecha';
    } else if (ofrecida) {
      estado = 'siguiente';
    } else if (this.lote.estado === 'ABIERTO') {
      estado = 'espera';
    }
    return { codigo, nombre: this.nombreEtapa(codigo), estado, paso, siguiente: ofrecida };
  }

  /** El secado del que proviene una carga: el común o el propio del tardío. */
  private secada(ingreso: number | null): boolean {
    return this.lote.recorrido.some(
      (p) => p.etapa === 'SECADO' && p.parte === null && p.ingreso_tardio === ingreso,
    );
  }

  lineas(): LineaFlujo[] {
    if (this.lote.partes.length > 0) {
      return this.lote.partes.map((p) =>
        this.linea({
          clave: `parte-${p.id}`,
          nombre: p.nombre,
          parte: p.id,
          ingreso: null,
          ruta: p.ruta,
          fraccion: p.fraccion,
          toneladas: p.toneladas_aproximadas,
          estimacion: true,
        }),
      );
    }
    return [
      this.linea({
        clave: 'lote',
        nombre: this.lote.nombre,
        parte: null,
        ingreso: null,
        ruta: this.lote.ruta || null,
        fraccion: null,
        toneladas: this.lote.total.toneladas,
        estimacion: false,
      }),
    ];
  }

  tardios(): TardioFlujo[] {
    const propios = this.lote.composicion.flatMap((g) => g.ingresos).filter((i) => i.secado_propio);
    return propios.map((ingreso) => {
      const secado = this.etapa('SECADO', null, ingreso.id);
      const porciones = this.porciones(ingreso, secado);
      let estado: EstadoTardio = 'secado-pendiente';
      if (secado.paso) {
        estado = porciones.length > 0 && porciones.every((p) => p.completa) ? 'completo' : 'en-proceso';
      }
      return { ingreso, secado, porciones, estado };
    });
  }

  private porciones(ingreso: IngresoDeComposicion, secado: EtapaFlujo): LineaFlujo[] {
    if (this.lote.partes.length === 0) {
      const ruta = this.lote.ruta || null;
      return secado.paso && ruta
        ? [
            this.linea({
              clave: `tardio-${ingreso.id}`,
              nombre: this.lote.nombre,
              parte: null,
              ingreso: ingreso.id,
              ruta,
              fraccion: null,
              toneladas: null,
              estimacion: false,
            }),
          ]
        : [];
    }
    const conCarga = new Set<number>();
    for (const p of this.lote.recorrido) {
      if (p.ingreso_tardio === ingreso.id && p.parte !== null) {
        conCarga.add(p.parte);
      }
    }
    for (const s of this.lote.siguientes) {
      if (s.ingreso === ingreso.id && s.parte !== null) {
        conCarga.add(s.parte);
      }
    }
    return this.lote.partes
      .filter((p) => conCarga.has(p.id))
      .map((p) =>
        this.linea({
          clave: `tardio-${ingreso.id}-${p.id}`,
          nombre: p.nombre,
          parte: p.id,
          ingreso: ingreso.id,
          ruta: p.ruta,
          fraccion: null,
          toneladas: null,
          estimacion: false,
        }),
      );
  }

  private linea(datos: {
    clave: string;
    nombre: string;
    parte: number | null;
    ingreso: number | null;
    ruta: CodigoRuta | null;
    fraccion: string | null;
    toneladas: string | null;
    estimacion: boolean;
  }): LineaFlujo {
    const ruta = datos.ruta ? this.rutas.get(datos.ruta) : undefined;
    const codigos = ruta ? ruta.etapas.filter((e) => e !== 'SECADO') : this.codigosRegistrados(datos);
    const bloqueada = !this.secada(datos.ingreso);
    const etapas = codigos.map((c) => this.etapa(c, datos.parte, datos.ingreso, bloqueada));
    const elegirRuta =
      datos.ruta === null && datos.ingreso === null
        ? (this.lote.siguientes.find((s) => s.elegir_ruta && s.parte === datos.parte && s.ingreso === null) ??
          null)
        : null;
    if (elegirRuta) {
      this.usados.add(elegirRuta);
    }
    const descripcion = ruta ? this.describirRuta(ruta) : null;
    return {
      clave: datos.clave,
      nombre: datos.nombre,
      detalle: [
        descripcion ?? 'Ruta por definir',
        datos.fraccion ? `${datos.fraccion} del lote` : null,
        datos.toneladas ? `${datos.estimacion ? '≈ ' : ''}${escribirToneladas(datos.toneladas)}` : null,
      ]
        .filter(Boolean)
        .join(', '),
      parte: datos.parte,
      ruta: datos.ruta,
      rutaNombre: ruta?.nombre ?? null,
      rutaDescripcion: descripcion,
      fraccion: datos.fraccion,
      toneladas: datos.toneladas,
      estimacion: datos.estimacion,
      etapas,
      elegirRuta,
      ensacada: etapas.some((e) => e.codigo === 'ENSACADO' && e.paso !== null),
      completa: datos.ruta !== null && etapas.length > 0 && etapas.every((e) => e.paso !== null),
      bigbags: datos.ingreso === null ? this.bigbagsDe(datos.parte) : { cantidad: 0, ensacadoTn: 0 },
    };
  }

  /** Sin catálogo todavía, al menos lo ya registrado de esa carga, en el orden del servidor. */
  private codigosRegistrados(datos: { parte: number | null; ingreso: number | null }): CodigoEtapa[] {
    return this.lote.recorrido
      .filter((p) => p.etapa !== 'SECADO' && mismaCarga(p, datos.parte, datos.ingreso, p.ingreso_tardio))
      .map((p) => p.etapa);
  }

  private bigbagsDe(parte: number | null): BigbagsLinea {
    const registros = this.lote.bigbags.filter((b: RegistroBigbags) => b.parte === parte);
    return {
      cantidad: registros.reduce((s, b) => s + b.cantidad, 0),
      ensacadoTn: ensacadoDe(this.lote, parte),
    };
  }

  private nombreEtapa(codigo: CodigoEtapa): string {
    return this.nombres.get(codigo) ?? NOMBRE_POR_DEFECTO[codigo];
  }

  private describirRuta(ruta: RutaCatalogo): string {
    return describirEtapas(ruta.etapas.map((e) => this.nombreEtapa(e)));
  }
}

/** `['Zarandeo', 'Molienda', 'Ensacado']` → «Zarandeo, molienda y ensacado». */
export function describirEtapas(nombres: readonly string[]): string {
  // Solo la primera etapa conserva la mayúscula: ['Chancado', 'Molienda'] → ['Chancado', 'molienda'].
  const nombresEnLaFrase: string[] = [];
  for (const nombre of nombres) {
    if (nombresEnLaFrase.length === 0) {
      nombresEnLaFrase.push(nombre);
    } else {
      nombresEnLaFrase.push(nombre.toLowerCase());
    }
  }
  return unirConComasEY(nombresEnLaFrase); // 'Chancado y molienda'
}

/**
 * La etapa ya registrada justo antes en la misma carga, para decirla al registrar la
 * siguiente («Etapa anterior: Secado, …»). Para una parte o la porción de un tardío es el
 * secado del que proviene. Solo informa: las fechas las valida el servidor.
 */
export function pasoAnterior(lote: Lote, siguiente: SiguientePaso): PasoRecorrido | null {
  const propios = lote.recorrido
    .filter((p) => mismaCarga(p, siguiente.parte, siguiente.ingreso, p.ingreso_tardio))
    .sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora));
  if (propios.length > 0) {
    return propios[propios.length - 1];
  }
  if (siguiente.parte !== null) {
    return (
      lote.recorrido.find(
        (p) => p.etapa === 'SECADO' && p.parte === null && p.ingreso_tardio === siguiente.ingreso,
      ) ?? null
    );
  }
  return null;
}

/** Toneladas de la carga que se va a registrar, tal como las da el servidor. */
export function toneladasDeCarga(lote: Lote, siguiente: SiguientePaso): string | null {
  if (siguiente.ingreso !== null) {
    const ingreso = lote.composicion.flatMap((g) => g.ingresos).find((i) => i.id === siguiente.ingreso);
    return siguiente.parte === null ? (ingreso?.peso_neto_tn ?? null) : null;
  }
  if (siguiente.parte !== null) {
    return lote.partes.find((p) => p.id === siguiente.parte)?.toneladas_aproximadas ?? null;
  }
  return lote.total.toneladas;
}

/** Lo ya ensacado (≈) en una parte o en el lote sin dividir. */
export function ensacadoDe(lote: Lote, parte: number | null): number {
  return lote.bigbags
    .filter((b) => b.parte === parte)
    .reduce((s, b) => s + b.cantidad * Number(b.peso_aproximado_tn), 0);
}
