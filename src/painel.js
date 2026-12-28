const el = (id) => document.getElementById(id);
const num = (x, d = 2) =>
  x == null ? "—" : x.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let cfg,
  version = 0;
let pagina = 1;
const icon = (k) => '<svg class="i-' + k + '" aria-hidden="true"><use href="#ico-' + k + '"/></svg>';
const uf =
  "11RO 12AC 13AM 14RR 15PA 16AP 17TO 21MA 22PI 23CE 24RN 25PB 26PE 27AL 28SE 29BA 31MG 32ES 33RJ 35SP 41PR 42SC 43RS 50MS 51MT 52GO 53DF".split(
    " ",
  );
const mobile = matchMedia("(max-width:840px)");
function toggleFilters(show) {
  el("fields").hidden = !show;
  el("mobileFilters").setAttribute("aria-expanded", show);
}
function resize() {
  el("mobileFilters").disabled = !mobile.matches;
  toggleFilters(true);
}
mobile.addEventListener("change", resize);
el("mobileFilters").onclick = () => toggleFilters(el("fields").hidden);
resize();
function toggleMenu(state) {
  el("links").classList.toggle("open", state);
  el("menu").setAttribute("aria-expanded", state);
}
el("menu").onclick = () => toggleMenu(!el("links").classList.contains("open"));
el("links").onclick = () => toggleMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});
function dark(on) {
  document.documentElement.classList.toggle("dark", on);
  el("tema").innerHTML = icon(on ? "sun" : "moon");
  el("tema").setAttribute("aria-pressed", on);
}
el("tema").onclick = () => {
  const on = !document.documentElement.classList.contains("dark");
  dark(on);
  try {
    localStorage.setItem("tema", on ? "dark" : "light");
  } catch {}
};
try {
  dark(localStorage.getItem("tema") === "dark");
} catch {}
document.querySelectorAll("dialog").forEach((d) => {
  const btn = document.createElement("button");
  btn.className = "fechar";
  btn.ariaLabel = "Fechar";
  btn.innerHTML = icon("close");
  btn.onclick = () => d.close();
  d.prepend(btn);
  d.onclick = (e) => {
    if (e.target === d) {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    }
  };
});
document
  .querySelectorAll("[data-dialog]")
  .forEach((b) => (b.onclick = () => el(b.dataset.dialog).showModal()));
