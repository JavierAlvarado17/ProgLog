"""
Extrae el catálogo de ejercicios del Excel "Bodyweight Fitness Progressions" (v5.4).

Uso:
    python3 extraer_catalogo.py Bodyweight_Fitness_Progressions.xlsx catalogo.json

Qué saca de cada ejercicio: nombre, patrón de movimiento, nivel, enlace y celda de origen.
Qué NO saca: las cadenas de progresión (el Excel es un póster y solo las deja
implícitas por posición). Esas van a mano en cadenas.json.
"""
import json
import re
import sys
from collections import Counter

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

# Colores de relleno que marcan el nivel (confirmados con la leyenda del gráfico)
COLOR_NIVEL = {
    "FFC5E0B3": "principiante",
    "FFB4C6E7": "intermedio",
    "FFFFD965": "avanzado",
    "FFF4B083": "elite",
}

# Rango de columnas de cada patrón (entre las columnas separadoras "|" del Excel)
SECCIONES = [
    ("tiron_horizontal", 2, 20),
    ("tiron_vertical", 22, 31),
    ("empuje_vertical", 33, 53),
    ("empuje_horizontal", 55, 82),
    ("core", 84, 97),
    ("piernas", 99, 112),
]
FILA_MIN, FILA_MAX = 7, 52

# Textos de la hoja que no son ejercicios (leyenda y notas del gráfico)
NO_EJERCICIO = {
    "legend", "beginner", "intermediate", "advanced", "elite", "milestone",
    "for some people", "straddle is easier", "than one leg in the",
    "front & back lever", "progressions below",
}


def slug(texto):
    s = texto.lower().replace("°", "")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def tipo_enlace(url):
    u = url.lower()
    if "youtu" in u:
        return "youtube"
    if u.endswith((".jpg", ".jpeg", ".png", ".gif")):
        return "imagen"
    if "reddit.com" in u:
        return "reddit"
    return "otro"


def seccion_de(columna):
    for nombre, a, b in SECCIONES:
        if a <= columna <= b:
            return nombre, a, b
    return None, None, None


def nivel_por_franja_global(fila):
    if fila <= 26:
        return "principiante"
    if fila <= 39:
        return "intermedio"
    if fila <= 46:
        return "avanzado"
    return "elite"


def main(ruta_xlsx, ruta_salida):
    ws = load_workbook(ruta_xlsx).active

    # 1) Niveles por fila dentro de cada sección, según el color de las barras
    niveles_fila = {}  # (seccion, fila) -> nivel dominante
    for nombre, a, b in SECCIONES:
        for fila in range(FILA_MIN, FILA_MAX + 1):
            cuenta = Counter()
            for col in range(a, b + 1):
                f = ws.cell(row=fila, column=col).fill
                if f and f.fill_type == "solid" and f.fgColor.type == "rgb":
                    nivel = COLOR_NIVEL.get(f.fgColor.rgb)
                    if nivel:
                        cuenta[nivel] += 1
            if cuenta:
                niveles_fila[(nombre, fila)] = cuenta.most_common(1)[0][0]

    def nivel_local(seccion, fila):
        for delta in range(0, 5):
            for f in (fila - delta, fila + delta):
                if (seccion, f) in niveles_fila:
                    return niveles_fila[(seccion, f)], delta
        return nivel_por_franja_global(fila), None

    # 2) Ejercicios
    ejercicios, revisar = [], []
    usados = Counter()
    celdas = []
    for fila in ws.iter_rows(min_row=FILA_MIN, max_row=FILA_MAX):
        for c in fila:
            if c.value is None:
                continue
            texto = str(c.value).strip()
            if not texto or set(texto) <= set("|-=•― "):
                continue
            seccion, _, _ = seccion_de(c.column)
            if seccion is None:
                continue
            if texto.lower() in NO_EJERCICIO or texto.lower().startswith("iron cross prerequisite"):
                continue
            celdas.append((seccion, c.column, c.row, texto, c))

    orden = {n: i for i, (n, _, _) in enumerate(SECCIONES)}
    celdas.sort(key=lambda x: (orden[x[0]], x[1], x[2]))

    for seccion, col, fila, texto, c in celdas:
        enlace = c.hyperlink.target if c.hyperlink else None
        celda = f"{get_column_letter(col)}{fila}"
        if texto.lower().startswith("http"):
            # La celda trae la URL en vez del nombre: no se puede saber el ejercicio sin el gráfico
            revisar.append({"celda": celda, "patron": seccion, "contenido": texto})
            continue
        nivel, distancia = nivel_local(seccion, fila)
        base = slug(texto)
        usados[base] += 1
        id_ = base if usados[base] == 1 else f"{base}-{usados[base]}"
        ejercicios.append({
            "id": id_,
            "nombre": texto,
            "patron": seccion,
            "nivel": nivel,
            "enlace": enlace,
            "tipoEnlace": tipo_enlace(enlace) if enlace else None,
            "celda": celda,
        })

    with open(ruta_salida, "w", encoding="utf-8") as f:
        json.dump({"version_origen": "5.4", "ejercicios": ejercicios, "revisar": revisar},
                  f, ensure_ascii=False, indent=2)

    print(f"{len(ejercicios)} ejercicios, {len(revisar)} por revisar")
    print("Por patrón:", dict(Counter(e["patron"] for e in ejercicios)))
    print("Por nivel:", dict(Counter(e["nivel"] for e in ejercicios)))
    print("Con enlace:", sum(1 for e in ejercicios if e["enlace"]))
    # Diferencias entre nivel local y franja global (para revisar)
    difieren = [
        e for e in ejercicios
        if e["nivel"] != nivel_por_franja_global(int(re.sub(r"[A-Z]+", "", e["celda"])))
    ]
    print(f"Nivel local distinto de la franja global: {len(difieren)}")
    for e in difieren[:25]:
        print("  ", e["celda"], e["nombre"], "->", e["nivel"])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
