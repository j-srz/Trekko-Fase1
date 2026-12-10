#!/usr/bin/env python3
"""Resume las respuestas de Valhalla usadas en la verificación de OLA-3-B1."""
import json
import sys


def resumen_ruta(nombre, datos):
    trip = datos.get("trip") or {}
    summary = trip.get("summary")
    if not summary:
        error = datos.get("error") or datos.get("error_code") or "sin trip"
        print(f"{nombre}: ERROR {error}")
        return
    print(
        f"{nombre}: {summary['length']:.3f} km, "
        f"{summary['time'] / 60.0:.1f} min "
        f"(time={summary['time']} s)"
    )


def resumen_matriz(nombre, datos):
    filas = datos.get("sources_to_targets")
    if not filas:
        error = datos.get("error") or datos.get("error_code") or "sin matriz"
        print(f"{nombre}: ERROR {error}")
        return
    print(f"{nombre}: {len(filas)}x{len(filas[0])} celdas")
    for fila in filas:
        celdas = []
        for celda in fila:
            distancia = celda.get("distance")
            tiempo = celda.get("time")
            if distancia is None or tiempo is None:
                celdas.append("sin ruta")
            else:
                celdas.append(f"{distancia:.2f} km / {tiempo / 60.0:.1f} min")
        print("  " + " | ".join(celdas))


for ruta in sys.argv[1:]:
    with open(ruta, encoding="utf-8") as archivo:
        datos = json.load(archivo)
    nombre = ruta.rsplit("/", 1)[-1]
    if "sources_to_targets" in datos:
        resumen_matriz(nombre, datos)
    else:
        resumen_ruta(nombre, datos)
