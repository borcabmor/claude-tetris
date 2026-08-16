---
description: Crea un git worktree aislado y ejecuta ahí las instrucciones dadas
argument-hint: <instrucciones de la tarea>
---

El usuario dio estas instrucciones para ejecutar en un worktree aislado:

$ARGUMENTS

Pasos a seguir:

1. Basándote en el requerimiento anterior, determina un nombre corto en kebab-case (2-4 palabras, en inglés, descriptivo de la tarea) para usar como `[nombre]` del worktree. Ej: "arreglar el bug del hold" -> `fix-hold-bug`.
2. Verifica el estado de git (`git status`) antes de crear el worktree, sin tocar cambios sin commitear del árbol principal.
3. Crea el worktree con una rama nueva basada en `main`:
   `git worktree add .trees/[nombre] -b [nombre]`
   (si `.trees/` no existe, se crea automáticamente por el comando).
4. Una vez creado, todo el trabajo de esta tarea debe ejecutarse DENTRO de `.trees/[nombre]` — lee, edita y corre comandos ahí, no en el directorio principal del repo. Trátalo como un checkout completamente independiente.
5. Ejecuta las instrucciones del requerimiento dentro de ese worktree (implementación, pruebas manuales, etc.), siguiendo las reglas de CLAUDE.md del proyecto.
6. No hagas commit, push, ni merge del trabajo salvo que el usuario lo pida explícitamente. Al terminar, informa en qué worktree y rama quedó el trabajo, y qué falta (ej. revisar y mergear a `main`).
