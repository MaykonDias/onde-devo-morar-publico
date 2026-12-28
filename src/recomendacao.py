"""Comparação municipal com os percentis calculados na etapa 03."""

from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.neighbors import NearestNeighbors

CHAVE = "Código Município Completo"
ROTULOS = {
    "Homicidios_100mil": "Homicídios dolosos",
    "Estabelecimentos_10mil": "Estabelecimentos de saúde",
    "Leitos_mil": "Leitos totais",
    "Leitos_SUS_mil": "Leitos SUS",
    "IDEB_anos_iniciais": "IDEB · anos iniciais",
    "IDEB_anos_finais": "IDEB · anos finais",
    "IDEB_ensino_medio": "IDEB · ensino médio",
    "Vinculos_mil": "Vínculos formais",
    "Saldo_empregos_mil": "Saldo de empregos",
    "Agua": "Rede de água",
    "Esgoto": "Rede de esgoto",
    "Tratamento_esgoto": "Coleta e tratamento de esgoto",
    "Coleta_residuos": "Coleta de resíduos",
    "Coleta_seletiva": "Coleta seletiva direta",
    "Risco_inundacao": "Risco de inundação",
    "Banda_larga_100": "Banda larga fixa",
    "Fibra": "Participação da fibra",
    "Aluguel_m2": "Preço do aluguel",
}
FILTROS = {
    "pop_min": ("Populacao_2025", "min", "População mínima"),
    "pop_max": ("Populacao_2025", "max", "População máxima"),
    "aluguel_max": ("Aluguel_estimado", "max", "Aluguel máximo"),
    "temp_min": ("Temperatura", "min", "Temperatura mínima"),
    "temp_max": ("Temperatura", "max", "Temperatura máxima"),
    "homicidios_max": ("Homicidios_100mil", "max", "Homicídios por 100 mil"),
    "ideb_min": ("IDEB_anos_finais", "min", "IDEB mínimo"),
    "leitos_min": ("Leitos_SUS_mil", "min", "Leitos SUS por mil"),
    "agua_min": ("Agua", "min", "Atendimento por rede de água"),
    "chuva_max": ("Chuva", "max", "Chuva diária máxima"),
}


def carregar(pasta=Path("data/processados")):
    def ler(nome, indice):
        df = pd.read_csv(pasta / (nome + ".csv"), encoding="utf-8-sig", sep=";",
                         decimal=",", dtype={indice: "string"})
        return df.set_index(indice, verify_integrity=True)

    dados = ler("indicadores_municipais", CHAVE)
    notas = ler("indicadores_normalizados", CHAVE)
    catalogo = ler("dicionario_indicadores", "Indicador")
    if not dados.index.str.fullmatch(r"[0-9]{7}", na=False).all():
        raise ValueError("Código IBGE inválido")
    pd.testing.assert_index_equal(dados.index.sort_values(), notas.index.sort_values())
    notas = notas.reindex(dados.index)
    pd.testing.assert_frame_equal(dados[["Nome_UF", "Nome_Município", "Populacao_2025"]],
                                  notas[["Nome_UF", "Nome_Município", "Populacao_2025"]])
    notas = notas.filter(regex="^Nota_").rename(columns=lambda x: x[5:])
    if set(notas) != set(ROTULOS) or set(notas) != set(catalogo.index[catalogo.Sentido != "Contexto"]):
        raise ValueError("Confira os indicadores disponíveis na etapa 03")
    notas = notas[list(ROTULOS)]
    pd.testing.assert_frame_equal(notas.isna(), dados[notas.columns].isna())
    if (notas.lt(0) | notas.gt(100)).any().any():
        raise ValueError("Notas fora do intervalo de 0 a 100")
    return dados, notas, catalogo.loc[list(ROTULOS)]


def _aplicar(mascara, etapas, nome, atende):
    faltam = int((mascara & atende.isna()).sum())
    fora = int((mascara & ~atende.fillna(True)).sum())
    mascara.loc[~atende.fillna(False)] = False
    etapas.append([nome, faltam, fora, int(mascara.sum())])



