#!/usr/bin/env bash
# Tareas del repositorio en el GitHub Project: crear hitos, crear issues con sus campos,
# moverlos de estado y ver cómo va un hito. Lo ejecuta el autor desde la raíz del repositorio.
#
#   bash skills/gestion-github/scripts/tarea.sh hito  "FR · Refactor del frontend" "Descripción"
#   bash skills/gestion-github/scripts/tarea.sh crear --titulo "…" [opciones] <<'TEXTO'
#   Cuerpo del issue (Markdown)
#   TEXTO
#   bash skills/gestion-github/scripts/tarea.sh mover 52 "In Progress"
#   bash skills/gestion-github/scripts/tarea.sh ver   "FR · Refactor del frontend"
#
# Opciones de «crear»:
#   --titulo "…"         obligatorio
#   --etiquetas a,b      etiquetas existentes del repositorio
#   --hito "…"           título exacto del hito
#   --modulo M07         opción del campo «Módulo» (M01 a M09); se omite en tareas transversales
#   --puntos 3           campo «Puntos» (esfuerzo relativo: 1, 2, 3, 5, 8)
#   --inicio AAAA-MM-DD  campo «Inicio»
#   --fin AAAA-MM-DD     campo «Fin»
#   --estado "Todo"      campo «Status»: Todo (por defecto), In Progress o Done
#   --padre 52           número o título exacto del issue padre: la tarea queda como subtarea suya
#   --simular            muestra lo que haría, sin crear nada
#
# Solo bash 3.2 y gh (con permiso «project»). El proyecto se elige con PROYECTO_DUENO y
# PROYECTO_NUMERO (por defecto adlerOmonte1 y 2).

set -euo pipefail

DUENO="${PROYECTO_DUENO:-adlerOmonte1}"
NUMERO="${PROYECTO_NUMERO:-2}"

fallar() { echo "Error: $*" >&2; exit 1; }

repositorio() { gh repo view --json nameWithOwner --jq .nameWithOwner; }
proyecto_id() { gh project view "$NUMERO" --owner "$DUENO" --format json --jq .id; }

campo_id() {
  gh project field-list "$NUMERO" --owner "$DUENO" --format json \
    --jq ".fields[] | select(.name==\"$1\") | .id"
}

opcion_id() {
  gh project field-list "$NUMERO" --owner "$DUENO" --format json \
    --jq ".fields[] | select(.name==\"$1\") | .options[] | select(.name==\"$2\") | .id"
}

poner_seleccion() { # item, campo, opción
  local campo opcion
  campo=$(campo_id "$2"); opcion=$(opcion_id "$2" "$3")
  [ -n "$campo" ] || fallar "el proyecto no tiene el campo «$2»"
  [ -n "$opcion" ] || fallar "el campo «$2» no tiene la opción «$3»"
  gh project item-edit --id "$1" --project-id "$PID" --field-id "$campo" \
    --single-select-option-id "$opcion" > /dev/null
}

poner_numero() { # item, campo, número
  gh project item-edit --id "$1" --project-id "$PID" --field-id "$(campo_id "$2")" --number "$3" > /dev/null
}

poner_fecha() { # item, campo, fecha
  gh project item-edit --id "$1" --project-id "$PID" --field-id "$(campo_id "$2")" --date "$3" > /dev/null
}

item_de_issue() { # número de issue → id del ítem en el proyecto
  local nombre_repo
  nombre_repo=$(repositorio)
  gh project item-list "$NUMERO" --owner "$DUENO" --format json --limit 1000 \
    --jq ".items[] | select(.content.number==$1 and .repository==\"https://github.com/$nombre_repo\" or .content.number==$1 and .repository==\"$nombre_repo\") | .id" | head -1
}

comando_hito() {
  local titulo="${1:-}" descripcion="${2:-}" repo existente
  [ -n "$titulo" ] || fallar "falta el título del hito"
  repo=$(repositorio)
  existente=$(gh api "repos/$repo/milestones?state=all&per_page=100" \
    --jq ".[] | select(.title==\"$titulo\") | .number")
  if [ -n "$existente" ]; then
    echo "El hito «$titulo» ya existe (#$existente)."
  else
    gh api "repos/$repo/milestones" -f title="$titulo" -f description="$descripcion" --jq '"Hito creado: #\(.number) \(.title)"'
  fi
}

