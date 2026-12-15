#!/usr/bin/env python3
"""Revisión de estilos del frontend: nada escrito a mano fuera del sistema visual.

Qué busca, en los `.scss` y en los atributos `style="…"` de los `.html`:

  - colores escritos a mano (`#1c1a17`, `rgb(…)`, `rgba(…)`, `hsl(…)`): se usa `var(--label)`;
  - `font-family`: la tipografía es global;
  - `::ng-deep` y `!important`: se usa una clase global de `src/styles/componentes/`;
  - tamaños de letra y radios con valor fijo (`font-size: 13px`, `font: 600 16px …`,
    `border-radius: 14px`): se usan `var(--letra-…)` y `var(--radio-…)`;
  - `@media` con píxeles: se usa `@include telefono { … }` y los demás mixins de puntos de corte;
  - `@use` de un parcial que emite CSS: un componente solo importa `puntos-de-corte`.

Los tokens y los mixins viven en `frontend/src/styles/` (etapa R2) y su guía es
`skills/codigo-legible/references/sistema-visual.md`.

Dónde busca (trinquete, sección 5 del plan de refactor):

  - Por defecto, solo en las carpetas ya refactorizadas. La lista es la de `frontend/.eslintrc.json`:
    el override que activa `id-denylist` como `error`. Hay una sola fuente para lint y estilos.
  - Con `--deuda`, en todo `frontend/src/app` y solo cuenta, sin bloquear. Sirve para medir.

Sale con código 1 si encuentra algo en las carpetas ya refactorizadas, y lista cada hallazgo con
archivo y línea. Sin dependencias: solo la biblioteca estándar, como `validar_docs.py`.
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FRONTEND = RAIZ / "frontend"
CODIGO = FRONTEND / "src" / "app"
CONFIGURACION_DE_LINT = FRONTEND / ".eslintrc.json"

# La etapa R2 creó los tokens `--letra-…` y `--radio-…` y los mixins de puntos de corte: desde
# entonces, las reglas de letra, radio y `@media` también bloquean en las carpetas refactorizadas.
LOS_TOKENS_DE_R2_EXISTEN = True

# Cada regla: (nombre, patrón, qué se usa en su lugar, ¿ya bloquea?)
REGLAS = [
    ("color escrito a mano", re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\("), "una variable de color, por ejemplo var(--label)", True),
    ("font-family escrito a mano", re.compile(r"\bfont-family\s*:"), "la tipografía global", True),
    ("@media con píxeles", re.compile(r"@media[^{]*\d\s*px"), "@include telefono (o barra-compacta, columnas-apiladas)", LOS_TOKENS_DE_R2_EXISTEN),
    ("::ng-deep", re.compile(r"::ng-deep"), "una clase global en src/styles/componentes/", True),
    ("!important", re.compile(r"!\s*important"), "una clase global en src/styles/componentes/", True),
    ("tamaño de letra fijo", re.compile(r"\bfont-size\s*:\s*[\d.]+\s*(?:px|rem|em)\b"), "var(--letra-pequena), var(--letra-base)…", LOS_TOKENS_DE_R2_EXISTEN),
    # `font: 600 16px var(--font-d)` también fija el tamaño; `font: inherit` o `font: 600 var(--letra-base) …` no.
    ("tamaño de letra fijo en font", re.compile(r"\bfont\s*:[^;{]*?\b[\d.]+\s*(?:px|rem|em)\b"), "font: 600 var(--letra-subtitulo) var(--font-d)", LOS_TOKENS_DE_R2_EXISTEN),
    ("radio fijo", re.compile(r"\bborder-radius\s*:\s*[\d.]+\s*(?:px|rem|em)\b"), "var(--radio-…)", LOS_TOKENS_DE_R2_EXISTEN),
    # Los demás parciales de src/styles/ emiten CSS: importarlos repetiría ese CSS en cada componente (RD-25).
    ("@use de un parcial que emite CSS", re.compile(r"@use\s+['\"](?!puntos-de-corte['\"]|sass:)"), "@use 'puntos-de-corte' as *; los tokens se leen con var(--…)", True),
]

ATRIBUTO_STYLE = re.compile(r'\bstyle\s*=\s*"([^"]*)"')


def leer_carpetas_refactorizadas() -> list[Path]:
    """Devuelve las carpetas protegidas, tomadas de .eslintrc.json.

    El override protegido es el que activa `id-denylist` como error. De cada patrón se toma la
    carpeta: `src/app/features/consulta/pages/calendario/**/*.ts` → `…/pages/calendario`, y para un
    archivo suelto, su carpeta (`…/data-access/consulta-api.service.ts` → `…/data-access`).
    """
    configuracion = json.loads(CONFIGURACION_DE_LINT.read_text(encoding="utf-8"))
    carpetas: list[Path] = []
    for override in configuracion.get("overrides", []):
        regla = override.get("rules", {}).get("id-denylist")
        if not isinstance(regla, list) or regla[0] != "error":
            continue
        for patron in override["files"]:
            partes = []
            for parte in patron.split("/"):
                if "*" in parte or parte.endswith(".ts"):
                    break
                partes.append(parte)
            carpeta = FRONTEND.joinpath(*partes)
            if carpeta not in carpetas:
                carpetas.append(carpeta)
    return carpetas


def archivos_de_estilo(carpeta: Path) -> list[Path]:
    """`.scss` y `.html` dentro de la carpeta, sin las pruebas."""
    return sorted([*carpeta.rglob("*.scss"), *carpeta.rglob("*.html")])


def quitar_comentarios(texto: str) -> str:
    """Borra los comentarios `/* … */` y `// …` sin mover los números de línea."""

    def reemplazar_por_saltos(coincidencia: re.Match[str]) -> str:
        return "\n" * coincidencia.group(0).count("\n")

    sin_bloques = re.sub(r"/\*.*?\*/", reemplazar_por_saltos, texto, flags=re.DOTALL)
    return re.sub(r"(?<![:\"'(])//[^\n]*", "", sin_bloques)


def revisar_archivo(archivo: Path) -> list[tuple[int, str, str, bool]]:
    """Devuelve (línea, regla, qué usar, bloquea) por cada hallazgo del archivo."""
    texto = quitar_comentarios(archivo.read_text(encoding="utf-8"))
    hallazgos: list[tuple[int, str, str, bool]] = []
    for numero, linea in enumerate(texto.splitlines(), start=1):
        if archivo.suffix == ".html":
            coincidencia = ATRIBUTO_STYLE.search(linea)
            if coincidencia is None:
                continue
            linea = coincidencia.group(1)
        for nombre, patron, en_su_lugar, bloquea in REGLAS:
            if patron.search(linea):
                hallazgos.append((numero, nombre, en_su_lugar, bloquea))
    return hallazgos


def revisar_carpetas_refactorizadas() -> int:
    carpetas = leer_carpetas_refactorizadas()
    if not carpetas:
        print("No encontré carpetas refactorizadas en .eslintrc.json: algo se rompió en el trinquete.")
        return 1
    bloqueantes = 0
    deuda_que_aun_no_bloquea: Counter[str] = Counter()
    for carpeta in carpetas:
        for archivo in archivos_de_estilo(carpeta):
            for numero, nombre, en_su_lugar, bloquea in revisar_archivo(archivo):
                if bloquea:
                    bloqueantes += 1
                    print(f"{archivo.relative_to(RAIZ)}:{numero}: {nombre}. Usa {en_su_lugar}.")
                else:
                    deuda_que_aun_no_bloquea[nombre] += 1
    for nombre, cantidad in sorted(deuda_que_aun_no_bloquea.items()):
        print(f"(aviso, bloquea desde R2) {nombre}: {cantidad} en carpetas refactorizadas")
    cantidad_de_carpetas = len(carpetas)
    if bloqueantes:
        print(f"\n{bloqueantes} hallazgo(s) de estilo en {cantidad_de_carpetas} carpeta(s) refactorizada(s).")
        return 1
    print(f"Estilos: 0 hallazgos en {cantidad_de_carpetas} carpeta(s) refactorizada(s).")
    return 0


def medir_deuda_de_todo_el_proyecto() -> int:
    """Cuenta los hallazgos de todo `src/app` por regla. No bloquea: es la medida de la deuda."""
    por_regla: Counter[str] = Counter()
    por_modulo: Counter[str] = Counter()
    for archivo in archivos_de_estilo(CODIGO):
        for _numero, nombre, _en_su_lugar, _bloquea in revisar_archivo(archivo):
            por_regla[nombre] += 1
            relativo = archivo.relative_to(CODIGO).parts
            modulo = "/".join(relativo[:2]) if relativo[0] == "features" else relativo[0]
            por_modulo[modulo] += 1
    print("## Deuda de estilos de todo src/app")
    for nombre, cantidad in por_regla.most_common():
        print(f"- {nombre}: {cantidad}")
    print(f"- Total: {sum(por_regla.values())}")
    print("\n## Por carpeta")
    for modulo, cantidad in por_modulo.most_common():
        print(f"- {modulo}: {cantidad}")
    return 0


def main() -> int:
    if "--deuda" in sys.argv[1:]:
        return medir_deuda_de_todo_el_proyecto()
    return revisar_carpetas_refactorizadas()


if __name__ == "__main__":
    sys.exit(main())
