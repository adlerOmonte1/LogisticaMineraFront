import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

/** Archivo descargado de la API: el nombre lo decide el servidor (`Content-Disposition`). */
export interface ArchivoDescargado {
  nombre: string;
  contenido: Blob;
}

/** El nombre que se usa si el servidor no manda uno. */
const NOMBRE_POR_DEFECTO = 'descarga';

/**
 * Descarga de exportaciones (listado en CSV, consolidado en XLSX). El error de una descarga
 * llega como JSON dentro de un `Blob`; lo traduce el interceptor de errores (D-F14).
 */
@Injectable({ providedIn: 'root' })
export class DescargaService {
  private readonly http = inject(HttpClient);
  private readonly documento = inject(DOCUMENT);

  /** Pide el archivo como `Blob`, con el nombre que manda el servidor. */
  obtenerArchivo(url: string, parametros?: HttpParams): Observable<ArchivoDescargado> {
    return this.http
      .get(url, { params: parametros, responseType: 'blob', observe: 'response' })
      .pipe(map((respuesta) => crearArchivoDescargado(respuesta)));
  }

  /**
   * Entrega el archivo al navegador como una descarga normal: crea un enlace invisible a una
   * dirección temporal con el contenido, lo «toca» y libera esa dirección.
   */
  guardarEnElEquipo(archivo: ArchivoDescargado): void {
    const direccionTemporal = URL.createObjectURL(archivo.contenido);
    const enlace = this.documento.createElement('a');
    enlace.href = direccionTemporal;
    enlace.download = archivo.nombre;
    enlace.click();
    URL.revokeObjectURL(direccionTemporal);
  }
}

function crearArchivoDescargado(respuesta: HttpResponse<Blob>): ArchivoDescargado {
  let contenido = respuesta.body;
  if (contenido === null) {
    contenido = new Blob(); // una respuesta sin cuerpo se guarda como archivo vacío
  }
  return { nombre: leerNombreDelArchivo(respuesta), contenido };
}

/**
 * El nombre del archivo, tomado de la cabecera `Content-Disposition` del servidor.
 * Ejemplos:
 *   'attachment; filename="consolidado_2026_11.xlsx"' → 'consolidado_2026_11.xlsx'
 *   "attachment; filename*=UTF-8''ingresos%20nov.csv" → 'ingresos nov.csv'
 *   sin la cabecera → 'descarga'
 */
export function leerNombreDelArchivo(respuesta: HttpResponse<unknown>): string {
  const disposicion = respuesta.headers.get('Content-Disposition');
  if (disposicion === null) {
    return NOMBRE_POR_DEFECTO;
  }
  // Busca filename= o filename*=, con o sin el prefijo UTF-8'' y con o sin comillas.
  const coincidencia = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposicion);
  if (coincidencia === null) {
    return NOMBRE_POR_DEFECTO;
  }
  return decodeURIComponent(coincidencia[1]);
}
