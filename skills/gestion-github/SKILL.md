---
name: gestion-github
description: Planificación y seguimiento del trabajo del frontend en GitHub, con una forma de trabajo tipo Scrum. Cubre hitos, issues y subtareas, el GitHub Project (Status, Módulo, Puntos, Inicio, Fin), PR que cierran issues y el CI de GitHub Actions. Es obligatoria antes de empezar cada fase o etapa (FBn, FR-Rn), porque sus tareas se planifican en GitHub antes de escribir código, con textos generales y comprobables. Prepara los comandos `gh` y del script `tarea.sh` para que el autor los ejecute en su terminal. Úsala cuando se hable de GitHub Project, tablero, hito o milestone, issue, tarea o subtarea, sprint, Scrum, backlog, planificar o cerrar una etapa o fase, mover tareas, un PR que cierra issues, o el estado del CI.
---

# Gestión del trabajo en GitHub

Carga antes `contexto-frontend`. Las reglas de ramas, commits y etiquetas están en
`CONTRIBUTING.md` §2 y `docs/flujo-github.md`; este skill agrega **cómo se planifica y se sigue el
trabajo** en el GitHub Project.

**La meta:** que el trabajo se vea planificado, gradual y comprobable. Cada etapa tiene sus tareas
antes de empezar, avanza en el tablero y se cierra con un PR revisable y el CI en verde.

**Quién ejecuta:** Claude prepara los comandos; el autor los ejecuta en su terminal, igual que los
commits. Claude no crea, edita ni cierra nada en GitHub si el autor no se lo pide expresamente.

**Herramientas:** `gh` (con permiso `project`) y `skills/gestion-github/scripts/tarea.sh`:

| Comando | Qué hace |
|---|---|
| `tarea.sh hito "<título>" "<descripción>"` | Crea el hito si no existe |
| `tarea.sh crear --titulo "…" [opciones] <<'TEXTO' … TEXTO` | Crea el issue, lo agrega al proyecto, llena sus campos y, con `--padre`, lo deja como subtarea |
| `tarea.sh mover <n.°> "In Progress"` | Cambia el Status de un issue en el tablero |
| `tarea.sh ver "<hito>"` | Lista los issues del hito con su Status |
| `tarea.sh crear … --simular` | Muestra lo que haría, sin crear nada |

El proyecto es el n.° 2, «Logistica Minera CONSMIN», compartido con el backend. Sus campos son
**Status** (Todo, In Progress, Done), **Módulo** (M01 a M09), **Puntos**, **Inicio** y **Fin**.

## Scrum, en la medida justa

| Scrum | En este repositorio |
|---|---|
| Backlog del producto | El GitHub Project n.° 2 |
| Épica | Una fase (FBn, FR): su hito y su issue con la etiqueta `fase` |
| Sprint | Una etapa (FR-Rn) o un bloque de una fase. Sus tareas se planifican al empezarla |
| Elemento del sprint | Un issue: la etapa como padre y sus tareas como subtareas |
| Planificación | Los pasos 1 a 4 de «Antes de cada etapa» |
| Tablero | Status: Todo → In Progress → Done |
| Revisión | El PR con su informe, el CI en verde y la revisión del autor |
| Retrospectiva | Un comentario breve en el issue de la etapa al cerrarla (opcional) |
| Defecto | `DEF-Fnnn` con `incidencia` y `severidad:*` (`docs/flujo-github.md` §2) |

## La regla principal: primero la tarea, después el trabajo

Las tareas de una etapa se crean **antes** de empezarla, y es obligatorio. Un issue escrito después
para describir lo que ya se hizo no es planificación, y se nota.

Si durante el trabajo aparece algo que no estaba previsto, se crea una tarea nueva en ese momento,
con su fecha real. No se reescriben las anteriores para que coincidan con lo que pasó.

## Cómo se escriben las tareas

Generales, comprobables y en el lenguaje del proyecto. Una tarea dice **qué se quiere lograr** y
**cómo se sabe que se logró**, no cómo se va a programar.

**Título:** un verbo y lo que se busca, de 4 a 9 palabras.

**Cuerpo:**

```markdown
**Objetivo**
Una o dos frases sobre lo que se quiere lograr y para qué.

**Se considera hecho cuando**
- Dos a cuatro criterios que alguien pueda comprobar: pruebas en verde, la pantalla se ve igual o
  mejor, ya no hay X en el módulo, el CI pasa.
```

| Bien | Mal, por demasiado preciso | Mal, por vacío |
|---|---|---|
| «Ordenar los componentes de la consulta» | «Mover el template de pestana-ticket.component.ts a su .html y renombrar cargar() a pedirTicketAlServidor()» | «Refactor consulta» |
| «Unificar el manejo de fechas del sistema» | «Crear obtenerFechaDeHoyEnLima en fecha-hora.ts con RELOJ y reemplazar las 4 copias» | «Fechas» |
| «Revisar los estilos de forma automática» | «validar_estilos.py con regex para font-size, #hex y @media px» | «Estilos» |

Más reglas:
- **No se nombran** archivos, funciones, líneas ni el detalle de la solución. Tampoco se copia el
  plan técnico: el plan es la guía interna, y las tareas son lo que se compromete.
