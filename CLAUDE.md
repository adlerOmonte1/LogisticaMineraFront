# LogisticaMineraFront

Frontend Angular de la tesis *Sistema web inteligente para el control de inventarios de ingreso de
mineral*. Se trabaja en español.

## Antes de escribir o cambiar código

- Carga el skill `contexto-frontend` (contexto de la tesis) y el skill `codigo-legible` (cómo se
  escribe el código) antes de crear, modificar, revisar o proponer cualquier `.ts` o `.html` bajo
  `frontend/src/app`.
- Para refactorizar, sigue `refactor-legible-modulo` y el plan `docs/plan-refactor.md` (fase FR,
  etapas R0 a R13), una etapa por vez y en orden.
- Los skills viven en `skills/` (enlazado como `.claude/skills/`) y se versionan con el repositorio.
- Al empezar una tarea de código, di en una línea qué skills cargaste (por ejemplo: «Uso
  `contexto-frontend` y `codigo-legible`»). Si no cargaste ninguno, di por qué. Así el autor puede
  comprobar que las reglas se aplicaron.

## Lo que nunca se olvida

1. **Nombres que dicen qué hacen**: `pedirCalendarioAlServidor()`, `esElDiaSeleccionado(dia)`,
   `obtenerDetalleDelIngreso(id)`. Nunca `cargar`, `datos`, `base`, `api` ni letras sueltas.
2. **Antes de crear una constante o una fórmula, búscala** en
   `skills/codigo-legible/references/catalogo-compartido.md`. Fechas, horas, zona horaria, meses,
   plurales y formatos se reutilizan desde `shared/utils/`; no se copian en el módulo.
3. **Fórmulas como receta**: `for` e `if`, un paso por línea y un ejemplo de valores en el
   comentario. Nada de `reduce`, `flatMap` ni ternarios anidados.
4. **La vista no calcula**: ni ternarios ni textos armados en la plantilla.
5. **Cada componente en sus archivos** (`.ts`, `.html` y `.scss` si tiene estilos propios), nada
   de `template:` ni `styles:` dentro del `.ts`. **Estilos y fuentes globales**: tamaños de letra,
   colores, radios y puntos de corte salen de los tokens de la maqueta, nunca escritos a mano.
6. **Una sola forma de traer datos por caso**, con el pedido anterior cancelado (Regla 6 de
   `codigo-legible`).
7. No se mueven carpetas (DR-3) y el comportamiento no cambia sin avisar: cada falla corregida va en
   su commit `fix(…)` con su prueba.
8. El servidor manda (D-08) y sus mensajes se muestran literales.

## Git

- Ramas, formato de commits, PR y etiquetas: `CONTRIBUTING.md` §2 y `docs/flujo-github.md`. En el
  refactor, la rama y los commits de cada etapa están en `docs/plan-refactor.md` §6.
- Los acuerdos personales del autor sobre commits están en `CLAUDE.local.md` (local, no se versiona).
  Si existe, se siguen.
- Nunca `git add .` ni `git add -A`: siempre rutas explícitas.
- **Antes de empezar cada fase o etapa, se planifican sus tareas en GitHub** con el skill
  `gestion-github` (hito, issue de la etapa y subtareas en el GitHub Project). Es obligatorio. Claude
  da los comandos y el autor los ejecuta.

## Verificación

Desde `frontend/` (el CI usa Node 20 y es la referencia): `npm run format:check`, `npx ng lint`, `npm run test:ci` y los
builds de producción y preproducción, todo en verde, y la cantidad de pruebas nunca baja. Desde la
raíz: `python3 scripts/validar_docs.py` y `python3 scripts/validar_estilos.py`. Ramas `refactor/Rn-…` desde `staging`, o desde la rama de la etapa anterior si su PR sigue abierto. No se hace commit,
push ni PR sin que el autor lo pida.
