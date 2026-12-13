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
- **No se empieza una etapa si la anterior no está fusionada en `staging`.** Si no lo está, dilo y
  detente.
- Las decisiones DR-1 a DR-11 del plan que el autor no haya aprobado no se ejecutan. Si una etapa
  depende de una, pregunta.
- No se hace commit, push ni PR sin que el autor lo pida.

## Paso 1. Preparar y medir

1. `git fetch` y `git status`. La rama sale de `staging` actualizado:
   `git switch -c refactor/Rn-<nombre> origin/staging`. Si hay cambios ajenos sin commitear, avisa y
   no los mezcles.
2. Comprueba `node -v`: debe ser 20 (`frontend/.nvmrc`). Con otra versión, avisa antes de seguir
   (defecto RD-40).
3. Línea base:
   ```bash
   cd frontend && npm run test:ci 2>&1 | grep -E "TOTAL|FAILED"        # cantidad de pruebas
   cd .. && bash skills/refactor-legible-modulo/scripts/inventario.sh features/<modulo>
   ```
4. Lee del catálogo de lo compartido (`skills/codigo-legible/references/catalogo-compartido.md`) la
   sección «Pendientes de unificar», y del plan, la etapa: sus archivos previstos, sus riesgos y lo
   pendiente del PR #48 que le toque.
5. Si la etapa cambia vistas: levanta el backend (`docker compose up -d` en `../LogisticaMinera`, en
   su `main`, y anota el commit), corre `flush` y `cargar_datos_prueba`, y toma las capturas «antes»
   de las pantallas del módulo a 360, 768 y 1280 px.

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
| 7 | `test(Mnn): pruebas legibles y por pantalla` | `references/pruebas-legibles.md` de `codigo-legible`; un `.spec.ts` por pantalla (DR-10) | RD-48 |
| 8 | `chore(Mnn): activa las reglas del refactor en el modulo` | Las carpetas del módulo entran en la lista del trinquete de `.eslintrc.json` (desde R1) | — |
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

**Recorrido**, si la etapa tocó pantallas:
- Con el backend real, cada cuenta (Administrador, Administrativo, Supervisor).
- Cada pantalla del módulo a 360, 768 y 1280 px (y 600, 1100 y 1180 px si cambió la disposición).
- **Lista de revisión por pantalla:**
  - Sin desplazamiento horizontal y zonas táctiles de 44 px.
  - Foco visible y navegación con teclado.
  - Información que no depende solo del color y mensajes del servidor literales.
  - Las acciones por rol correctas.
  - Se ve como la maqueta.
- Capturas «después» en `docs/evidencias/refactor/<etapa>/` (si DR-6 está aprobada).

Si el backend real no se puede levantar, dilo en el informe. No uses una base de datos del usuario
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
### Inventario: antes → después
### Pendiente y por qué
```

Después, en el último commit de la etapa:
1. La etapa queda marcada en la tabla de avance de `docs/plan-refactor.md`.
2. El catálogo de lo compartido queda al día.
3. Las decisiones nuevas quedan en `docs/decisiones.md`.

## Lo que no se hace en una etapa

- Tocar un módulo que no es de la etapa, salvo los reemplazos mecánicos de lo compartido (paso 2).
- Mover carpetas (DR-3), cambiar reglas de negocio, mensajes del servidor, rutas, `models/` o
  `environments/`.
- Agregar dependencias.
- Debilitar o borrar una prueba para que pase.
- Dejar un renombre a medias. Si no se completa, se revierte.