def filtrar_cidades(dados, filtros):
    """Restringe a lista somente pelas condições preenchidas."""
    if set(filtros) - set(FILTROS) - {"estados", "area"}:
        raise ValueError("Filtro desconhecido")
    area = filtros.get("area", 50)
    if not np.isfinite(area) or area <= 0:
        raise ValueError("A área do imóvel precisa ser positiva")
    for prefixo in ["pop", "temp"]:
        a, b = filtros.get(prefixo + "_min"), filtros.get(prefixo + "_max")
        if a is not None and b is not None and a > b:
            raise ValueError("O mínimo não pode superar o máximo")

    quadro = dados[["Nome_Município", "Nome_UF", "Populacao_2025", "Temperatura", "Chuva"]].copy()
    quadro["Aluguel_estimado"] = dados["Aluguel_m2"] * area
    mascara = pd.Series(True, index=dados.index)
    etapas = []

    estados = filtros.get("estados", [])
    if estados:
        if isinstance(estados, str) or not set(estados).issubset(set(dados.Nome_UF)):
            raise ValueError("Informe os nomes completos dos estados em uma lista")
        _aplicar(mascara, etapas, "Estados", dados.Nome_UF.isin(estados))
    for campo, (coluna, sentido, titulo) in FILTROS.items():
        limite = filtros.get(campo)
        if limite is None:
            continue
        if not np.isfinite(limite) or (not campo.startswith("temp") and limite < 0):
            raise ValueError("Limite inválido em " + campo)
        serie = (quadro if coluna in quadro else dados)[coluna].astype("Float64")
        _aplicar(mascara, etapas, titulo, serie.ge(limite) if sentido == "min" else serie.le(limite))
    return quadro, mascara, etapas


def preparar_perfil(dados, notas, pesos, filtros, referencias=()):
    """Seleciona municípios comparáveis e calcula o alvo e os pesos relativos."""
    pd.testing.assert_index_equal(dados.index, notas.index)
    if set(pesos) - set(notas):
        raise ValueError("Critério ou filtro desconhecido")
    w = pd.Series(pesos, dtype=float).reindex(notas.columns, fill_value=0)
    if not np.isfinite(w).all() or (w < 0).any() or w.sum() <= 0:
        raise ValueError("Use pesos não negativos e pelo menos um peso positivo")
    w = w[w > 0] / w.sum()
    quadro, mascara, etapas = filtrar_cidades(dados, filtros)
    completos = notas[w.index].notna().all(axis=1)
    _aplicar(mascara, etapas, "Critérios com peso", completos.astype("boolean").where(completos))

    alvo = pd.Series(100.0, index=w.index)
    if referencias:
        if isinstance(referencias, str) or not set(referencias).issubset(notas.index):
            raise ValueError("Confira os códigos IBGE das cidades de referência")
        exemplos = notas.loc[list(dict.fromkeys(referencias)), w.index]
        if exemplos.isna().any().any():
            faltantes = exemplos.columns[exemplos.isna().any()]
            raise ValueError("Faltam dados na referência para " + ", ".join(faltantes))
        alvo = exemplos.mean()
        _aplicar(mascara, etapas, "Cidades de referência", ~dados.index.to_series().isin(referencias))

    etapas = pd.DataFrame(etapas, columns=["Etapa", "Sem informação", "Fora dos limites", "Restantes"])
    return notas.loc[mascara, w.index], quadro.loc[mascara], w, alvo, etapas


def montar_ranking(candidatos, quadro, w, alvo, distancias):
    """Converte a distância em compatibilidade e explica as parcelas."""
    ranking = quadro.copy()
    # A soma das parcelas explica quanto falta para chegar a 100.
    pontos = candidatos.sub(alvo).pow(2).mul(w).div(distancias.replace(0, 1), axis=0)
    ranking.insert(0, "Compatibilidade", (100 - distancias).clip(0, 100).round(6))
    ranking = ranking.sort_index().sort_values("Compatibilidade", ascending=False, kind="stable")
    ranking.insert(0, "Posição", ranking.Compatibilidade.rank(method="min", ascending=False).astype(int))
    np.testing.assert_allclose(pontos.sum(axis=1), distancias.reindex(pontos.index), atol=1e-8)
    return ranking, pontos.loc[ranking.index]


def recomendar(dados, notas, pesos, filtros, referencias=()):
    """Aplica a mesma busca de vizinhos usada no notebook 04."""
    candidatos, quadro, w, alvo, etapas = preparar_perfil(dados, notas, pesos, filtros, referencias)
    # A raiz do peso compensa o quadrado da distância euclidiana.
    if candidatos.empty:
        distancias = pd.Series(index=candidatos.index, dtype=float)
    else:
        matriz = candidatos.mul(np.sqrt(w)).to_numpy(dtype=float)
        perfil = (alvo * np.sqrt(w)).to_numpy(dtype=float).reshape(1, -1)
        modelo = NearestNeighbors(metric="euclidean", algorithm="kd_tree")
        modelo.fit(matriz)
        dist, indices = modelo.kneighbors(perfil, n_neighbors=len(candidatos))
        distancias = pd.Series(dist[0], index=candidatos.index.take(indices[0]))

    ranking, parcelas = montar_ranking(candidatos, quadro, w, alvo, distancias)
    return ranking, parcelas, etapas


PESOS_EXEMPLO = dict.fromkeys([
    "Homicidios_100mil", "Leitos_SUS_mil", "IDEB_anos_finais",
    "Vinculos_mil", "Agua", "Banda_larga_100"
], 1)