function filtrosAtivos(b, filtros, refs, listar) {
  const chips = el("chips");
  chips.replaceChildren();
  const add = (text, clear) => {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.setAttribute("aria-label", "Remover " + text);
    btn.textContent = text;
    btn.insertAdjacentHTML("beforeend", icon("close"));
    btn.onclick = () => {
      clear();
      atualizarModo();
      atualizarPrevia();
      run();
    };
    chips.append(btn);
  };
  const field = (k, text) =>
    add(text, () => {
      el(k).value = "";
    });
  if (refs.length)
    add("Referência: " + cfg.cidades[refs[0]], () => {
      el("mode").value = "ideal";
      el("ref").value = "";
    });
  if (b.salario) {
    field("salario", "Salário: " + reais(b.salario));
    if (el("percentual").value)
      field("percentual", "% Aluguel: " + b.percentual.toLocaleString("pt-BR") + "%");
  }
  if (el("area").value) field("area", "Área: " + b.area.toLocaleString("pt-BR") + " m²");
  if (b.manual != null) field("aluguel_max", "Aluguel máx.: " + reais(b.manual));
  if (filtros.estados.length) field("state", el("state").value);
  const labels = {
    pop_min: "Hab. mín.",
    pop_max: "Hab. máx.",
    temp_min: "°C mín.",
    temp_max: "°C máx.",
    chuva_max: "Chuva máx. (mm/dia)",
    homicidios_max: "Homicídios máx./100 mil",
    ideb_min: "IDEB mín.",
    leitos_min: "Leitos mín./mil",
    agua_min: "Água mín. (%)",
  };
  for (const [k, t] of Object.entries(labels)) {
    if (filtros[k] != null) field(k, t + ": " + filtros[k].toLocaleString("pt-BR"));
  }
  if (!listar)
    for (const k in cfg.criterios) {
      const slider = el(k);
      if (+slider.value !== (cfg.pesos[k] || 0))
        add(cfg.criterios[k] + ": " + slider.value, () => {
          slider.value = cfg.pesos[k] || 0;
          slider.parentElement.querySelector("output").value = slider.value;
        });
    }
  if (chips.childElementCount) chips.prepend("Filtros ativos:");
  else chips.textContent = listar ? "Nenhum filtro aplicado" : "Sem filtros adicionais";
}
function mostrarFoto(cidade, quadro, destino) {
  const foto = cidade.foto;
  if (!foto) return;
  const imagem = new Image();
  imagem.alt = "Foto de " + cidade.nome;
  imagem.referrerPolicy = "no-referrer";
  imagem.loading = "lazy";
  imagem.decoding = "async";
  const credito = document.createElement("small");
  credito.className = "credito";
  const link = (texto, endereco) => {
    const a = document.createElement("a");
    a.href = endereco;
    a.textContent = texto;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  credito.append(
    link("Foto original", foto.fonte),
    " · ",
    foto.autor,
    " · ",
    link(foto.licenca, foto.termos),
  );
  destino.prepend(credito);
  const grande = !quadro;
  if (grande) {
    quadro = document.createElement("div");
    quadro.className = "fotoCidade";
    destino.prepend(quadro);
  }
  imagem.onload = () => {
    quadro.classList.add("carregada");
    quadro.title = "Foto de " + cidade.nome + " · " + foto.autor;
  };
  imagem.onerror = () => {
    imagem.remove();
    if (grande) quadro.remove();
  };
  quadro.append(imagem);
  imagem.src = foto.url;
}

function cartao(x, b, listar, pesos) {
  const [municipio, estado] = x.nome.split(" · ");
  const sigla = siglaEstado(x.codigo) || estado;
  const details = document.createElement("details");
  details.className = "card" + (listar ? " lista" : "");
  const rows = x.itens
    .map((y) => {
      const f = cfg.fichas[y.campo];
      return (
        "<tr><td>" +
        esc(cfg.criterios[y.campo]) +
        "<small>" +
        esc(f["Período"]) +
        "</small></td><td>" +
        num(y.valor) +
        " " +
        esc(f.Unidade) +
        "</td><td>" +
        pesos[y.campo] +
        "</td><td>" +
        num(y.nota) +
        "</td><td>" +
        num(y.alvo) +
        "</td><td>" +
        num(y.parcela) +
        "</td></tr>"
      );
    })
    .join("");
  const fact = (ico, label, value) =>
    '<span class="fact">' + icon(ico) + "<span>" + label + ": <b>" + value + "</b></span></span>";
  const tem = x.aluguel != null;
  let resumo = tem
    ? fact("home", "Aluguel estimado", reais(x.aluguel))
    : fact("home", "Aluguel", "sem dados");
  if (b.salario && tem) {
    resumo +=
      fact("percent", "Parcela da renda", num((100 * x.aluguel) / b.salario, 1) + "%") +
      fact("money", "Saldo após aluguel", reais(b.salario - x.aluguel));
  } else {
    resumo +=
      fact("book", "IDEB · anos finais", num(x.servicos.IDEB_anos_finais, 1)) +
      fact("drop", "Rede de água", x.servicos.Agua == null ? "—" : num(x.servicos.Agua, 1) + "%");
  }
  const score = listar
    ? ""
    : '<span class="score"><strong>' +
      num(x.nota, 1) +
      '</strong><span class="max"> / 100</span><br><span class="what">Compatibilidade</span></span>';
  const picture = '<span class="pic" title="Foto indisponível">' + icon("pin") + "</span>";
  const info =
    '<span class="citybox"><span class="city">' +
    esc(municipio) +
    " <span>·&nbsp;" +
    esc(sigla) +
    '</span></span><span class="meta">' +
    icon("people") +
    num(x.pop, 0) +
    ' hab. (2025)</span><span class="meta year">' +
    icon("calendar") +
    (listar ? "IBGE " + x.codigo : x.posicao + "º no seu perfil") +
    "</span></span>";
  const summary =
    "<summary>" +
    picture +
    info +
    score +
    '<span class="facts">' +
    resumo +
    '</span><span class="arrow">' +
    icon("chev") +
    "</span></summary>";
  const servicos = Object.entries(x.servicos)
    .map(
      ([k, v]) =>
        "<tr><td>" +
        esc(cfg.criterios[k]) +
        "</td><td>" +
        num(v) +
        " " +
        esc(cfg.fichas[k].Unidade) +
        "</td></tr>",
    )
    .join("");
  const tabela = listar
    ? "<table><tr><th>Indicador de 2025</th><th>Valor</th></tr>" + servicos + "</table>"
    : "<table><tr><th>Critério</th><th>Valor</th><th>Peso</th><th>Nota</th><th>Alvo</th><th>Distância</th></tr>" +
      rows +
      "</table><p>Distância do perfil: " +
      num(100 - x.nota) +
      " pontos. Quanto menor, mais perto das suas prioridades.</p>";
  details.innerHTML =
    summary +
    '<div class="detail"><p><b>' +
    esc(x.nome) +
    "</b> · IBGE " +
    x.codigo +
    "<br>Aluguel para " +
    num(b.area, 1) +
    " m² · " +
    (tem ? reais(x.aluguel) : "sem dados") +
    "<br>Temperatura · " +
    num(x.temp) +
    " °C &nbsp; Chuva · " +
    num(x.chuva) +
    ' mm/dia</p><div class="scroll">' +
    tabela +
    "</div><small>O traço indica ausência de dados.</small></div>";
  mostrarFoto(x, details.querySelector(".pic"), details.querySelector(".detail"));
  return details;
}

function atualizarModo() {
  const lista = el("mode").value === "lista";
  el("prioridades").hidden = lista;
  el("metodo").hidden = lista;
  el("refBox").hidden = el("mode").value !== "similar";
  el("titulo").textContent = lista
    ? "Cidades que atendem aos filtros"
    : el("mode").value === "similar"
      ? "Cidades parecidas com a referência"
      : "Cidades que combinam com seu perfil";
}
const reais = (x) => "R$ " + num(x);
function lerMoeda(id) {
  const entrada = el(id).value.trim();
  if (!entrada) return null;
  const texto = entrada.replace(/^R\$\s*/i, "");
  // Aceita 5000, 5.000,00 e 5000.00 sem confundir milhar e centavos.
  const br = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/;
  const valor = br.test(texto)
    ? Number(texto.replaceAll(".", "").replace(",", "."))
    : /^\d+\.\d{1,2}$/.test(texto)
      ? Number(texto)
      : NaN;

  if (!Number.isSafeInteger(Math.round(valor * 100)) || (id === "salario" && valor === 0)) {
    throw Error(
      id === "salario"
        ? "Informe um salário positivo, por exemplo 5.000,00."
        : "Confira o aluguel máximo, por exemplo 1.200,00.",
    );
  }
  return valor;
}
function orcamento() {
  const area = Number(el("area").value || 50);
  if (!Number.isFinite(area) || area < 1) throw Error("Informe uma área a partir de 1 m².");
  const salario = lerMoeda("salario");
  const manual = lerMoeda("aluguel_max");
  if (salario === null) return { area, manual, limite: manual };
  const percentual = Number(el("percentual").value || 30);
  if (!(percentual > 0 && percentual <= 100)) throw Error("Escolha um percentual maior que zero e até 100%.");
  const teto = Math.round((Math.round(salario * 100) * Math.round(percentual * 100)) / 10000) / 100;
  return { area, salario, percentual, teto, manual, limite: Math.min(teto, manual ?? teto) };
}

function atualizarPrevia() {
  el("percentual").disabled = !el("salario").value.trim();
  try {
    const b = orcamento();
    const manual = b.manual;
    el("previa").innerHTML = b.salario
      ? "<strong>Teto pela renda: " +
        reais(b.teto) +
        "</strong>Teto aplicado: " +
        reais(b.limite) +
        (b.limite < b.teto ? " (limite manual)" : "")
      : manual !== null
        ? "<strong>Teto de aluguel: " +
          reais(manual) +
          "</strong>Área de " +
          b.area.toLocaleString("pt-BR") +
          " m²"
        : "<strong>Você pode buscar sem salário</strong>Área considerada: " +
          b.area.toLocaleString("pt-BR") +
          " m²";
  } catch (e) {
    el("previa").textContent = e.message;
  }
}
function changed() {
  version++;
  el("retry").hidden = true;
  el("cards").replaceChildren();
  el("steps").replaceChildren();
  el("chips").replaceChildren();
  atualizarPrevia();
  atualizarModo();
  el("count").textContent = "Clique em Buscar cidades para atualizar as sugestões.";
  el("warning").textContent = "";
  el("status").textContent = "Aplique as preferências para recalcular as cidades.";
  el("paginas").hidden = true;
}
function siglaEstado(codigo) {
  return uf.find((s) => s.startsWith(codigo.slice(0, 2)))?.slice(2);
}

const normalizar = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function prepararBuscaDireta() {
  const campo = el("cidade"),
    caixa = el("opcoesCidade"),
    lista = el("sugestoes");
  const cidades = Object.entries(cfg.cidades)
    .map(([codigo, rotulo]) => {
      const nome = normalizar(rotulo.split(" · ")[0]);
      return {
        codigo,
        rotulo,
        nome,
        completo: normalizar(rotulo),
        curto: nome + " " + siglaEstado(codigo).toLowerCase(),
      };
    })
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
  let opcoes = [],
    ativo = -1;
  campo.disabled = el("abrirCidade").disabled = false;
  function fechar() {
    caixa.hidden = true;
    campo.setAttribute("aria-expanded", "false");
    campo.removeAttribute("aria-activedescendant");
    ativo = -1;
  }
  function escolher(cidade) {
    campo.value = cidade.rotulo;
    fechar();
    abrirFicha(cidade);
  }
  function buscar(consultar = false) {
    const termo = normalizar(campo.value);
    fechar();
    if (!termo && !consultar) return;
    const exatas = [],
      prefixos = [],
      outras = [];
    if (termo)
      for (const c of cidades) {
        if ([c.nome, c.curto, c.completo, c.codigo].includes(termo)) exatas.push(c);
        else if (c.nome.startsWith(termo) || c.codigo.startsWith(termo)) prefixos.push(c);
        else if (c.nome.includes(termo) || c.curto.startsWith(termo) || c.completo.startsWith(termo))
          outras.push(c);
      }
    const todas = [...exatas, ...prefixos, ...outras];
    if (consultar && (exatas.length === 1 || todas.length === 1)) return escolher(todas[0]);
    opcoes = todas.slice(0, 30);
    el("avisoCidade").textContent = !termo
      ? "Digite uma cidade ou código IBGE."
      : !opcoes.length
        ? "Nenhuma cidade encontrada. Confira o nome."
        : exatas.length > 1
          ? "Escolha o estado da cidade."
          : todas.length > opcoes.length
            ? "Digite mais letras para refinar a busca."
            : consultar
              ? "Selecione uma cidade da lista."
              : "";
    lista.replaceChildren(
      ...opcoes.map((c) => {
        const item = document.createElement("div");
        item.id = "municipio-" + c.codigo;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", "false");
        item.textContent = c.rotulo;
        item.onclick = () => escolher(c);
        return item;
      }),
    );
    caixa.hidden = false;
    caixa.scrollTop = 0;
    campo.setAttribute("aria-expanded", "true");
  }
  campo.oninput = () => buscar();
  campo.onclick = () => {
    if (caixa.hidden) buscar();
  };
  campo.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape" && !caixa.hidden) {
      e.preventDefault();
      fechar();
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (ativo >= 0) escolher(opcoes[ativo]);
      else buscar(true);
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (caixa.hidden) buscar();
    if (caixa.hidden || !opcoes.length) return;
    if (ativo >= 0) lista.children[ativo].setAttribute("aria-selected", "false");
    ativo = e.key === "ArrowDown" ? (ativo + 1) % opcoes.length : ativo <= 0 ? opcoes.length - 1 : ativo - 1;
    const item = lista.children[ativo];
    item.setAttribute("aria-selected", "true");
    campo.setAttribute("aria-activedescendant", item.id);
    item.scrollIntoView({ block: "nearest" });
  };
  el("abrirCidade").onclick = () => {
    campo.focus();
    buscar(true);
  };
  for (const evento of ["pointerdown", "focusin"])
    document.addEventListener(evento, (e) => {
      if (!el("buscaDireta").contains(e.target)) fechar();
    });
}