- **Granularidad:** por etapa, un issue de la etapa y de 2 a 5 subtareas. Nunca una tarea por
  archivo o por commit.
- **Gradual:** solo se planifica la etapa que empieza. Las siguientes, cuando les toque.
- **Puntos:** 1, 2, 3, 5 u 8, como esfuerzo relativo, no horas. Un issue de etapa no lleva puntos; sus
  subtareas sí.
- **Fechas:** `--inicio` es el día que empieza la etapa; `--fin`, una estimación razonable.
- **Módulo:** solo si la tarea es de un módulo (M01 a M09). Las transversales (`shared`, `core`,
  estilos, CI) van sin módulo.
- **Etiquetas:** `refactor` para la fase FR, `historia` para una HU, `incidencia` para un defecto;
  siempre `frontend`, y la del módulo (`M07`…) cuando aplique.
- Los textos se escriben como los escribe el equipo: en español, en primera persona del plural o
  impersonal, y sin firmas automáticas.

## Una vez por fase

Si la fase todavía no tiene hito ni issue (`gh issue list --label fase --state all`):

```bash
gh label create refactor --color 5319E7 --description "Ordenar el código sin cambiar lo que hace"
```

```bash
bash skills/gestion-github/scripts/tarea.sh hito "FR · Refactor del frontend" "Ordenar el código antes de la estabilización"
```

```bash
bash skills/gestion-github/scripts/tarea.sh crear --titulo "FR · Refactor del frontend" --etiquetas fase,refactor,frontend --hito "FR · Refactor del frontend" --estado "In Progress" --inicio 2026-12-13 <<'TEXTO'
**Objetivo**
Ordenar el código del frontend antes de la estabilización, para que sea fácil de leer y mantener.

**Se considera hecho cuando**
- Todas las etapas del refactor están cerradas.
- Las pruebas y el CI siguen en verde.
- Las pantallas funcionan igual o mejor que antes.
TEXTO
```

`gh label create` falla si la etiqueta ya existe: en ese caso se salta.

## Antes de cada etapa (obligatorio)

1. **Mira lo que ya existe**, para no duplicar:
   ```bash
   bash skills/gestion-github/scripts/tarea.sh ver "FR · Refactor del frontend"
   ```
2. **Propón las tareas en el chat**: el issue de la etapa y sus 2 a 5 subtareas, cada una con título,
   cuerpo, puntos y módulo. El autor las ajusta antes de crearlas.
3. **Da los comandos**, cada uno en su propio bloque `bash`:
   - Primero el issue de la etapa, con `--estado "In Progress"` y `--inicio` de hoy.
   - Después cada subtarea, con `--padre "<título exacto del issue de la etapa>"` y
     `--estado "Todo"`. El script busca el número por el título, así no hay que copiarlo.
4. **Espera la confirmación** del autor, o lee los números con `gh issue list --milestone "<hito>"`.
   Recién entonces empieza el trabajo de la etapa (`refactor-legible-modulo`).

## Durante la etapa

- Al empezar una subtarea: `bash skills/gestion-github/scripts/tarea.sh mover <n.°> "In Progress"`.
- Si aparece trabajo no previsto, se crea una subtarea nueva con `--padre`, en ese momento.
- Los commits no necesitan nombrar issues. El PR sí.

## Al cerrar la etapa

1. **El CI en verde** en la rama:
   ```bash
   gh pr checks <n.° del PR>
   ```
   No se fusiona con un check en rojo.
2. **El PR cierra sus issues.** El cuerpo empieza con una línea `Closes #n` por cada issue de la
   etapa (padre y subtareas) y sigue con el informe de la etapa.
3. **Tras la fusión**, comprueba que todo quedó en Done:
   ```bash
   bash skills/gestion-github/scripts/tarea.sh ver "<hito>"
   ```
   Lo que no se haya movido solo se pasa con `mover <n.°> Done`.
4. *Opcional:* un comentario de cierre en el issue de la etapa, con lo que salió bien, lo que cambió
   respecto de lo previsto y lo que queda pendiente:
   `gh issue comment <n.°> --body "…"`.

## GitHub Actions

| Workflow | Se dispara con cambios en | Qué revisa |
|---|---|---|
| `frontend.yml` | `frontend/**` | Formato, lint, pruebas con cobertura mínima de 80 %, builds de producción y preproducción con presupuesto |
| `docs.yml` | `docs/**`, `skills/**`, `README.md`, `CONTRIBUTING.md` | Enlaces y conceptos de la documentación (`scripts/validar_docs.py`) |

Para ver qué falló:

```bash
gh run list --branch <rama> --limit 5
```

```bash
gh run view <id> --log-failed
```

- **Un workflow nuevo**, como la revisión de estilos de la etapa R1, se agrega en su etapa y con su
  tarea.
- **Las automatizaciones del tablero** («Item closed» y «Pull request merged» pasan a Done) se
  activan una vez, en la web: *Project → ⋯ → Workflows*. Si no están activas, se usa `mover`.

## Lo que no se hace

- Crear, editar o cerrar en GitHub sin que el autor lo pida. Claude da los comandos.
- Issues que describen después lo que ya se hizo, como si se hubiera planificado.
- Tareas por archivo o por commit, o que copian el plan técnico.
- Planificar todas las etapas de una fase de una vez.
- Fusionar con el CI en rojo.