comando_crear() {
  local titulo="" etiquetas="" hito="" modulo="" puntos="" inicio="" fin="" estado="Todo" padre="" simular=no
  while [ $# -gt 0 ]; do
    case "$1" in
      --titulo) titulo="$2"; shift 2 ;;
      --etiquetas) etiquetas="$2"; shift 2 ;;
      --hito) hito="$2"; shift 2 ;;
      --modulo) modulo="$2"; shift 2 ;;
      --puntos) puntos="$2"; shift 2 ;;
      --inicio) inicio="$2"; shift 2 ;;
      --fin) fin="$2"; shift 2 ;;
      --estado) estado="$2"; shift 2 ;;
      --padre) padre="$2"; shift 2 ;;
      --simular) simular=si; shift ;;
      *) fallar "opción desconocida: $1" ;;
    esac
  done
  [ -n "$titulo" ] || fallar "falta --titulo"

  local cuerpo
  if [ -t 0 ]; then cuerpo=""; else cuerpo=$(cat); fi

  if [ "$simular" = si ]; then
    echo "Simulación (no se crea nada)"
    echo "  Título:    $titulo"
    echo "  Etiquetas: ${etiquetas:-—}   Hito: ${hito:-—}"
    echo "  Módulo: ${modulo:-—}   Puntos: ${puntos:-—}   Inicio: ${inicio:-—}   Fin: ${fin:-—}"
    echo "  Estado: $estado   Padre: ${padre:-—}"
    echo "  Cuerpo:"; printf '%s\n' "$cuerpo" | sed 's/^/    /'
    return
  fi

  local argumentos=(--title "$titulo" --body "$cuerpo")
  [ -n "$etiquetas" ] && argumentos+=(--label "$etiquetas")
  [ -n "$hito" ] && argumentos+=(--milestone "$hito")

  local url numero_issue item
  url=$(gh issue create "${argumentos[@]}")
  numero_issue="${url##*/}"
  echo "Issue creado: #$numero_issue $url"

  PID=$(proyecto_id)
  item=$(gh project item-add "$NUMERO" --owner "$DUENO" --url "$url" --format json --jq .id)
  poner_seleccion "$item" "Status" "$estado"
  [ -n "$modulo" ] && poner_seleccion "$item" "Módulo" "$modulo"
  [ -n "$puntos" ] && poner_numero "$item" "Puntos" "$puntos"
  [ -n "$inicio" ] && poner_fecha "$item" "Inicio" "$inicio"
  [ -n "$fin" ] && poner_fecha "$item" "Fin" "$fin"
  echo "  En el proyecto: Status=$estado${modulo:+ Módulo=$modulo}${puntos:+ Puntos=$puntos}${inicio:+ Inicio=$inicio}${fin:+ Fin=$fin}"

  if [ -n "$padre" ]; then
    local repo id_hijo
    repo=$(repositorio)
    case "$padre" in
      *[!0-9]*)
        local titulo_padre="$padre"
        padre=$(gh issue list --state open --limit 200 --json number,title \
          --jq ".[] | select(.title==\"$titulo_padre\") | .number" | head -1)
        [ -n "$padre" ] || { echo "  Aviso: no hay un issue abierto titulado «$titulo_padre»; no se enlazó"; return; }
        ;;
    esac
    id_hijo=$(gh api "repos/$repo/issues/$numero_issue" --jq .id)
    if gh api -X POST "repos/$repo/issues/$padre/sub_issues" -F sub_issue_id="$id_hijo" > /dev/null 2>&1; then
      echo "  Subtarea de #$padre"
    else
      echo "  Aviso: no se pudo enlazar como subtarea de #$padre; enlázala a mano si hace falta"
    fi
  fi
}

comando_mover() {
  local numero_issue="${1:-}" estado="${2:-}" item
  [ -n "$numero_issue" ] && [ -n "$estado" ] || fallar "uso: mover <número de issue> <Todo|In Progress|Done>"
  PID=$(proyecto_id)
  item=$(item_de_issue "$numero_issue")
  [ -n "$item" ] || fallar "el issue #$numero_issue no está en el proyecto"
  poner_seleccion "$item" "Status" "$estado"
  echo "Issue #$numero_issue → $estado"
}

comando_ver() {
  local hito="${1:-}"
  [ -n "$hito" ] || fallar "uso: ver \"<título del hito>\""
  gh project item-list "$NUMERO" --owner "$DUENO" --format json --limit 1000 \
    --jq ".items[] | select(.milestone.title==\"$hito\") | \"#\(.content.number)\t\(.status // \"—\")\t\(.title)\""
}

accion="${1:-}"
[ $# -gt 0 ] && shift
case "$accion" in
  hito) comando_hito "$@" ;;
  crear) comando_crear "$@" ;;
  mover) comando_mover "$@" ;;
  ver) comando_ver "$@" ;;
  *) sed -n '2,25p' "$0"; exit 1 ;;
esac