async function abrirFicha(cidade) {
  const ficha = el("ficha"),
    painel = el("dadosCidade");
  el("nomeCidade").textContent = cidade.rotulo;
  painel.textContent = "Carregando dados…";
  ficha.showModal();
  ficha.scrollTop = 0;
  const controller = new AbortController();
  ficha.onclose = () => controller.abort();
  try {
    const res = await fetch("/cidade/" + cidade.codigo, { signal: controller.signal });
    if (!res.ok) throw Error("Consulta indisponível");
    const x = await res.json();
    // Os filtros não excluem a cidade. O orçamento é comparado apenas no navegador.
    let b;
    try {
      b = orcamento();
    } catch {
      b = null;
    }
    const preco = x.indicadores.Aluguel_m2;
    let aluguel = "Sem dados de aluguel para esta cidade.";
    if (preco != null && b) {
      const valor = preco * b.area;
      aluguel =
        "Aluguel estimado para " +
        b.area.toLocaleString("pt-BR") +
        " m² · <strong>" +
        reais(valor) +
        "</strong>";
      if (b.limite != null)
        aluguel += "<br>" + (valor > b.limite ? "Acima do teto de " : "Dentro do teto de ") + reais(b.limite);
      if (b.salario) aluguel += " · " + num((100 * valor) / b.salario, 1) + "% da renda";
    } else if (preco != null) aluguel = "Revise os campos de salário e moradia para estimar o aluguel.";
    const linhas = Object.entries(x.indicadores)
      .map(([k, valor]) => {
        const f = cfg.fichas[k];
        const medida = valor == null ? "Sem dados" : num(valor) + "<small>" + esc(f.Unidade) + "</small>";
        return (
          "<tr><td>" +
          esc(cfg.criterios[k]) +
          "<small>" +
          esc(f.Fonte) +
          " · " +
          esc(f["Período"]) +
          "</small></td><td>" +
          medida +
          "</td></tr>"
        );
      })
      .join("");
    const clima = [
      x.temp == null ? "" : num(x.temp, 1) + " °C",
      x.chuva == null ? "" : num(x.chuva) + " mm/dia",
    ].filter(Boolean);
    painel.innerHTML =
      "<p>" +
      num(x.pop, 0) +
      " habitantes em 2025 · IBGE " +
      x.codigo +
      "</p>" +
      '<p class="resumoCidade">' +
      aluguel +
      "</p>" +
      "<p>Clima médio · " +
      (clima.join(" · ") || "Sem dados") +
      "<small>INMET · Jan–nov/2026</small></p>" +
      "<table><thead><tr><th>Indicador</th><th>Valor</th></tr></thead><tbody>" +
      linhas +
      "</tbody></table>";
    mostrarFoto(x, null, painel);
    painel.scrollTop = 0;
  } catch (e) {
    if (e.name !== "AbortError")
      painel.textContent =
        "Não foi possível abrir a ficha. Atualize a página e tente novamente.";
  }
}

