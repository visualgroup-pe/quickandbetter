#!/usr/bin/env python3
"""
Quick & Better — utilidades de imágenes (requiere Pillow: pip install Pillow)

  python3 tools/imagenes.py optimizar     # genera JPG + WebP en todos los tamaños
                                          # a partir de assets/img/originales/
  python3 tools/imagenes.py placeholders  # (re)genera los placeholders de marca
  python3 tools/imagenes.py srcset        # alinea srcset, width y height de las
                                          # páginas con los tamaños de FOTOS

Para reemplazar una foto: coloca el original (JPG o PNG, en buena resolución)
en assets/img/originales/ con el MISMO nombre base que aparece en FOTOS
(p. ej. originales/02-diagnostico.jpg) y ejecuta "optimizar".
El script recorta al aspect ratio correcto (centrado) y crea:
  02-diagnostico.jpg / .webp          (tamaño completo)
  02-diagnostico-600.jpg / -600.webp  (variante para móvil)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
IMG = RAIZ / "assets" / "img"
ORIGINALES = IMG / "originales"

# nombre: (ancho, alto, variantes, descripción para el placeholder)
FOTOS = {
    # Regla: nunca se amplía. El ancho completo cabe dentro del original y las
    # variantes cubren móvil (1x/2x) y escritorio (1x/2x) para que nada se vea borroso.
    # Hero: panorámica de los elevadores (original 2000×1116).
    "01-hero-taller": (2000, 1116, [1280, 1600], "Técnicos trabajando bajo autos en los elevadores"),
    # Recorte cuadrado del mismo original para el hero en móvil (dirección de arte)
    "01-hero-taller-m": (1116, 1116, [480, 760], "Hero móvil (cuadrado)"),
    "02-diagnostico": (1600, 1067, [600, 1000], "Escáner conectado al puerto OBD, pantalla con datos"),
    "03-mantenimiento": (1600, 1067, [600, 1000], "Cambio de aceite / filtros en elevador"),
    "04-reparacion": (1600, 1067, [600, 1000], "Técnico trabajando en motor o caja"),
    "05-pintura": (1600, 1067, [600, 1000], "Vehículo en cabina de pintura / horno"),
    "06-pickup": (860, 645, [600], "Pick-up de trabajo en el taller"),
    "07-furgoneta": (860, 645, [600], "Furgoneta o minivan comercial"),
    "08-camion": (860, 645, [600], "Camión liviano de reparto"),
    "09-flota-patio": (1600, 900, [600, 1000], "Varias unidades de una flota frente al taller"),
    # Panorámica de «Por qué Quick & Better»
    "10-asesor-checklist": (2000, 875, [800, 1280], "Asesor con checklist junto a las unidades"),
    "11-grua": (1200, 800, [600], "Grúa trasladando un vehículo"),
    "13-sede-salamanca": (1080, 608, [600], "Fachada de la sede Salamanca (Ate)"),
    "14-sede-lamolina": (1200, 675, [600], "Fachada de la sede La Molina"),
    "15-blog-mantenimiento": (1100, 619, [600], "Foto del artículo: mantenimiento preventivo"),
    "16-blog-diagnostico": (1100, 619, [600], "Foto del artículo: luces del tablero"),
    "17-blog-flotas": (1100, 619, [600], "Foto del artículo: gestión de flotas"),
    # Verticales 4:5 (lista de servicios). Salen del mismo original.
    "02-diagnostico-v": (1080, 1350, [480, 800], "Diagnóstico (vertical)"),
    "03-mantenimiento-v": (1080, 1350, [480, 800], "Mantenimiento (vertical)"),
    "04-reparacion-v": (1080, 1350, [480, 800], "Reparación (vertical)"),
    "05-pintura-v": (1080, 1350, [480, 800], "Pintura (vertical)"),
    # «Así trabajamos» (verticales 4:5)
    "18-recepcion": (1080, 1350, [360, 480, 800], "Recepción: el cliente entrega las llaves"),
    "19-inspeccion": (1080, 1350, [360, 480, 800], "Inspección bajo el vehículo en elevador"),
    "20-explicacion": (1080, 1350, [360, 480, 800], "El técnico explica el diagnóstico al cliente"),
    "21-trabajo": (1080, 1350, [360, 480, 800], "Dos técnicos trabajando bajo un vehículo"),
    # «Dentro del taller» (galería: 1 panorámica + 4 verticales iguales)
    "22-taller-pintura": (2000, 848, [800, 1280], "Área de pintura con cabina"),
    "23-cabina": (1080, 1350, [360, 480, 800], "Pick-up en la cabina de pintura"),
    "24-lavado": (1080, 1350, [360, 480, 800], "Lavado con espuma"),
    "25-pintura-detalle": (1080, 1350, [360, 480, 800], "Pintura y pistola junto a la cabina"),
    "26-secado": (1080, 1350, [360, 480, 800], "Secado a mano"),
}

# Las versiones "-v" (vertical) y "-m" (móvil) usan el original de su foto base
# (02-diagnostico-v → originales/02-diagnostico.*)
def origen_de(nombre):
    return nombre[:-2] if nombre.endswith(("-v", "-m")) else nombre

# Punto de encuadre por foto (x, y de 0 a 1) para el recorte. Por defecto, centrado.
# Las fotos provisionales son verticales: "y" elige qué franja horizontal se conserva.
FOCO = {
    "01-hero-taller-m": (0.6, 0.5),  # elevador central y los técnicos de la derecha
    "10-asesor-checklist": (0.5, 0.62),
    "02-diagnostico": (0.5, 0.77),
    "03-mantenimiento": (0.5, 0.61),
    "04-reparacion": (0.5, 0.66),
    "05-pintura": (0.5, 0.66),
    "09-flota-patio": (0.5, 0.7),
    "15-blog-mantenimiento": (0.5, 0.73),
    "16-blog-diagnostico": (0.5, 0.65),
    "17-blog-flotas": (0.5, 0.68),
    "19-inspeccion": (0.5, 0.42),
    "13-sede-salamanca": (0.5, 0.15),  # conserva el letrero completo
    "14-sede-lamolina": (0.5, 0.5),
    # Vehículos comerciales frente a la sede La Molina: el vehículo queda al centro
    "06-pickup": (0.46, 0.5),
    "07-furgoneta": (0.47, 0.5),
    "08-camion": (0.49, 0.5),
}

# Recorte previo (x0, y0, x1, y1 en fracciones del original) para acercarse al tema
# cuando la foto trae mucho cielo o fachada. Se aplica antes del encuadre final.
RECORTE = {
    # Encuadre cerrado sobre el vehículo: 900×647 px del original. La salida es
    # 860×645 (no se amplía) y basta para la tarjeta (≈405 px · 2x).
    "06-pickup": (0.235, 0.42, 0.685, 1.0),
    "07-furgoneta": (0.245, 0.42, 0.695, 1.0),
    "08-camion": (0.265, 0.42, 0.715, 1.0),
}

# Ajustes por foto: (calidad WebP, enfoque). El hero móvil es la primera imagen
# que baja un teléfono: va más ligero para no retrasar la carga.
AJUSTE = {
    "01-hero-taller-m": (70, False),
}

AZUL_MARCA = (8, 43, 74)
AZUL_LUZ = (15, 61, 102)
TEXTO_SUAVE = (214, 228, 236)
TEXTO_TENUE = (159, 188, 204)
NARANJA = (240, 126, 25)


def fuente(tam, negrita=True):
    candidatos = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if negrita else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/Library/Fonts/Arial Bold.ttf" if negrita else "/Library/Fonts/Arial.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if negrita else "C:/Windows/Fonts/arial.ttf",
    ]
    for c in candidatos:
        if Path(c).exists():
            return ImageFont.truetype(c, tam)
    return ImageFont.load_default()


def guardar(img, nombre, ancho_full, variantes):
    w, h = img.size
    tamanos = [(ancho_full, "")] + [(v, f"-{v}") for v in variantes]
    for ancho, sufijo in tamanos:
        alto = round(h * ancho / w)
        r = img.resize((ancho, alto), Image.LANCZOS) if ancho != w else img
        calidad, enfoque = AJUSTE.get(nombre, (78, True))
        if enfoque:  # enfoque suave tras reducir: devuelve el detalle que pierde el remuestreo
            r = r.filter(ImageFilter.UnsharpMask(radius=0.8, percent=70, threshold=2))
        r.save(IMG / f"{nombre}{sufijo}.jpg", "JPEG", quality=84, optimize=True, progressive=True, subsampling=0)
        r.save(IMG / f"{nombre}{sufijo}.webp", "WEBP", quality=calidad, method=6)


def placeholder(nombre, w, h, desc):
    img = Image.new("RGB", (w, h), AZUL_MARCA)
    # luz radial azul-luz en el centro
    luz = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(luz)
    pasos = 24
    for i in range(pasos):
        f = 1 - i / pasos
        d.ellipse(
            [w / 2 - w * 0.55 * f, h / 2 - h * 0.6 * f, w / 2 + w * 0.55 * f, h / 2 + h * 0.6 * f],
            fill=int(255 * (i + 1) / pasos),
        )
    img = Image.composite(Image.new("RGB", (w, h), AZUL_LUZ), img, luz)
    d = ImageDraw.Draw(img)
    u = w / 1200
    # barra diagonal −10.6° (motivo del logo)
    cx, cy, bw, bh = w / 2, h / 2 - 150 * u, 22 * u, 90 * u
    off = bh * 0.1871
    d.polygon([(cx - bw / 2 + off / 2, cy - bh / 2), (cx + bw / 2 + off / 2, cy - bh / 2),
               (cx + bw / 2 - off / 2, cy + bh / 2), (cx - bw / 2 - off / 2, cy + bh / 2)], fill=NARANJA)
    t1 = fuente(int(26 * u))
    t2 = fuente(int(52 * u))
    t3 = fuente(int(24 * u), negrita=False)
    lineas = [
        ("FOTO PENDIENTE", t1, TEXTO_TENUE),
        (f"{nombre}.jpg", t2, (255, 255, 255)),
        (f"{w} × {h} px  ·  {desc}", t3, TEXTO_SUAVE),
    ]
    y = h / 2 - 70 * u
    for texto, f, color in lineas:
        bbox = d.textbbox((0, 0), texto, font=f)
        tw = bbox[2] - bbox[0]
        if tw > w * 0.9:  # descripciones largas en imágenes chicas
            f = fuente(int(f.size * w * 0.9 / tw), negrita=f is not t3)
            bbox = d.textbbox((0, 0), texto, font=f)
            tw = bbox[2] - bbox[0]
        d.text(((w - tw) / 2, y), texto, font=f, fill=color)
        y += (bbox[3] - bbox[1]) + 28 * u
    return img


def cmd_placeholders():
    for nombre, (w, h, variantes, desc) in FOTOS.items():
        guardar(placeholder(nombre, w, h, desc), nombre, w, variantes)
        print("placeholder", nombre)


def cmd_optimizar():
    if not ORIGINALES.exists():
        sys.exit(f"Crea la carpeta {ORIGINALES} y coloca allí las fotos originales.")
    hechos = 0
    for nombre, (w, h, variantes, _) in FOTOS.items():
        origen = next((p for p in ORIGINALES.glob(origen_de(nombre) + ".*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}), None)
        if not origen:
            continue
        img = ImageOps.exif_transpose(Image.open(origen)).convert("RGB")
        if nombre in RECORTE:
            x0, y0, x1, y1 = RECORTE[nombre]
            img = img.crop((round(x0 * img.width), round(y0 * img.height), round(x1 * img.width), round(y1 * img.height)))
        img = ImageOps.fit(img, (w, h), Image.LANCZOS, centering=FOCO.get(nombre, (0.5, 0.5)) if not nombre.endswith("-v") else (0.5, 0.5))
        guardar(img, nombre, w, variantes)
        hechos += 1
        print("ok", nombre)
    print(f"{hechos} foto(s) optimizadas.")


def cmd_srcset():
    """Reescribe en cada página los srcset (y el preload) de las fotos de FOTOS con
    todas sus variantes reales, y pone en <img> el width/height del tamaño completo
    (proporción correcta = sin saltos de diseño). Los «sizes» se dejan tal cual."""
    import re
    ruta = r"assets/img/(?P<n>\d\d-[a-z0-9-]+?)(?:-(?P<v>\d{3,4}))?\.(?P<e>jpg|webp)"
    patron_set = re.compile(r'(?P<a>(?:image)?srcset)="(?P<val>[^"]*)"')
    patron_img = re.compile(r"<img\b[^>]*>")

    def srcset(m):
        primera = re.search(ruta, m["val"])
        if not primera or primera["n"] not in FOTOS:
            return m[0]
        n, e = primera["n"], primera["e"]
        w, _, variantes, _ = FOTOS[n]
        partes = [f"assets/img/{n}-{v}.{e} {v}w" for v in variantes] + [f"assets/img/{n}.{e} {w}w"]
        return f'{m["a"]}="{", ".join(partes)}"'

    def img(m):
        tag = m[0]
        src = re.search(r'src="' + ruta + '"', tag)
        if not src or src["n"] not in FOTOS:
            return tag
        w, h, variantes, _ = FOTOS[src["n"]]
        if src["v"] and int(src["v"]) not in variantes:  # src a una variante que ya no existe
            tag = tag.replace(src[0], f'src="assets/img/{src["n"]}-{variantes[0]}.{src["e"]}"')
        tag = re.sub(r'\bwidth="\d+"', f'width="{w}"', tag)
        return re.sub(r'\bheight="\d+"', f'height="{h}"', tag)

    for pagina in sorted(list(RAIZ.glob("*.html")) + list((RAIZ / "partials").glob("*.html"))):
        html = pagina.read_text(encoding="utf-8")
        nuevo = patron_img.sub(img, patron_set.sub(srcset, html))
        if nuevo != html:
            pagina.write_text(nuevo, encoding="utf-8")
            print("srcset", pagina.name)


if __name__ == "__main__":
    {"placeholders": cmd_placeholders, "optimizar": cmd_optimizar, "srcset": cmd_srcset}.get(
        sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__)
    )()
