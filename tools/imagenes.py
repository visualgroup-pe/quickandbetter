#!/usr/bin/env python3
"""
Quick & Better — utilidades de imágenes (requiere Pillow: pip install Pillow)

  python3 tools/imagenes.py optimizar     # genera JPG + WebP en todos los tamaños
                                          # a partir de assets/img/originales/
  python3 tools/imagenes.py placeholders  # (re)genera los placeholders de marca

Para reemplazar una foto: coloca el original (JPG o PNG, en buena resolución)
en assets/img/originales/ con el MISMO nombre base que aparece en FOTOS
(p. ej. originales/02-diagnostico.jpg) y ejecuta "optimizar".
El script recorta al aspect ratio correcto (centrado) y crea:
  02-diagnostico.jpg / .webp          (tamaño completo)
  02-diagnostico-600.jpg / -600.webp  (variante para móvil)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
IMG = RAIZ / "assets" / "img"
ORIGINALES = IMG / "originales"

# nombre: (ancho, alto, variantes, descripción para el placeholder)
FOTOS = {
    # Hero: 1600×900 mientras la foto provisional sea vertical (no se amplía).
    # Con una foto horizontal en alta, sube a (2400, 1350, [800, 1600]) y añade 2400w al srcset.
    "01-hero-diagnostico": (1600, 900, [800], "Técnico con escáner explicando el diagnóstico al cliente"),
    "02-diagnostico": (1200, 800, [600], "Escáner conectado al puerto OBD, pantalla con datos"),
    "03-mantenimiento": (1200, 800, [600], "Cambio de aceite / filtros en elevador"),
    "04-reparacion": (1200, 800, [600], "Técnico trabajando en motor o caja"),
    "05-pintura": (1200, 800, [600], "Vehículo en cabina de pintura / horno"),
    "06-pickup": (1200, 900, [600], "Pick-up de trabajo en el taller"),
    "07-furgoneta": (1200, 900, [600], "Furgoneta o minivan comercial"),
    "08-camion": (1200, 900, [600], "Camión liviano de reparto"),
    "09-flota-patio": (1200, 675, [600], "Varias unidades de una flota frente al taller"),
    "10-asesor-checklist": (1200, 675, [600], "Asesor con checklist junto a las unidades"),
    "11-grua": (1200, 800, [600], "Grúa trasladando un vehículo"),
    "12-equipo": (1600, 700, [800], "Equipo de técnicos trabajando en los elevadores"),
    "13-sede-salamanca": (1200, 675, [600], "Fachada de la sede Salamanca (Ate)"),
    "14-sede-lamolina": (1200, 675, [600], "Fachada de la sede La Molina"),
    "15-blog-mantenimiento": (1200, 675, [600], "Foto del artículo: mantenimiento preventivo"),
    "16-blog-diagnostico": (1200, 675, [600], "Foto del artículo: luces del tablero"),
    "17-blog-flotas": (1200, 675, [600], "Foto del artículo: gestión de flotas"),
    # Versiones verticales 4:5 (lista de servicios y «por qué»). Salen del mismo original.
    "02-diagnostico-v": (800, 1000, [480], "Diagnóstico (vertical)"),
    "03-mantenimiento-v": (800, 1000, [480], "Mantenimiento (vertical)"),
    "04-reparacion-v": (800, 1000, [480], "Reparación (vertical)"),
    "05-pintura-v": (800, 1000, [480], "Pintura (vertical)"),
    # «Así trabajamos» (verticales 4:5)
    "18-recepcion": (800, 1000, [480], "Recepción: el cliente entrega las llaves"),
    "19-inspeccion": (800, 1000, [480], "Inspección bajo el vehículo en elevador"),
    "20-explicacion": (800, 1000, [480], "El técnico explica el diagnóstico al cliente"),
    "21-trabajo": (800, 1000, [480], "Dos técnicos trabajando bajo un vehículo"),
    # «Dentro del taller» (galería)
    "22-taller-pintura": (1600, 680, [800], "Área de pintura con cabina"),
    "23-cabina": (800, 1000, [480], "Pick-up en la cabina de pintura"),
    "24-lavado": (800, 1000, [480], "Lavado con espuma"),
    "25-pintura-detalle": (800, 1000, [480], "Pintura y pistola junto a la cabina"),
    "26-secado": (800, 1000, [480], "Secado a mano"),
}

# Las versiones "-v" usan el original de su foto base (02-diagnostico-v → originales/02-diagnostico.*)
def origen_de(nombre):
    return nombre[:-2] if nombre.endswith("-v") else nombre

# Punto de encuadre por foto (x, y de 0 a 1) para el recorte. Por defecto, centrado.
# Las fotos provisionales son verticales: "y" elige qué franja horizontal se conserva.
FOCO = {
    "01-hero-diagnostico": (0.5, 0.62),
    "02-diagnostico": (0.5, 0.77),
    "03-mantenimiento": (0.5, 0.61),
    "04-reparacion": (0.5, 0.66),
    "05-pintura": (0.5, 0.66),
    "12-equipo": (0.5, 0.6),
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
    "06-pickup": (0.235, 0.42, 0.685, 1.0),
    "07-furgoneta": (0.245, 0.42, 0.695, 1.0),
    "08-camion": (0.265, 0.42, 0.715, 1.0),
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
        r.save(IMG / f"{nombre}{sufijo}.jpg", "JPEG", quality=82, optimize=True, progressive=True)
        r.save(IMG / f"{nombre}{sufijo}.webp", "WEBP", quality=78, method=6)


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


if __name__ == "__main__":
    {"placeholders": cmd_placeholders, "optimizar": cmd_optimizar}.get(
        sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__)
    )()
