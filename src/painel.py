"""Execute com py -m src.painel na raiz do projeto."""
import json
import math
import os
from http import HTTPStatus
from wsgiref.simple_server import make_server
from pathlib import Path
import sys
import webbrowser

from .recomendacao import carregar, filtrar_cidades, recomendar, PESOS_EXEMPLO, ROTULOS

PASTA = Path(__file__).resolve().parent
dados, notas, catalogo = carregar(PASTA.parent / "data" / "processados")
nomes = dados.Nome_Município + " · " + dados.Nome_UF
config = {
    "versao": 2, "criterios": ROTULOS, "pesos": PESOS_EXEMPLO, "total": len(dados),
    "estados": sorted(dados.Nome_UF.unique()),
    "cidades": nomes.sort_values().to_dict(),
    "fichas": catalogo.to_dict("index")
}
PUBLICOS = {
    "/painel.css": "text/css; charset=utf-8",
    "/painel.js": "text/javascript; charset=utf-8",
    "/assets/referencia.png": "image/png",
}

# As fotos ficam fora dos indicadores usados pelo modelo.
PASTA_FOTOS = PASTA / "assets" / "cidades"
catalogo_fotos = PASTA_FOTOS / "fotos.json"
fotos = json.loads(catalogo_fotos.read_text(encoding="utf-8")) if catalogo_fotos.exists() else {}
TIPOS_FOTO = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}
for arquivo in PASTA_FOTOS.glob("*"):
    if arquivo.stem in fotos and arquivo.suffix in TIPOS_FOTO and arquivo.is_file():
        caminho = "/assets/cidades/" + arquivo.name
        PUBLICOS[caminho] = TIPOS_FOTO[arquivo.suffix]
        fotos[arquivo.stem]["url"] = caminho


def numero(x):
    return float(x) if math.isfinite(x) else None


def ficha_cidade(codigo):
    # A consulta individual inclui municípios sem dados para o ranking.
    linha = dados.loc[codigo]
    return {
        "codigo": codigo, "nome": nomes[codigo], "pop": int(linha.Populacao_2025),
        "foto": fotos.get(codigo),
        "temp": numero(linha.Temperatura), "chuva": numero(linha.Chuva),
        "indicadores": {k: numero(linha[k]) for k in ROTULOS},
    }


def consultar(perfil):
    pesos = perfil.get("pesos", PESOS_EXEMPLO)
    filtros = perfil.get("filtros", {})
    refs = perfil.get("referencias", [])
    listar = perfil.get("listar", False)
    pagina = perfil.get("pagina", 1)
    if not isinstance(pesos, dict) or not isinstance(filtros, dict) or not isinstance(refs, list):
        raise ValueError("Confira os filtros e as prioridades.")
    if any(type(p) not in (int, float) or not math.isfinite(p) for p in pesos.values()):
        raise ValueError("Peso inválido.")
    if type(listar) is not bool or type(pagina) is not int or pagina < 1:
        raise ValueError("Página inválida")
    if listar:
        quadro, mascara, etapas = filtrar_cidades(dados, filtros)
        ranking = quadro.loc[mascara].copy()
        ranking["nome"] = nomes.loc[ranking.index]
        ordem = ["Aluguel_estimado", "nome"] if filtros.get("aluguel_max") is not None else ["nome"]
        ranking = ranking.sort_values(ordem, key=lambda s: s.str.normalize("NFKD").str.casefold()
                                      if s.name == "nome" else s)
    else:
        ranking, parcelas, etapas = recomendar(dados, notas, pesos, filtros, refs)
        etapas = etapas.values.tolist()
        alvo = notas.loc[refs].mean() if refs else None
    tamanho = perfil.get("por_pagina", 20)
    if type(tamanho) is not int or tamanho not in (3, 10, 20):
        raise ValueError("Quantidade por página inválida")
    inicio = (pagina - 1) * tamanho
    melhores = ranking.iloc[inicio:inicio + tamanho]

    linhas = []
    for codigo, r in melhores.iterrows():
        itens = [] if listar else [{
            "campo": k, "nota": notas.at[codigo, k], "valor": float(dados.at[codigo, k]),
            "alvo": 100 if alvo is None else alvo[k], "parcela": parcelas.at[codigo, k]
        } for k in parcelas.columns]
        linhas.append({
            "foto": fotos.get(codigo),
            "codigo": codigo, "nome": nomes[codigo], "nota": None if listar else r.Compatibilidade,
            "posicao": None if listar else int(r.Posição), "pop": int(r.Populacao_2025),
            "aluguel": numero(r.Aluguel_estimado), "temp": numero(r.Temperatura), "chuva": numero(r.Chuva),
            "servicos": {k: numero(dados.at[codigo, k]) for k in
                         ["Homicidios_100mil", "IDEB_anos_finais", "Leitos_SUS_mil", "Agua"]},
            "itens": itens
        })
    return {"total": len(ranking), "etapas": etapas, "linhas": linhas}


