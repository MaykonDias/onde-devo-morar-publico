# Fontes adicionais

Downloads de 23/12/2026. Os arquivos foram validados quanto à integridade dos contêineres. O notebook integra os indicadores municipais dos 11 arquivos e gera uma [tabela de cobertura](../data/processados/cobertura.csv).

| Arquivo local | Link direto |
| --- | --- |
| [educacao/ideb_anos_finais_2025.zip](../data/brutos/educacao/ideb_anos_finais_2025.zip) | [Baixar](https://download.inep.gov.br/ideb/resultados/divulgacao_anos_finais_municipios_2025.zip) |
| [educacao/ideb_anos_iniciais_2025.zip](../data/brutos/educacao/ideb_anos_iniciais_2025.zip) | [Baixar](https://download.inep.gov.br/ideb/resultados/divulgacao_anos_iniciais_municipios_2025.zip) |
| [educacao/ideb_ensino_medio_2025.zip](../data/brutos/educacao/ideb_ensino_medio_2025.zip) | [Baixar](https://download.inep.gov.br/ideb/resultados/divulgacao_ensino_medio_municipios_2025.zip) |
| [emprego/novo_caged_202512.xlsx](../data/brutos/emprego/novo_caged_202512.xlsx) | [Baixar](https://drive.usercontent.google.com/download?id=17D_DY1BzN2pSiTdqio0v6eRUz47y6SRA&export=download&confirm=t) |
| [ibge/POP2025_20260828.ods](../data/brutos/ibge/POP2025_20260828.ods) | [Baixar](https://ftp.ibge.gov.br/Estimativas_de_Populacao/Estimativas_2025/POP2025_20260828.ods) |
| [ibge/pib_municipal_2010_2023.zip](../data/brutos/ibge/pib_municipal_2010_2023.zip) | [Baixar](https://ftp.ibge.gov.br/Pib_Municipios/2022_2023/base/base_de_dados_2010_2023_txt.zip) |
| [internet/acessos_banda_larga_fixa.zip](../data/brutos/internet/acessos_banda_larga_fixa.zip) | [Baixar](https://www.anatel.gov.br/dadosabertos/paineis_de_dados/acessos/acessos_banda_larga_fixa.zip) |
| [saneamento/sinisa_agua_2025.zip](../data/brutos/saneamento/sinisa_agua_2025.zip) | [Baixar](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/2026/SINISA_Planilhas_Agua_2025.zip) |
| [saneamento/sinisa_drenagem_2025.zip](../data/brutos/saneamento/sinisa_drenagem_2025.zip) | [Baixar](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/2026/SINISA_Planilhas_DrenagemAguasPluviais_2025.zip) |
| [saneamento/sinisa_esgoto_2025.zip](../data/brutos/saneamento/sinisa_esgoto_2025.zip) | [Baixar](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/2026/SINISA_Planilhas_Esgoto_20252.zip) |
| [saneamento/sinisa_residuos_2025.zip](../data/brutos/saneamento/sinisa_residuos_2025.zip) | [Baixar](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/2026/sinisa_residuos_planilhas_2025.zip) |

## Como localizar os indicadores

- O [Inep](https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados/2005-2025) divulga o IDEB municipal por etapa. Use a mesma rede ao comparar municípios e mantenha as notas não divulgadas como ausentes.
- A [publicação do MTE](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/acoes-e-programas/programas-projetos-acoes-obras-e-atividades/estatisticas-trabalho/novo-caged/2025/dezembro/pagina-inicial) aponta para a [pasta de dezembro de 2025](https://drive.google.com/drive/folders/1_b-9xO45AYGElQknU143g8l7A1Y203JS?usp=drive_link). No Novo Caged, a tabela 3 contém dezembro e a 8.1 traz a série por município com ajustes. Estoques são posições mensais. Não some estoques de meses distintos.
- O [SINISA 2026](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa/resultados-sinisa/2026/resultados-sinisa) usa 2025 como ano de referência. Confira a base municipal antes de usar planilhas por prestador.
- O arquivo nacional da [Anatel](https://www.anatel.gov.br/dadosabertos/paineis_de_dados/acessos/acessos_banda_larga_fixa.zip) contém séries de acessos e densidade. Para dezembro de 2025, filtre o mês em `Acessos_Banda_Larga_Fixa_2025.csv`. O notebook lê somente a coluna `2025-12` da versão com sufixo `_Colunas`, que organiza os mesmos dados em formato largo. O endereço pode receber atualizações.
- O IBGE fornece [estimativas de população de 2025](https://ftp.ibge.gov.br/Estimativas_de_Populacao/Estimativas_2025/) e a [base do PIB municipal com leiaute](https://ftp.ibge.gov.br/Pib_Municipios/2022_2023/base/). Use população do período compatível para calcular taxas.

As somas de verificação dos arquivos baixados constam em [downloads.sha256](downloads.sha256).


## Critérios de integração

- Cada merge municipal mantém a DTB como base à esquerda e exige uma relação um para um. O código de seis dígitos do Caged é convertido pela referência da DTB.
- No Caged, o código 999999 entra apenas na verificação nacional dos fluxos. Os oito estoques exibidos com traço ficam vazios. A nota da planilha alerta que ajustes negativos podem afetar o total nacional.
- No SINISA, IAG0001 e IES0001 medem a população atendida por rede de água e rede coletora de esgoto. IES0007 mede os domicílios com coleta e tratamento. IRS0001 e IRS0005 medem a cobertura populacional da coleta domiciliar e da coleta seletiva direta. IGR0001 mede a parcela de domicílios urbanos em risco de inundação.
- A taxa de banda larga divide o total de acessos por residentes estimados em 2025 e multiplica por 100. Ela pode exceder 100. A participação da fibra divide os acessos por fibra pelo total municipal e multiplica por 100.
- Os totais de vítimas de janeiro a novembro de 2026 usam a mesma identificação por UF e município de 2025. Para comparar períodos, use os mesmos meses nos dois anos.
