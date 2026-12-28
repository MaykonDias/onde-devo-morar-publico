"""Observações de janeiro a novembro de 2026 nas estações do INMET."""

from zipfile import ZipFile

import numpy as np
import pandas as pd
import shapefile  # pyshp


def dentro(poligono, x, y):
    # Conta cruzamentos com os anéis fechados, inclusive os buracos
    pontos = np.asarray(poligono.points)
    x1, y1 = pontos[:-1].T
    x2, y2 = pontos[1:].T
    cruza = (y1 > y) != (y2 > y)
    cruza[np.asarray(poligono.parts[1:], dtype=int) - 1] = False
    corte = x1[cruza] + (y - y1[cruza]) * (x2[cruza] - x1[cruza]) / (y2[cruza] - y1[cruza])
    return np.count_nonzero(corte > x) % 2 == 1


def localizar(estacoes, malha):
    # Longitude e latitude em graus, sem extrapolar para cidades vizinhas
    x = estacoes["longitude"].to_numpy()
    y = estacoes["latitude"].to_numpy()
    codigos = pd.Series(pd.NA, index=estacoes.index, dtype="string")
    with shapefile.Reader(malha) as municipios:
        for registro in municipios.iterShapeRecords():
            oeste, sul, leste, norte = registro.shape.bbox
            candidatos = (oeste <= x) & (x <= leste) & (sul <= y) & (y <= norte)
            for i in np.flatnonzero(candidatos):
                if dentro(registro.shape, x[i], y[i]):
                    if pd.notna(codigos.iloc[i]):
                        raise ValueError("Estação em mais de um município")
                    codigos.iloc[i] = registro.record.CD_MUN
    return codigos


def ler_estacoes(arquivo):
    horas = pd.date_range("2026-01-01", "2026-12-01", freq="h", inclusive="left")
    esperado = horas.strftime("%Y/%m/%d;%H00 UTC")
    chuva = "PRECIPITAÇÃO TOTAL, HORÁRIO (mm)"
    temp = "TEMPERATURA DO AR - BULBO SECO, HORARIA (°C)"
    linhas = []
    with ZipFile(arquivo) as dados:
        for nome in dados.namelist():
            if not nome.lower().endswith(".csv"):
                continue
            with dados.open(nome) as csv:
                meta = [csv.readline().decode("latin1").strip().split(";")[-1] for _ in range(8)]
                tabela = pd.read_csv(
                    csv, sep=";", encoding="latin1", decimal=",", na_values=[-9999],
                    usecols=["Data", "Hora UTC", chuva, temp]
                )
            instantes = tabela["Data"] + ";" + tabela["Hora UTC"]
            if not instantes.is_unique or not instantes.isin(esperado).all():
                raise ValueError(f"Confira datas e horários em {nome}")
            t = tabela[temp]
            p = tabela[chuva]
            if (p < 0).any() or not t.dropna().between(-50, 60).all():
                raise ValueError(f"Confira as medições em {nome}")
            # Só dias com 24 observações entram na média de chuva
            diaria = p.groupby(tabela["Data"]).sum(min_count=24)
            cobertura = diaria.count() / (len(horas) // 24)
            linhas.append({
                "uf": meta[1], "estacao": meta[2], "wmo": meta[3],
                "latitude": float(meta[4].replace(",", ".")),
                "longitude": float(meta[5].replace(",", ".")),
                "altitude_m": pd.to_numeric(meta[6].replace(",", "."), errors="coerce"),
                "cobertura_temp": t.count() / len(horas),
                "cobertura_chuva": cobertura,
                "temperatura_c": t.mean() if t.count() >= 0.9 * len(horas) else np.nan,
                "chuva_mm_dia": diaria.mean() if cobertura >= 0.9 else np.nan,
            })
    estacoes = pd.DataFrame(linhas)
    if not estacoes.wmo.is_unique or estacoes.wmo.eq("").any():
        raise ValueError("Confira os códigos das estações")
    if not (estacoes.latitude.between(-34, 6) & estacoes.longitude.between(-74, -28)).all():
        raise ValueError("Confira as coordenadas")
    return estacoes
