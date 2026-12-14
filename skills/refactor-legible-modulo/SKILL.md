---
name: refactor-legible-modulo
description: Procedimiento para ejecutar una etapa del refactor del frontend Angular (fase FR, etapas R0 a R13 de `docs/plan-refactor.md`) sobre un módulo, `shared`, `core` o los estilos globales. Mide primero, lleva a `shared/` la lógica repetida, separa cada componente en `.ts`, `.html` y `.scss`, pasa los estilos a los tokens de la maqueta, renombra con nombres descriptivos y deja una sola forma de traer datos, sin carreras. Mejora las vistas y su comportamiento responsivo, ajusta las pruebas y verifica con lint, validadores, pruebas, builds y un recorrido con el backend real. Trabaja con ramas `refactor/Rn-…`, commits por tipo y un informe para el PR. Úsala cuando se pida refactorizar, ordenar, limpiar, hacer legible, mejorar nombres, separar archivos, unificar estilos o mejorar las vistas de un módulo (M01 a M09), un feature, `shared`, `core` o una pantalla. Úsala también para ejecutar o continuar una etapa del plan de refactor.
---

# Ejecutar una etapa del refactor

Carga antes `contexto-frontend` y `codigo-legible`. Este skill dice **cómo** se ejecuta una etapa;
las reglas de cómo queda el código están en `codigo-legible`. Qué abarca cada etapa (rama, archivos
previstos, commits, criterio de salida) está en `docs/plan-refactor.md`, sección 6. El modelo a
imitar es el piloto del calendario, explicado en `docs/como-funciona-el-calendario.md`.

## Reglas de la vuelta

- **Una etapa por vuelta**, en el orden del plan. Si el pedido no dice cuál, toma la primera
  pendiente de la tabla de avance (sección 12 del plan) y dilo al empezar.
- **Una etapa empieza cuando la anterior está terminada**: sus commits hechos y su rama en GitHub.
  **No hace falta esperar a que su PR se fusione.** Si todavía no se fusionó, la rama nueva sale de
  la rama anterior (paso 1), y se pone al día con `staging` cuando la anterior se fusione.
- Las decisiones DR-1 a DR-11 del plan que el autor no haya aprobado no se ejecutan. Si una etapa
  depende de una, pregunta.
- No se hace commit, push ni PR sin que el autor lo pida.
- **Los archivos previstos del plan son una guía, no un límite.** La meta es que el módulo quede
  rehecho con la plantilla del piloto y funcionando. Si para lograrlo hace falta crear, dividir,
  mover dentro de su carpeta o modificar otros archivos, incluso de otro módulo (un componente que
  pasa a `shared/`, una llamada a un método renombrado, un estilo que pasa a global), se hace,
  siguiendo las reglas, y se nombra en el informe, en «Archivos fuera de lo previsto». Lo que en otro
  módulo solo sería una mejora y no hace falta para esta etapa, se anota para la etapa de ese módulo.

## Paso 0. Planificar en GitHub (obligatorio)

Antes de tocar código, la etapa tiene que estar planificada en el GitHub Project: su issue y de 2 a
5 subtareas generales. Sigue el skill `gestion-github`: propón las tareas, da los comandos y espera a
que el autor confirme que los ejecutó. Al cerrar, el PR lleva `Closes #n` por cada uno.

## Paso 1. Preparar y medir

1. `git fetch` y `git status`. Si hay cambios ajenos sin commitear, avisa y no los mezcles. La rama
   nueva sale de:
   - `staging`, si la etapa anterior ya se fusionó: `git switch -c refactor/Rn-<nombre> origin/staging`;
   - la rama de la etapa anterior, si su PR sigue abierto:
     `git switch -c refactor/Rn-<nombre> origin/refactor/R<n-1>-<nombre>`.
     Su PR se abre contra `staging` después de que se fusione el anterior, o contra la rama anterior
     si se quiere antes. Si el PR anterior recibe cambios, se traen con `git merge` de su rama.
     Cuando el anterior se fusione: `git fetch && git merge origin/staging`.
