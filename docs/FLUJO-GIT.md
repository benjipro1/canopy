# Flujo de ramas

```
main      ●─────────────────●──────────●───────▶  lo que corre en Portainer (siempre desplegable)
           \               / \        /
develop     ●──●──●──●────●───●──●───●────────▶  integración de lo que está en desarrollo
               \  /  \  /          \/
feat/...        ●     ●            fix/...
                                   hotfix/... (sale de main, vuelve a main y a develop)
```

## Ramas permanentes

| Rama | Para qué | Quién escribe |
|---|---|---|
| `main` | Lo desplegado. Portainer construye y despliega el stack desde aquí. | Solo merges desde `develop` (una versión) o desde `hotfix/*`. Nunca commits directos. |
| `develop` | Lo terminado que todavía no se despliega. Debe compilar y pasar las pruebas. | Merges desde las ramas de trabajo. |

## Ramas de trabajo

Salen de `develop` y vuelven a `develop` (con `--no-ff` o un PR), salvo `hotfix/*`.

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `feat/` | Funcionalidad nueva | `feat/canopy-58-exportar-csv` |
| `fix/` | Corrección de un bug en desarrollo | `fix/canopy-23-patch-null-500` |
| `hotfix/` | Corrección urgente de lo desplegado. **Sale de `main`**, se integra en `main` y también en `develop`. | `hotfix/secret-key-por-defecto` |
| `chore/` | Mantenimiento, dependencias, herramientas | `chore/graphify-roadmap` |
| `docs/` | Solo documentación | `docs/flujo-ramas` |
| `refactor/` | Cambios internos sin cambiar comportamiento | `refactor/ingesta-mqtt` |
| `test/` | Solo pruebas | `test/cobertura-endpoints` |
| `ci/` | GitHub Actions, Docker, despliegue | `ci/github-actions` |

Si la rama resuelve un issue de Linear, incluye su identificador (`canopy-58`) para que Linear la enlace.

## Mensajes de commit

En español, en imperativo y con el mismo prefijo que la rama (estilo Conventional Commits):

```
feat: exportar riegos y lecturas a CSV
fix: devolver 422 en PATCH con null en campos obligatorios
```

## Publicar una versión

1. `develop` está en verde (pruebas, lint y build).
2. `git switch main && git merge --no-ff develop`
3. Etiqueta la versión: `git tag -a v0.5.0 -m "F4 desplegado"` y `git push origin main --tags`.
4. Portainer vuelve a desplegar el stack desde `main` (con el webhook o la actualización automática del stack Git).
