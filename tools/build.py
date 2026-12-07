#!/usr/bin/env python3
"""
Inserta los parciales compartidos (header, footer, íconos…) en cada página.
Simula los template-parts de WordPress mientras el sitio es estático.

  python3 tools/build.py

En cada página, el bloque
  <!-- INCLUDE:header --> … <!-- /INCLUDE:header -->
se reemplaza por partials/header.html. Es idempotente: se puede ejecutar
cuantas veces se quiera. El enlace del menú cuyo data-nav coincide con
<body data-page="…"> recibe aria-current="page".
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PARCIALES = RAIZ / "partials"
BLOQUE = re.compile(r"<!-- INCLUDE:(?P<n>[\w-]+) -->.*?<!-- /INCLUDE:(?P=n) -->", re.S)


def parcial(nombre: str) -> str:
    if nombre == "icons":
        return (RAIZ / "assets" / "icons" / "sprite.svg").read_text(encoding="utf-8").strip()
    return (PARCIALES / f"{nombre}.html").read_text(encoding="utf-8").strip()


def construir(pagina: Path) -> bool:
    html = pagina.read_text(encoding="utf-8")
    m = re.search(r'<body[^>]*data-page="([\w-]+)"', html)
    actual = m.group(1) if m else ""

    def reemplazo(mo):
        n = mo.group("n")
        cuerpo = parcial(n)
        if actual:
            cuerpo = cuerpo.replace(f'data-nav="{actual}"', f'data-nav="{actual}" aria-current="page"')
        return f"<!-- INCLUDE:{n} -->\n{cuerpo}\n<!-- /INCLUDE:{n} -->"

    nuevo = BLOQUE.sub(reemplazo, html)
    if nuevo != html:
        pagina.write_text(nuevo, encoding="utf-8")
        return True
    return False


if __name__ == "__main__":
    for p in sorted(RAIZ.glob("*.html")):
        print(("actualizado " if construir(p) else "sin cambios ") + p.name)