2. Mira `node -v`. El CI usa Node 20 (`frontend/.nvmrc`) y es la referencia. Si la máquina tiene
   otra versión, sigue, pero dilo en el informe: si algo pasa en local y falla en el CI, manda el CI
   (defecto RD-40).
3. Línea base:
   ```bash
   cd frontend && npm run test:ci 2>&1 | grep -E "TOTAL|FAILED"        # cantidad de pruebas
   cd .. && bash skills/refactor-legible-modulo/scripts/inventario.sh features/<modulo>
   ```
4. Lee del catálogo de lo compartido (`skills/codigo-legible/references/catalogo-compartido.md`) la
   sección «Pendientes de unificar», y del plan, la etapa: sus archivos previstos, sus riesgos y lo
   pendiente del PR #48 que le toque.
5. Si la etapa cambia vistas y el backend está disponible (`docker compose up -d` en
   `../LogisticaMinera`), anota su rama y commit y mira las pantallas del módulo a 360, 768 y
   1280 px antes de tocarlas. Las capturas son opcionales: solo si el autor las pide. Si el backend
   no está disponible, sigue y dilo en el informe.

## Paso 2. Lo compartido primero

Si el módulo necesita una fórmula, una constante o un estilo que no está en `shared/` ni en
`src/styles/`, créalo allí primero, con su prueba, y agrégalo al catálogo. Reemplaza las copias de
todo el proyecto si el reemplazo es mecánico; si no, anótalo para la etapa de ese módulo.

## Paso 3. Commits por tipo

Cada commit deja todo en verde y se puede revertir solo. Mensajes sin tildes; el alcance es el
módulo (`M07`) o `estilos`, `shared`, `core` o `FR`.

| N.° | Commit | Qué contiene | Cuidado con |
|---|---|---|---|
| 1 | `refactor(Mnn): separa plantillas y estilos en archivos propios` | `template:` pasa a `.html` y `styles:` a `.scss`, **sin retocar nada** | RD-05, RD-34 |
| 2 | `refactor(Mnn): estilos con los tokens del sistema visual` | Tamaños, colores, radios y `@media` pasan a tokens y mixins; lo que ya resuelve una clase global, se borra | RD-23, RD-24, RD-29 |
| 3 | `refactor(Mnn): nombres descriptivos en servicio, paginas y piezas` | Solo nombres, en todos los archivos que los usan, incluidos los `createSpyObj` | RD-01, RD-02, RD-03 |
| 4 | `refactor(Mnn): formulas como receta y logica compartida` | Se acaban `reduce`, ternarios anidados y letras sueltas; se usa lo de `shared/` | RD-08 a RD-12 |
| 5 | `fix(Mnn): <falla> (DEF-Fnnn)` | Un commit por falla, con la prueba que la habría detectado. Aquí van las carreras (patrones de la Regla 6) | RD-14 a RD-20 |
| 6 | `refactor(Mnn): vistas alineadas con la maqueta y responsivas` | Lo que pida la comparación con la maqueta en los tres anchos | RD-29 a RD-34 |
| 7 | `test(Mnn): pruebas legibles y por pantalla` | `codigo-legible/references/pruebas-legibles.md`; un `.spec.ts` por pantalla (DR-10) | RD-48 |
| 8 | `chore(Mnn): activa las reglas del refactor en el modulo` | Las carpetas del módulo entran en `files` del override de `.eslintrc.json` que activa `id-denylist` como `error` (esa lista también la lee `validar_estilos.py`), y `maxWarnings` de `angular.json` baja al número de avisos que queda | — |
| 9 | `docs(Mnn): pantallas, decisiones, catalogo y estado` | `pantallas.md`, `decisiones.md` (desde D-F48), el catálogo y la tabla de avance del plan | RD-47 |

Un tipo que no aplica a la etapa se salta. Corre las pruebas después de cada commit; un error se
encuentra rápido cuando hay pocos cambios entre una corrida y otra.

