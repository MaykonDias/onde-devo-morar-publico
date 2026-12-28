# Onde devo morar?

**[Abrir o painel online](https://onde-devo-morar-awin.onrender.com)** · **[Ver código e dados do painel publicado](https://github.com/MaykonDias/onde-devo-morar)**

Projeto de comparação de municípios brasileiros. Reúne indicadores de saúde, educação, emprego, saneamento, internet, segurança, clima e moradia e explora recomendações baseadas nas prioridades do usuário.

Este repositório reúne os notebooks, o código-fonte do painel e documentação. Ele é separado do repositório do site publicado e não contém os CSVs usados pelo servidor do Render.

## Conteúdo

- Quatro notebooks para preparação, análise exploratória, construção de indicadores e recomendação.
- Painel em HTML, CSS e JavaScript, servido por Python.
- Dados-fonte documentados, instruções de análise e identidade visual.
- Um catálogo de fotos com autoria e licença.

## Painel

Veja a versão publicada em **[onde-devo-morar-awin.onrender.com](https://onde-devo-morar-awin.onrender.com)**. O painel permite comparar cidades por prioridades, buscar um município, aplicar filtros e consultar a compatibilidade de um perfil.

## Rodar localmente

O código espera os seguintes arquivos em data/processados:

- indicadores_municipais.csv
- indicadores_normalizados.csv
- dicionario_indicadores.csv

Esses arquivos são mantidos no repositório privado usado para hospedar o site. Não estão incluídos nesta cópia pública. Para acessar o painel e os dados de demonstração, use o link publicado acima. Com os três CSVs disponíveis no caminho indicado, execute:

~~~powershell
py -m pip install -r requirements.txt
py -m src.painel --abrir
~~~

## Notebooks

Os notebooks usam fontes oficiais descritas em [docs/fontes.md](docs/fontes.md). Os dados brutos não estão no repositório. Consulte os arquivos esperados e o procedimento de preparação documentados nos notebooks antes de executá-los. Alguns provedores podem mudar o endereço ou a disponibilidade do download ao longo do tempo.

~~~powershell
py -m pip install -r requirements.txt
py -m jupyter lab
~~~

Comece por 01_preparacao_dados.ipynb e siga a numeração. A lista de fontes e verificações de integridade consta em [docs/downloads.sha256](docs/downloads.sha256).

## Como a recomendação funciona

O modelo NearestNeighbors ordena municípios pela distância entre os indicadores normalizados e as prioridades selecionadas. A compatibilidade descreve a proximidade matemática desse perfil, não uma probabilidade de satisfação pessoal.

## Fotos

O catálogo em src/assets/cidades/fotos.json associa fotos a municípios pelo código IBGE. Abra a ficha no painel para conferir autoria, licença e link original no Wikimedia Commons. Algumas fotos são carregadas pela internet. Verifique os termos identificados junto de cada imagem antes de reutilizá-la.

## Limitações

Cada indicador tem período e cobertura próprios. Preços do FipeZAP estão disponíveis para uma parte dos municípios. Clima e outros indicadores também podem estar ausentes. A documentação dos campos e das fontes fica nos notebooks e no dicionário de indicadores mantido no projeto de publicação.

## Créditos

Desenvolvido por Maykon Willian Dias. As fontes de dados e as imagens permanecem atribuídas aos respectivos autores e provedores.