function prepare() {
  if (cfg.versao !== 2) throw Error("Reinicie o painel");
  prepararBuscaDireta();
  for (const estado of cfg.estados) el("state").add(new Option(estado, estado));
  for (const [k, label] of Object.entries(cfg.criterios)) {
    let ficha = cfg.fichas[k],
      peso = cfg.pesos[k] || 0;
    let tag = document.createElement("label");
    tag.innerHTML =
      esc(label) +
      "<output>" +
      peso +
      '</output><input type="range" min="0" max="5" id="' +
      k +
      '" value="' +
      peso +
      '"><small>' +
      esc(ficha["Período"]) +
      " · " +
      num(ficha["Com dados"], 0) +
      " cidades</small>";
    tag.querySelector("input").oninput = (e) => (tag.querySelector("output").value = e.target.value);
    el(peso ? "weights" : "extra").append(tag);
  }
  el("ref").oninput = () => {
    const term = el("ref").value.toLowerCase();
    el("cities").replaceChildren(
      ...Object.values(cfg.cidades)
        .filter((x) => x.toLowerCase().includes(term))
        .slice(0, 80)
        .map((x) => new Option(x, x)),
    );
  };

  el("fontes").innerHTML =
    "<table><tr><th>Indicador</th><th>Período</th><th>Municípios</th></tr>" +
    Object.entries(cfg.criterios)
      .map(
        ([k, label]) =>
          "<tr><td>" +
          esc(label) +
          "</td><td>" +
          esc(cfg.fichas[k]["Período"]) +
          "</td><td>" +
          num(cfg.fichas[k]["Com dados"], 0) +
          "</td></tr>",
      )
      .join("") +
    "</table>";
  el("profile").oninput = changed;
  for (const id of ["salario", "aluguel_max"])
    el(id).onblur = () => {
      try {
        const valor = lerMoeda(id);
        if (valor !== null) el(id).value = reais(valor);
      } catch {
        /* A prévia já indica o campo inválido. */
      }
    };
  el("profile").addEventListener(
    "invalid",
    (e) => {
      toggleFilters(true);
      for (let d = e.target.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
    },
    true,
  );
  el("profile").onreset = () =>
    setTimeout(() => {
      for (const k in cfg.criterios) el(k).parentElement.querySelector("output").value = el(k).value;
      changed();
      run();
    }, 0);
  el("profile").onsubmit = (e) => {
    e.preventDefault();
    run(1, mobile.matches);
  };
  el("anterior").onclick = () => run(pagina - 1, true);
  el("proxima").onclick = () => run(pagina + 1, true);
  el("tamanho").onchange = () => run(1, true);
  atualizarPrevia();
  atualizarModo();
  run();
}
async function run(destino = 1, rolar = false) {
  const token = ++version;
  el("retry").hidden = true;
  const tamanho = +el("tamanho").value;
  el("paginas").hidden = true;
  el("warning").textContent = "";
  el("count").textContent = "Calculando…";
  el("cards").replaceChildren();
  el("steps").replaceChildren();
  el("chips").replaceChildren();
  el("status").textContent = "";
  try {
    const b = orcamento();
    const pesos = {},
      filtros = { estados: el("state").value ? [el("state").value] : [], area: b.area },
      referencias = [];
    for (const k in cfg.criterios) if (+el(k).value) pesos[k] = +el(k).value;
    const listar = el("mode").value === "lista";
    if (!listar && !Object.keys(pesos).length)
      throw Error("Ative um indicador ou escolha Todas que atendem aos filtros.");
    for (const inp of document.querySelectorAll("#filters input,#servicos input,#clima input"))
      if (inp.value !== "") filtros[inp.id] = +inp.value;
    // Enviamos o teto de aluguel, sem o salário.
    if (b.limite != null) filtros.aluguel_max = b.limite;
    if (el("mode").value === "similar") {
      const codigo = Object.keys(cfg.cidades).find((k) => cfg.cidades[k] === el("ref").value);
      if (!codigo) throw Error("Selecione a cidade na lista de referências.");
      referencias.push(codigo);
    }
    const res = await fetch("/recomendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pesos, filtros, referencias, listar, pagina: destino, por_pagina: tamanho }),
    });
    const r = await res.json();
    if (token !== version) return;
    if (r.erro) throw Error(r.erro);
    el("count").textContent =
      num(r.total, 0) + (r.total === 1 ? " cidade encontrada" : " cidades encontradas");
    const ordem = listar
      ? filtros.aluguel_max != null
        ? "Menor aluguel primeiro"
        : "Ordem alfabética"
      : "Compatibilidade com " + Object.keys(pesos).length + " critérios";
    el("status").textContent = r.total
      ? ordem + ". Abra uma cidade para ver os detalhes."
      : "Nenhuma cidade atende a todos os requisitos. Confira os filtros e as ausências.";
    pagina = destino;

    const paginas = Math.ceil(r.total / tamanho);
    el("paginas").hidden = paginas <= 1;
    el("pagina").textContent = "Página " + pagina + " de " + paginas;
    el("anterior").disabled = pagina <= 1;
    el("proxima").disabled = pagina >= paginas;
    filtrosAtivos(b, filtros, referencias, listar);
    if (!r.total)
      el("warning").textContent =
        filtros.aluguel_max != null
          ? "Nenhuma das 36 cidades com aluguel disponível atende aos limites. Experimente outra área ou ajuste os filtros."
          : "Nenhuma cidade atende a todos os critérios. Remova um filtro ou revise suas prioridades.";
    el("steps").innerHTML = r.etapas.length
      ? "<table><tr><th>Etapa</th><th>Sem dados</th><th>Excluídos por regra</th><th>Restam</th></tr>" +
        r.etapas
          .map((row) => "<tr>" + row.map((x) => "<td>" + esc(x) + "</td>").join("") + "</tr>")
          .join("") +
        "</table>"
      : "Todas as cidades da base, sem filtros.";

    r.linhas.forEach((x) => el("cards").append(cartao(x, b, listar, pesos)));
  } catch (e) {
    if (token !== version) return;
    el("count").textContent = "Confira o perfil";
    if (e instanceof TypeError || e instanceof SyntaxError) {
      el("count").textContent = "Não foi possível carregar as cidades.";
      el("retry").hidden = false;
      el("retry").onclick = () => run(destino);
      console.error(e);
    } else el("warning").textContent = e.message;
  }
  if (rolar) el("results").scrollIntoView({ block: "start" });
}
fetch("/config")
  .then((r) => r.json())
  .then((c) => {
    cfg = c;
    prepare();
  })
  .catch((e) => {
    console.error(e);
    el("count").textContent = "Não foi possível carregar as cidades. Verifique se o painel está em execução.";
    el("retry").hidden = false;
    el("retry").onclick = () => location.reload();
  });
