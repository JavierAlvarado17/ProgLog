"""
Arma cadenas.json a partir de listas de nombres escritas a mano y las valida
contra catalogo.json: si un nombre no existe (o es ambiguo), el script falla.

Uso:
    python3 armar_cadenas.py catalogo.json cadenas.json
"""
import json
import sys

# Orden = de más fácil a más difícil, tal como aparecen de arriba hacia abajo en el gráfico.
# "ejercicioPlan" es el ejercicio de la rutina de Javier que usa esta cadena.
CADENAS = [
    {
        "id": "dominadas",
        "nombre": "Dominadas",
        "ejercicioPlan": "Pull-ups / Chin-ups",
        "patron": "tiron_vertical",
        "nombres": [
            "Scapular Pull", "Pull Up Negative", "Pull Up", "C2B Pull Up",
            "Archer Pull Up", "OA Pull Up Neg", "One Arm Pull Up",
        ],
    },
    {
        "id": "flexiones",
        "nombre": "Flexiones",
        "ejercicioPlan": "Push-ups",
        "patron": "empuje_horizontal",
        "nombres": [
            "Incline Push Up", "Push Up", "Diamond Push Up", "PP Push Up",
            "Archer Push Up", "Incline OA PU", "Straddle OA PU", "One Arm Push Up",
        ],
    },
    {
        "id": "fondos",
        "nombre": "Fondos",
        "ejercicioPlan": "Push-ups / Dips (día 2)",
        "patron": "empuje_vertical",
        "nombres": ["Sup Hold", "Dip Neg", "Dip", "Tuck L-Sit Dip", "L-Sit Dip"],
    },
    {
        "id": "elevaciones-colgado",
        "nombre": "Elevaciones de piernas colgado",
        "ejercicioPlan": "Hanging Knee Raises",
        "patron": "core",
        "nombres": [
            "Hanging Knees to Chest", "Hanging Leg Raise T2B",
            "Ankle Weight HLR T2B", "One Arm HLR T2B",
        ],
    },
    {
        "id": "sentadilla-unilateral",
        "nombre": "Sentadilla y variantes a una pierna",
        "ejercicioPlan": "Bulgarian Split Squat",
        "patron": "piernas",
        # Provisional: la parte de Cossack a Pistol es una rama del gráfico; confirmar el orden
        "provisional": True,
        "nombres": [
            "Assisted Squat", "Parallel Squat", "Full Squat", "Split Squat",
            "Bulgarian Split Squat", "Cossack Squat", "Partial Pistol Squat",
            "Assisted Pistol Squat", "Pistol Squat",
        ],
    },
]


def main(ruta_catalogo, ruta_salida):
    catalogo = json.load(open(ruta_catalogo, encoding="utf-8"))["ejercicios"]
    por_nombre = {}
    for e in catalogo:
        por_nombre.setdefault(e["nombre"], []).append(e)

    salida = []
    errores = []
    for cadena in CADENAS:
        pasos = []
        for orden, nombre in enumerate(cadena["nombres"], start=1):
            candidatos = [
                e for e in por_nombre.get(nombre, []) if e["patron"] == cadena["patron"]
            ] or por_nombre.get(nombre, [])
            if len(candidatos) != 1:
                errores.append(f"{cadena['id']}: '{nombre}' -> {len(candidatos)} coincidencias")
                continue
            e = candidatos[0]
            pasos.append({"orden": orden, "ejercicioId": e["id"], "nombre": e["nombre"],
                          "nivel": e["nivel"], "enlace": e["enlace"]})
        item = {k: v for k, v in cadena.items() if k != "nombres"}
        item["pasos"] = pasos
        salida.append(item)

    if errores:
        print("ERRORES:")
        for e in errores:
            print(" -", e)
        sys.exit(1)

    json.dump({"cadenas": salida}, open(ruta_salida, "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    for c in salida:
        print(f"\n{c['nombre']} ({c['ejercicioPlan']})" + (" [provisional]" if c.get("provisional") else ""))
        for p in c["pasos"]:
            print(f"  {p['orden']}. {p['nombre']} - {p['nivel']}{' (sin enlace)' if not p['enlace'] else ''}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
