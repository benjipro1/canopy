#!/bin/sh
# Regenera el esquema que usa el cliente Swift a partir del código del backend (no necesita el servidor corriendo).
set -e
root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$root/backend"
uv run python - "$root/ios/CanopyKit/Sources/CanopyAPI/openapi.json" <<'EOF'
import json
import sys

from app.main import app


def is_null(schema):
    return schema == {"type": "null"}


def simplify(node):
    """swift-openapi-generator ignora `anyOf: [X, {type: null}]` (como FastAPI escribe los opcionales)
    y descarta el campo entero. Se reemplaza por X y el campo deja de ser requerido, así que en Swift queda `X?`."""
    if isinstance(node, list):
        return [simplify(item) for item in node]
    if not isinstance(node, dict):
        return node
    node = {key: simplify(value) for key, value in node.items()}
    for key, value in list(node.get("properties", {}).items()):
        if nullable(value):
            node["properties"][key] = unwrap(value)
            if key in node.get("required", []):
                node["required"].remove(key)
    if "schema" in node and nullable(node["schema"]):  # parámetros de query
        node["schema"] = unwrap(node["schema"])
        node["required"] = False
    if node.get("required") == []:
        del node["required"]
    return node


def nullable(schema):
    branches = schema.get("anyOf", [])
    return len(branches) == 2 and any(map(is_null, branches))


def unwrap(schema):
    (inner,) = [branch for branch in schema["anyOf"] if not is_null(branch)]
    rest = {key: value for key, value in schema.items() if key != "anyOf"}
    return {**inner, **rest}


spec = simplify(app.openapi())
# Si queda algún null, el generador volvería a descartar un campo en silencio (p. ej. un anyOf con 3 ramas)
assert '{"type": "null"}' not in json.dumps(spec), "quedó un esquema null sin simplificar"
with open(sys.argv[1], "w", encoding="utf-8") as file:
    json.dump(spec, file, indent=2, ensure_ascii=False)
    file.write("\n")
EOF
echo "ios/CanopyKit/Sources/CanopyAPI/openapi.json actualizado"
