# Onde devo morar? — Briefing de design do painel

## Pedido para a IA de design

Crie o design responsivo de uma página em português do Brasil para comparar municípios brasileiros e descobrir onde morar. Entregue a tela de busca com resultados, a versão para celular e os estados de interação descritos neste documento. O projeto já tem um recomendador em Python e uma interface em HTML, CSS e JavaScript.

**A pessoa deve conseguir começar sem preencher nada.** Ela pode informar só o salário, usar apenas um filtro, combinar vários filtros ou escolher uma cidade como referência. Mostre resultados já na abertura. Evite um questionário longo em etapas.

Use esta frase de apoio perto do título.

> Veja sugestões agora ou ajuste só o que importa para você.

## 1. Estrutura visual sugerida

No computador, use uma coluna de filtros à esquerda e uma área mais larga de resultados à direita. No celular, deixe o modo de busca, o salário e o botão principal visíveis no início. Os outros campos podem abrir em um painel com o botão **Filtros** e uma contagem de limites ativos.

```text
Onde devo morar?
Veja sugestões agora ou ajuste só o que importa para você.

┌─────────────────────────────┐  ┌─────────────────────────────────────────┐
│ Como quer buscar?           │  │ Cidades que combinam com seu perfil     │
│ [Melhores para meu perfil ▾]│  │ [Total encontrado]  [Como funciona?]  │
│                             │  │ [Filtros ativos ×]                     │
│ Salário líquido · opcional  │  ├─────────────────────────────────────────┤
│ [R$ 5.000,00              ] │  │ Cidade · Estado          84,2 / 100    │
│ [% da renda]  [Área em m²]  │  │ População e ano de referência         │
│ Teto calculado R$ 1.500,00  │  │ Aluguel estimado · Parcela da renda   │
│                             │  │ Saldo após aluguel                    │
│ [ Buscar cidades ] [Limpar] │  │ [Ver detalhes ▾]                      │
│                             │  ├─────────────────────────────────────────┤
│ ▸ Localização e população   │  │ Próxima cidade                        │
│ ▸ Moradia e clima           │  │ ...                                   │
│ ▸ Segurança e serviços      │  └─────────────────────────────────────────┘
│ ▸ Ajustar prioridades       │       [Anterior]  Página 1 de 3  [Próxima]
└─────────────────────────────┘
```

Os números do desenho são ilustrativos. Use dados reais quando houver conexão com a API. Identifique dados fictícios em protótipos.

**Direção visual sugerida** — fundo claro, texto em azul-petróleo, verde para a ação principal e laranja para alertas de cobertura. Use rótulos permanentes, unidades ao lado dos campos, bom contraste e foco visível pelo teclado. Não dependa apenas de cores para explicar uma nota.

## 2. Como quer buscar?

Use uma seleção única. A primeira opção vem selecionada.

| Opção | O que a pessoa vê | Como ordenar |
|---|---|---|
| **Melhores para meu perfil** | Prioridades editáveis com seis pesos iniciais iguais. Nenhum preenchimento obrigatório. | Maior compatibilidade primeiro. |
| **Todas que atendem aos filtros** | Só os limites escolhidos. Oculte pesos, posições e notas. Sem filtros, estão disponíveis os 5.571 municípios. | Ordem alfabética. Se houver teto de aluguel, menor aluguel primeiro. |
| **Parecidas com outra cidade** | Mostrar **Cidade de referência** com busca por município e estado. É o único modo em que essa escolha é necessária. | Maior semelhança primeiro. Excluir a própria referência. |

Na busca por semelhança, mostre o nome e o estado, por exemplo **Curitiba · Paraná**. Guarde o código IBGE como texto de sete dígitos. Explique que semelhança inclui características favoráveis e desfavoráveis.

## 3. Campos do formulário

**Filtros** definem limites de entrada. **Prioridades** definem a ordem das cidades elegíveis. Mantenha esses controles em grupos diferentes.

Um limite vazio fica desativado. Preserve o valor zero quando for válido. Todos os limites são inclusivos. Aceite um mínimo sem máximo e vice-versa. Se o mínimo for maior que o máximo, mostre o erro junto aos campos.

### A. Salário e moradia

| Rótulo da caixa | Controle e exemplo | Comportamento | ID atual |
|---|---|---|---|
| Salário líquido mensal (opcional) | Moeda em reais, ex. R$ 5.000,00 | Vazio por padrão. Se informado, maior que zero. | `salario` |
| Quanto da renda pode ir para o aluguel? | Percentual de 0,01 a 100 | Habilitar com salário. Usar 30% se vazio. | `percentual` |
| Área do imóvel | Número em m², mínimo 1 | Usar 50 m² se vazio. Permitir alteração sem salário. | `area` |
| Aluguel máximo mensal | Moeda em reais, mínimo zero | Opcional, inclusive sem salário. Se houver dois tetos, aplicar o menor. | `aluguel_max` |

Mostre o teto calculado em tempo real. Os valores de 30% e 50 m² são exemplos ajustáveis. A estimativa usa o preço médio anunciado por metro quadrado na cidade.

