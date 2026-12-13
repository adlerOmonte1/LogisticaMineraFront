#!/usr/bin/env bash
# Inventario de legibilidad de un módulo del frontend.
# Uso, desde la raíz del repositorio:
#   bash .claude/skills/refactor-legible-modulo/scripts/inventario.sh features/consulta
#   bash .claude/skills/refactor-legible-modulo/scripts/inventario.sh shared
# Solo lee archivos: no cambia nada. Sirve para medir antes y después del refactor.

set -u

if [ $# -lt 1 ]; then
  echo "Uso: bash $0 <carpeta dentro de frontend/src/app> (por ejemplo: features/consulta)"
  exit 1
fi

RAIZ="frontend/src/app"
CARPETA="$RAIZ/$1"
if [ ! -d "$CARPETA" ]; then
  echo "No existe la carpeta $CARPETA. Ejecútalo desde la raíz del repositorio."
  exit 1
fi

CODIGO=$(find "$CARPETA" -name '*.ts' ! -name '*.spec.ts')
PLANTILLAS=$(find "$CARPETA" -name '*.html')
ESTILOS=$(find "$CARPETA" -name '*.scss')
PRUEBAS=$(find "$CARPETA" -name '*.spec.ts')

contar_lineas() {
  if [ -z "$1" ]; then echo 0; return; fi
  # shellcheck disable=SC2086
  cat $1 | wc -l | tr -d ' '
}

buscar() {
  # $1 = título, $2 = patrón (grep -E), $3 = archivos, $4 = patrón a descartar (opcional)
  local titulo="$1" patron="$2" archivos="$3" descartar="${4:-^$}" resultado
  if [ -z "$archivos" ]; then return; fi
  # Se descartan las líneas de comentario (las que empiezan con *, /* o //).
  # shellcheck disable=SC2086
  resultado=$(grep -nE "$patron" $archivos 2>/dev/null \
    | grep -vE '^[^:]+:[0-9]+:[[:space:]]*(\*|/\*|//)' \
    | grep -vE "$descartar" \
    | sed "s#^$RAIZ/##")
  local cantidad=0
  if [ -n "$resultado" ]; then cantidad=$(echo "$resultado" | wc -l | tr -d ' '); fi
  echo ""
  echo "## $titulo: $cantidad"
  if [ -n "$resultado" ]; then echo "$resultado" | head -25; fi
  if [ "$cantidad" -gt 25 ]; then echo "  … y $((cantidad - 25)) más"; fi
}

echo "# Inventario de $1"
echo ""
echo "Archivos de código: $(echo "$CODIGO" | grep -c . )  ($(contar_lineas "$CODIGO") líneas)"
echo "Plantillas .html:   $(echo "$PLANTILLAS" | grep -c . )  ($(contar_lineas "$PLANTILLAS") líneas)"
echo "Archivos de prueba: $(echo "$PRUEBAS" | grep -c . )  ($(contar_lineas "$PRUEBAS") líneas)"

echo ""
echo "## Archivos de código con más de 250 líneas"
for archivo in $CODIGO; do
  lineas=$(wc -l < "$archivo" | tr -d ' ')
  if [ "$lineas" -gt 250 ]; then echo "$lineas  ${archivo#"$RAIZ/"}"; fi
done

TODO="$CODIGO $PLANTILLAS"

buscar "Nombres que no dicen qué hacen (cargar, datos, base, api, procesar…)" \
  '(^|[^A-Za-z_.])(cargar|datos|data|procesar|manejar|base|api|info|item|aux|temp|res|resp)[[:space:]]*(=|\(|:)' "$CODIGO"

buscar "Parámetros de una sola letra en funciones flecha" \
  '\(([a-z])(, ?[a-z])?\) =>|[ (]([a-z]) =>' "$CODIGO" '\.then\(\(m\) =>'

buscar "Plurales con ternario (=== 1 ?) → escribirCantidadEnSingularOPlural" \
  '=== 1 \?' "$TODO"

buscar "reduce / flatMap → for e if" \
  '\.(reduce|flatMap)\(' "$CODIGO"

buscar "Ternarios dentro de {{ }} o de un enlace de plantilla" \
  '\{\{[^}]*\?[^}]*:[^}]*\}\}|="[^"]*[^?]\? [^"]*:[^"]*"' "$TODO"

buscar "effect / untracked / toSignal / toObservable (solo en servicios y shared)" \
  '(^|[^A-Za-z])(effect|untracked|toSignal|toObservable)\(' "$CODIGO"

buscar "Fechas y zona horaria escritas a mano (¿usa shared/utils/fecha-hora.ts?)" \
  "America/Lima|'-05:00'|Intl\.DateTimeFormat|toISOString\(\)|getUTCDay|getDay\(\)" "$CODIGO"

buscar "Pipes creados como constante (new …Pipe()) → función de shared/utils" \
  'new [A-Za-z]+Pipe\(\)' "$CODIGO"

buscar "Componentes con la plantilla dentro del .ts (template:) → .html propio" \
  '^[[:space:]]*template:[[:space:]]*`' "$CODIGO"

buscar "Componentes con los estilos dentro del .ts (styles:) → .scss propio o clase global" \
  '^[[:space:]]*styles:[[:space:]]*(\[[[:space:]]*)?`' "$CODIGO"

buscar "Tamaños de letra, colores, radios y fuentes escritos a mano → tokens de src/styles/" \
  'font-size:[[:space:]]*[0-9.]+(px|rem|em)|#[0-9a-fA-F]{3,8}\b|border-radius:[[:space:]]*[0-9]|font-family:' "$CODIGO $ESTILOS"

buscar "@media con píxeles escritos a mano → mixins telefono, barra-compacta, columnas-apiladas" \
  '@media[^{]*[0-9]+px' "$CODIGO $ESTILOS"

buscar "::ng-deep o !important" \
  '::ng-deep|!important' "$CODIGO $ESTILOS"

buscar "Unir listas con «y» a mano" \
  "\.at\(-1\)|' y '|\} y \\$\{" "$CODIGO"

echo ""
echo "## Pedidos al servidor"
# shellcheck disable=SC2086
suscripciones=$(grep -c '\.subscribe(' $CODIGO 2>/dev/null | awk -F: '{s+=$2} END {print s+0}')
# shellcheck disable=SC2086
cancelaciones=$(grep -cE 'unsubscribe\(|takeUntilDestroyed|switchMap|crearListadoPaginado' $CODIGO 2>/dev/null | awk -F: '{s+=$2} END {print s+0}')
echo "subscribe: $suscripciones  ·  formas de cancelar (unsubscribe, takeUntilDestroyed, switchMap, listado paginado): $cancelaciones"
echo "Revisa que cada pantalla que pide datos cancele el pedido anterior y el pendiente al cerrarse."

SERVICIOS=$(find "$CARPETA" -path '*data-access*' -name '*.service.ts')
if [ -n "$SERVICIOS" ]; then
  echo ""
  echo "## Métodos públicos de los servicios de data-access (¿empiezan con obtener/buscar/listar/exportar/registrar/actualizar/anular?)"
  for servicio in $SERVICIOS; do
    echo "- ${servicio#"$RAIZ/"}"
    grep -nE '^  [a-z][A-Za-z]*\(' "$servicio" | grep -vE '^\s*[0-9]+:  (constructor|private|protected)' | sed 's/^/    /'
  done
fi

echo ""
echo "Fin del inventario. Compáralo con el de después del refactor."
