#!/usr/bin/env python3
"""Coherencia de la documentación del frontend.

1. Todo enlace Markdown relativo apunta a un archivo que existe. Los que salen del
   repositorio (`../LogisticaMinera/...`) se ignoran: el backend no está en el CI.
2. Ningún documento revive conceptos del alcance anterior de la tesis (DR-01, D-F07).
   Una línea puede citarlos si dice explícitamente que están fuera de alcance.
3. Todo archivo citado entre comillas invertidas en `CLAUDE.md` y en los skills existe (por
   ejemplo `docs/plan-refactor.md` o `scripts/validar_estilos.py`). Solo se revisan las rutas que
   terminan en una extensión de archivo: carpetas como `ui/` o rutas del servidor como
   `/cuenta/clave` no lo son. Una línea que dice que el archivo se crea en una etapa (R2, «nuevo»,
   «se crea») puede citarlo antes de que exista.

Sale con código 1 si encuentra algo, y lista cada hallazgo con archivo y línea.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARCHIVOS = [RAIZ / "README.md", RAIZ / "CONTRIBUTING.md", *sorted((RAIZ / "docs").glob("*.md")),
            *sorted((RAIZ / "skills").glob("*/SKILL.md"))]

ENLACE = re.compile(r"\]\(([^)#\s]+)(?:#[^)]*)?\)")

# Rutas de archivo entre comillas invertidas: con al menos una barra y una extensión conocida.
RUTA_CITADA = re.compile(r"`([A-Za-z0-9_.\-/]+/[A-Za-z0-9_.\-]+\.(?:md|ts|html|scss|py|sh|json|yml|yaml))`")
# Los skills citan rutas por la raíz del repositorio, por frontend/, por src/app o por su propia carpeta.
CARPETAS_BASE_DE_RUTAS = ["", "frontend", "frontend/src/app", "frontend/src", "skills"]
# Rutas que viven en otro repositorio (el backend) y no se pueden comprobar aquí.
PREFIJOS_DE_OTRO_REPOSITORIO = ("backend/", "../", "Mockup/")
SE_CREA_EN_UNA_ETAPA = re.compile(r"\bR\d{1,2}\b|se crea|nuevo|nace|existe desde|aún no existe", re.IGNORECASE)
ARCHIVOS_CON_RUTAS_CITADAS = [RAIZ / "CLAUDE.md", *sorted((RAIZ / "skills").rglob("*.md"))]

RESIDUOS = {
    r"\buuidLocal\b": "uuid local de la cola sin conexión",
    r"\bhoraCapturaLocal\b": "hora de captura de la cola sin conexión",
    r"features/(salidas|existencias|reportes|busqueda)\b": "feature del alcance anterior",
    r"\bngsw-config\b": "service worker (D-F07)",
    r"frontend-offline-pwa": "skill reemplazada por frontend-registro-ticket",
}
PERMITIDO = re.compile(
    r"fuera de alcance|salió del alcance|reemplaza a|obsolet|residuo|anterior|retir|ninguna mención", re.IGNORECASE
)


def validar() -> list[str]:
    hallazgos: list[str] = []
    for archivo in ARCHIVOS:
        relativo = archivo.relative_to(RAIZ)
        for numero, linea in enumerate(archivo.read_text(encoding="utf-8").splitlines(), start=1):
            for destino in ENLACE.findall(linea):
                if destino.startswith(("http://", "https://", "mailto:")):
                    continue
                ruta = (archivo.parent / destino).resolve()
                if RAIZ not in ruta.parents and ruta != RAIZ:
                    continue
                if not ruta.exists():
                    hallazgos.append(f"{relativo}:{numero}: enlace roto a {destino}")
            if PERMITIDO.search(linea):
                continue
            for patron, motivo in RESIDUOS.items():
                if re.search(patron, linea):
                    hallazgos.append(f"{relativo}:{numero}: {motivo}")
    hallazgos.extend(validar_rutas_citadas())
    return hallazgos


def existe_la_ruta_citada(ruta_citada: str, archivo: Path) -> bool:
    """Busca el archivo desde cada carpeta base y desde la carpeta del skill que lo cita."""
    carpetas = [RAIZ / base for base in CARPETAS_BASE_DE_RUTAS]
    for carpeta_del_skill in archivo.parents:
        if carpeta_del_skill.parent == RAIZ / "skills":
            carpetas.append(carpeta_del_skill)
    return any((carpeta / ruta_citada).exists() for carpeta in carpetas)


def validar_rutas_citadas() -> list[str]:
    hallazgos: list[str] = []
    for archivo in ARCHIVOS_CON_RUTAS_CITADAS:
        relativo = archivo.relative_to(RAIZ)
        for numero, linea in enumerate(archivo.read_text(encoding="utf-8").splitlines(), start=1):
            if SE_CREA_EN_UNA_ETAPA.search(linea):
                continue
            for ruta_citada in RUTA_CITADA.findall(linea):
                if ruta_citada.startswith(PREFIJOS_DE_OTRO_REPOSITORIO):
                    continue
                if not existe_la_ruta_citada(ruta_citada, archivo):
                    hallazgos.append(f"{relativo}:{numero}: la ruta citada {ruta_citada} no existe")
    return hallazgos


def main() -> int:
    hallazgos = validar()
    for hallazgo in hallazgos:
        print(hallazgo)
    print(f"{len(ARCHIVOS)} documentos y {len(ARCHIVOS_CON_RUTAS_CITADAS)} archivos con rutas citadas revisados, {len(hallazgos)} hallazgos.")
    return 1 if hallazgos else 0


if __name__ == "__main__":
    sys.exit(main())