- Teto pela renda = salário líquido × percentual ÷ 100.
- Aluguel estimado = preço mensal por m² × área.
- Parcela da renda = aluguel estimado ÷ salário líquido × 100.
- Saldo após aluguel = salário líquido − aluguel estimado.

**Exemplo de interação** — ao digitar R$ 5.000,00 e manter 30%, o teto é R$ 1.500,00. Se a pessoa também informar R$ 1.200,00 como limite manual, vale R$ 1.200,00. Mostre por que o teto mudou.

**Texto de ajuda** — “A estimativa considera apenas aluguel. Não inclui condomínio, alimentação, transporte ou outras despesas.”

Na base atual, há preços de novembro de 2026 para apenas **36 cidades**. Ao ativar o orçamento, explique que cidades sem preço conhecido ficam fora da busca. Não apresente a diferença entre renda e aluguel como dinheiro livre para poupar.

**Privacidade** — o salário e o percentual permanecem no navegador. Envie somente o teto calculado e a área, além dos demais filtros escolhidos. Não grave a renda em URL, cookies, armazenamento persistente ou ferramentas de análise de uso.

### B. Localização e população

| Rótulo | Controle | Limites | ID atual |
|---|---|---|---|
| Estado | Lista com todos os estados e o DF | Uma seleção. Padrão “Todos os estados”. | `state` |
| Habitantes — mínimo | Número inteiro, ex. 50.000 | A partir de zero | `pop_min` |
| Habitantes — máximo | Número inteiro, ex. 500.000 | A partir de zero | `pop_max` |
| Cidade de referência | Campo com sugestões de cidade e estado | Apenas no modo de semelhança | `ref` |

A população usada nos filtros é a estimativa de 2025. Coloque mínimo e máximo lado a lado quando houver espaço.

### C. Clima

| Rótulo | Controle | Exemplo | ID atual |
|---|---|---|---|
| Temperatura média mínima | Número decimal em °C | 18 °C | `temp_min` |
| Temperatura média máxima | Número decimal em °C | 26 °C | `temp_max` |
| Chuva média diária máxima | Número em mm/dia, mínimo zero | 5 mm/dia | `chuva_max` |

Os limites de temperatura se aplicam à média do período, não aos extremos de cada dia. Há dados de janeiro a novembro de 2026 para 288 municípios com temperatura e 161 com chuva. Mostre esse aviso antes de aplicar os filtros.

### D. Segurança e serviços

| Rótulo | Controle | Exemplo | ID atual |
|---|---|---|---|
| Homicídios dolosos — máximo | Vítimas por 100 mil habitantes, mínimo zero | 15 | `homicidios_max` |
| IDEB mínimo da rede pública | Nota de 0 a 10, anos finais do fundamental | 5,5 | `ideb_min` |
| Leitos SUS — mínimo | Leitos por mil habitantes, mínimo zero | 1,5 | `leitos_min` |
| Atendimento por rede de água — mínimo | Percentual de 0 a 100 | 95% | `agua_min` |

Esses indicadores são de 2025. Explique em uma dica que poucas ocorrências podem alterar muito a taxa de homicídios de municípios pequenos.

## 4. Ajustar prioridades

Use controles deslizantes de **0 a 5**, com o peso atual visível. Zero desativa o indicador. Mostre os seis critérios iniciais primeiro e agrupe os demais em **Mais indicadores**. Ao lado de cada controle, informe o ano e o número de municípios com dados.

Nos dois modos com nota, mantenha pelo menos um peso positivo. Se todos forem desativados, ofereça “Ver todas que atendem aos filtros” ou “Restaurar prioridades”. Uma cidade sem dados para um indicador ativo fica fora da comparação.

| Tema | Indicador exibido | Peso inicial | Campo da API |
|---|---|---:|---|
| Segurança | Homicídios dolosos | 1 | `Homicidios_100mil` |
| Saúde | Leitos SUS | 1 | `Leitos_SUS_mil` |
| Educação | IDEB dos anos finais | 1 | `IDEB_anos_finais` |
| Emprego | Vínculos formais | 1 | `Vinculos_mil` |
| Saneamento | Rede de água | 1 | `Agua` |
| Internet | Banda larga fixa | 1 | `Banda_larga_100` |
| Saúde | Estabelecimentos de saúde | 0 | `Estabelecimentos_10mil` |
| Saúde | Leitos totais | 0 | `Leitos_mil` |
| Educação | IDEB dos anos iniciais | 0 | `IDEB_anos_iniciais` |
| Educação | IDEB do ensino médio | 0 | `IDEB_ensino_medio` |
| Emprego | Saldo de empregos | 0 | `Saldo_empregos_mil` |
| Saneamento | Rede de esgoto | 0 | `Esgoto` |
| Saneamento | Coleta e tratamento de esgoto | 0 | `Tratamento_esgoto` |
| Saneamento | Coleta de resíduos | 0 | `Coleta_residuos` |
| Saneamento | Coleta seletiva direta | 0 | `Coleta_seletiva` |
| Saneamento | Risco de inundação | 0 | `Risco_inundacao` |
| Internet | Participação da fibra | 0 | `Fibra` |
| Moradia | Preço do aluguel por m² | 0 | `Aluguel_m2` |