**Durante el commit 3 (nombres):** el servicio usa `obtener…`, `buscar…`, `listar…`, `exportar…`,
`registrar…`, `actualizar…` o `anular…`. No se cambian las direcciones del servidor, los
parámetros, el cuerpo, las propiedades de `models/`, las rutas (D-F13) ni el nombre de un `input()`
ligado a una ruta.

**Durante el commit 6 (vistas):** compara cada pantalla con la maqueta
(`../LogisticaMinera/Mockup/index.html`) y con `docs/pantallas.md`. Si difieren, gana la
documentación (riesgo R5 del plan de implementación) y se anota. Mejorar la vista es presentación:
no agrega pasos, campos ni funciones.

## Paso 4. Verificar

Desde `frontend/`:

```bash
npx prettier --write <archivos cambiados>
npm run format:check
npx ng lint                         # 0 errores; los avisos del módulo, en 0
npm run test:ci                     # cantidad ≥ línea base, cobertura ≥ 80 %
npx ng build --configuration production
npx ng build --configuration preproduction
```

Desde la raíz:

```bash
python3 scripts/validar_docs.py
python3 scripts/validar_estilos.py        # existe desde la etapa R1
bash skills/refactor-legible-modulo/scripts/inventario.sh features/<modulo>
```

**Recorrido**, si la etapa tocó pantallas y el backend está disponible:
- Con el backend real, cada cuenta (Administrador, Administrativo, Supervisor).
- Cada pantalla del módulo a 360, 768 y 1280 px (y 600, 1100 y 1180 px si cambió la disposición).
- **Lista de revisión por pantalla:**
  - Sin desplazamiento horizontal y zonas táctiles de 44 px.
  - Foco visible y navegación con teclado.
  - Información que no depende solo del color y mensajes del servidor literales.
  - Las acciones por rol correctas.
  - Se ve como la maqueta.
- Capturas solo si el autor las pide.

Si el backend real no se puede levantar, la verificación mínima son las pruebas automáticas, el
lint, los validadores y los builds; dilo en el informe y anota qué pantallas quedan por recorrer. No uses una base de datos del usuario
ni otro motor (el backend necesita PostgreSQL). Un servidor de prueba fuera del repositorio sirve
para mirar una pantalla, pero no reemplaza el recorrido.

**Defectos:** revisa en `references/defectos-a-prevenir.md` las secciones que tocan lo que cambió la
etapa. Para cada defecto aplicable, nombra en el informe la prueba o la revisión que lo cubre.

## Paso 5. Informe y avance

Este informe va como cuerpo del PR `FR-Rn · <nombre>`:

```markdown
## FR-Rn — <nombre>
**Rama:** refactor/Rn-… · **Backend verificado:** <commit>
**Pruebas:** antes X, ahora Y, todas en verde · cobertura Z % · lint y validadores en 0 · builds correctos
### Nombres cambiados
| Archivo | Antes | Ahora |
### Llevado a shared/ o a src/styles/
| Qué | Desde dónde | Quién más lo usa ahora |
### Fallas corregidas
| DEF | Qué pasaba | Prueba que lo cubre |
### Vistas
Capturas antes y después a 360, 768 y 1280 px; diferencias con la maqueta que quedan, y por qué
### Defectos del catálogo revisados
RD-xx: cómo se cubrió
### Archivos fuera de lo previsto, y por qué
### Inventario: antes → después
### Pendiente y por qué
```

Después, en el último commit de la etapa:
1. La etapa queda marcada en la tabla de avance de `docs/plan-refactor.md`.
2. El catálogo de lo compartido queda al día.
3. Las decisiones nuevas quedan en `docs/decisiones.md`.

## Lo que no se hace en una etapa

- Mejorar de paso otro módulo cuando no hace falta para esta etapa: se anota para su etapa. (Si hace falta, se hace y se informa.)
- Mover carpetas (DR-3), cambiar reglas de negocio, mensajes del servidor, rutas, `models/` o
  `environments/`.
- Agregar dependencias.
- Debilitar o borrar una prueba para que pase.
- Dejar un renombre a medias. Si no se completa, se revierte.