def responder(iniciar, conteudo, status=200, tipo="application/json", cache="no-store"):
    if tipo == "application/json":
        conteudo = json.dumps(conteudo, ensure_ascii=False, allow_nan=False).encode("utf-8")
    cabecalhos = [
        ("Content-Type", tipo),
        ("Content-Length", str(len(conteudo))),
        ("Cache-Control", cache),
        ("X-Content-Type-Options", "nosniff"),
        ("Referrer-Policy", "no-referrer"),
        ("X-Frame-Options", "DENY"),
    ]
    iniciar(f"{status} {HTTPStatus(status).phrase}", cabecalhos)
    return [conteudo]


def app(env, iniciar):
    caminho = env["PATH_INFO"]
    metodo = env["REQUEST_METHOD"]
    if metodo in ("GET", "HEAD"):
        if caminho == "/healthz":
            return responder(iniciar, {"status": "ok"})
        if caminho == "/":
            return responder(iniciar, (PASTA / "painel.html").read_bytes(), tipo="text/html; charset=utf-8")
        if caminho == "/config":
            return responder(iniciar, config)
        if caminho.startswith("/cidade/"):
            codigo = caminho.removeprefix("/cidade/")
            if codigo in dados.index:
                return responder(iniciar, ficha_cidade(codigo))
            return responder(iniciar, {"erro": "Município não encontrado."}, 404)
        if caminho in PUBLICOS:
            arquivo = PASTA / caminho[1:]
            return responder(iniciar, arquivo.read_bytes(), tipo=PUBLICOS[caminho], cache="no-cache")
        return responder(iniciar, {"erro": "Página não encontrada."}, 404)

    if metodo != "POST" or caminho != "/recomendar":
        return responder(iniciar, {"erro": "Método indisponível."}, 405)
    if env.get("CONTENT_TYPE", "").split(";")[0].strip().lower() != "application/json":
        return responder(iniciar, {"erro": "Envie o perfil em JSON."}, 415)
    try:
        tamanho = int(env.get("CONTENT_LENGTH") or 0)
        if not 0 < tamanho <= 16000:
            return responder(iniciar, {"erro": "Tamanho inválido."}, 413)
        perfil = json.loads(env["wsgi.input"].read(tamanho))
        if not isinstance(perfil, dict):
            raise ValueError("Perfil inválido.")
        return responder(iniciar, consultar(perfil))
    except ValueError as erro:
        return responder(iniciar, {"erro": str(erro)}, 400)
    except (KeyError, TypeError, AttributeError, OverflowError, RecursionError):
        return responder(iniciar, {"erro": "Confira os campos do perfil."}, 400)


def main():
    if "--render" in sys.argv:
        from waitress import serve
        porta = int(os.environ.get("PORT", "10000"))
        serve(app, host="0.0.0.0", port=porta, threads=2, max_request_body_size=16384)
        return

    with make_server("127.0.0.1", 0, app) as servidor:
        url = f"http://127.0.0.1:{servidor.server_port}/"
        print("Painel local", url, flush=True)
        print("Para encerrar, pressione Ctrl+C.", flush=True)
        if "--abrir" in sys.argv:
            webbrowser.open(url)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