O peso do aluguel serve para favorecer preços menores no modo ideal. O teto exclui as cidades cujo aluguel médio estimado supera o orçamento. A pessoa pode usar um ou ambos. O backend já inverte o sentido de homicídios, risco de inundação e preço do aluguel nas notas. Não inverta novamente na interface.

## 5. Resultados e interações

- **Buscar cidades** aplica as escolhas e volta para a primeira página. **Restaurar** limpa os campos, recupera os pesos iniciais e refaz a busca.
- Mostre a quantidade de municípios elegíveis sobre o total. Ofereça **Como a seleção foi feita?** com as exclusões por falta de dados, fora dos limites e total restante em cada etapa.
- Mostre até 20 cidades por página, com **Anterior**, número da página e **Próxima**. Em celular, leve a pessoa aos resultados após a busca.
- Em cada cartão, exiba cidade, estado, população de 2025 e código IBGE. Nos modos com nota, destaque posição e compatibilidade de 0 a 100 **pontos**. A nota expressa proximidade ao perfil. Evite apresentá-la como probabilidade de satisfação.
- Com salário informado, mostre no cartão fechado o aluguel estimado, a parcela da renda e o saldo após aluguel. Sem salário, mostre apenas o preço disponível e a área usada.
- Em **Ver detalhes**, apresente clima e os indicadores. Nos modos com nota, inclua valor, unidade, período, peso, nota, alvo e parcela da distância. No modo de lista, mostre os quatro indicadores de segurança e serviços.
- Para valores ausentes, use “Sem dados” ou um traço explicado. Nunca substitua uma lacuna por zero.

### Estados a desenhar

| Situação | Resposta esperada |
|---|---|
| Primeira visita | Sugestões iniciais visíveis, sem pedir cadastro ou salário. |
| Campo alterado | Sinalizar que é preciso aplicar as mudanças. Evitar exibir resultados antigos como se já estivessem atualizados. |
| Carregando | Mostrar “Buscando cidades…” e evitar buscas duplicadas. |
| Nenhum resultado | Manter os valores digitados. Mostrar quais limites reduziram a seleção e oferecer editar ou limpar os filtros. |
| Referência inválida | Pedir uma cidade da lista ou indicar os critérios sem informação nessa referência. |
| Erro de conexão | Exibir “Não foi possível carregar as cidades” e um botão para tentar novamente. |

## 6. Integração para quem gerar código

O painel atual é servido pelo Python local. Os arquivos relevantes são `src/painel.html`, `src/painel.py` e `src/recomendacao.py`. Se a entrega for apenas visual, use esta seção como referência de comportamento.

- `GET /config` fornece estados, cidades por código IBGE, nomes e pesos dos indicadores, fichas e total de municípios.
- `POST /recomendar` recebe JSON. Em `filtros`, omita os limites vazios. O estado é enviado como `estados`, uma lista vazia ou com o nome completo escolhido.
- **Perfil ideal** usa `listar: false` e `referencias: []`. **Lista** usa `listar: true`. **Semelhança** usa `listar: false` e `referencias: ["4106902"]`, por exemplo.
- A resposta contém `total`, `etapas` e `linhas`. Cada cidade tem `codigo`, `nome`, `nota`, `posicao`, `pop`, `aluguel`, `temp`, `chuva`, `servicos` e `itens`. No modo de lista, `nota` e `posicao` são nulos. Erros de validação retornam `erro`.

Exemplo de busca com teto de R$ 1.500 e os pesos iniciais.

```json
{
  "pesos": {
    "Homicidios_100mil": 1,
    "Leitos_SUS_mil": 1,
    "IDEB_anos_finais": 1,
    "Vinculos_mil": 1,
    "Agua": 1,
    "Banda_larga_100": 1
  },
  "filtros": {"estados": [], "area": 50, "aluguel_max": 1500},
  "referencias": [],
  "listar": false,
  "pagina": 1
}
```

## 7. Cenários para validar o protótipo

1. Abrir o painel sem preencher nenhum campo e ver sugestões.
2. Informar apenas R$ 5.000 de salário e ver o teto de R$ 1.500.
3. Listar todas as cidades do Paraná, sem usar notas. A base atual tem 399 municípios nesse estado.
4. Combinar população, temperatura, IDEB e orçamento. Retirar apenas o filtro de temperatura sem perder os demais.
5. Selecionar Curitiba como referência e receber outras cidades semelhantes.
6. Testar um orçamento sem opções, corrigir a área e repetir a busca.
7. Restaurar o formulário e verificar o retorno à configuração inicial.

**Entrega desejada** — priorize a experiência de busca e os resultados em desktop e celular. Deixe recursos novos, como mapa, login ou favoritos, separados das funções já disponíveis. Preserve as regras de cálculo, os nomes técnicos dos campos e a privacidade do salário.
