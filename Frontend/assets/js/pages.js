document.addEventListener("DOMContentLoaded", carregarProduto);

async function carregarProduto() {
    const parametros = new URLSearchParams(window.location.search);
    const idProduto = parametros.get("id");

    if (!idProduto) {
        mostrarErroProduto();
        return;
    }

    try {
        const url = PRI.apiUrl(
            "/api.php?classe=mostrarprodutos&id=" + encodeURIComponent(idProduto)
        );
        const resposta = await fetch(url);

        if (!resposta.ok) {
            throw new Error("Não foi possível encontrar o produto.");
        }

        const produto = await resposta.json();
        if (!produto.nome_prod) {
            throw new Error("A resposta não contém os dados do produto.");
        }

        mostrarProduto(produto);
        const obterQuantidade = configurarQuantidade();
        configurarBotoesCarrinho(produto, idProduto, obterQuantidade);
    } catch (erro) {
        console.error("Erro ao carregar o produto:", erro);
        mostrarErroProduto();
    }
}

function mostrarProduto(produto) {
    const preco = Number(produto.preco_prod);
    const precoFormatado = "R$ " + preco.toFixed(2).replace(".", ",");

    document.getElementById("nomeProd").textContent = produto.nome_prod;
    document.getElementById("precoProd").textContent = precoFormatado;
    document.getElementById("barraPreco").textContent = precoFormatado;
    document.getElementById("descricaoProd").textContent =
        produto.descricao_prod || "Sem descrição.";
    document.getElementById("breadcrumbProduct").textContent = produto.nome_prod;
    document.getElementById("productCategory").textContent =
        produto.categoria_prod || "Geral";

    const galeria = document.getElementById("productGallery");
    const imagemPrincipal = document.getElementById("mainImage");
    const miniaturas = document.getElementById("thumbnails");

    if (produto.imagem_prod) {
        imagemPrincipal.src = PRI.assetUrl(produto.imagem_prod);
        imagemPrincipal.alt = produto.nome_prod;
        const miniatura = document.createElement("img");
        miniatura.src = PRI.assetUrl(produto.imagem_prod);
        miniatura.alt = produto.nome_prod;
        miniatura.className = "gallery-thumb active";
        miniatura.loading = "lazy";
        miniaturas.replaceChildren(miniatura);
    } else {
        galeria.hidden = true;
    }
}

function configurarQuantidade() {
    let quantidade = 1;
    const campoQuantidade = document.getElementById("quantidadeProduto");
    const botoes = document.querySelectorAll(
        '.qty-input button[data-action]'
    );

    botoes.forEach(function (botao) {
        botao.addEventListener("click", function () {
            if (botao.dataset.action === "mais") {
                quantidade += 1;
            } else {
                quantidade = Math.max(1, quantidade - 1);
            }

            campoQuantidade.value = quantidade;
        });
    });

    return function obterQuantidade() {
        return quantidade;
    };
}

function configurarBotoesCarrinho(produto, idProduto, obterQuantidade) {
    const botaoPrincipal = document.getElementById("addToCart");
    const botaoMobile = document.getElementById("barraAdd");
    const botoes = [botaoPrincipal, botaoMobile].filter(Boolean);

    function mostrarAdicionado() {
        botoes.forEach(function (item) {
            item.disabled = false;
            item.innerHTML = '<i class="bi bi-check me-2"></i>Adicionado';
            item.classList.add("btn-success");
            item.setAttribute("aria-label", "Adicionado ao carrinho");
        });
    }

    botoes.forEach(function (botao) {
        botao.addEventListener("click", function () {
            botoes.forEach(function (item) {
                item.disabled = true;
                item.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Adicionando...';
            });

            const quantidade = obterQuantidade();
            adicionarAoCarrinho(produto, idProduto, quantidade);
            mostrarAdicionado();
        });
    });
}

function adicionarAoCarrinho(produto, idProduto, quantidade) {
    const carrinho = PRI.getCarrinho();
    const itemExistente = carrinho.find(function (item) {
        return String(item.id) === String(idProduto);
    });

    if (itemExistente) {
        itemExistente.quantidade += quantidade;
    } else {
        carrinho.push({
            id: idProduto,
            nome: produto.nome_prod,
            preco: Number(produto.preco_prod),
            imagem: produto.imagem_prod || "",
            quantidade: quantidade
        });
    }

    localStorage.setItem("carrinho_mercado", JSON.stringify(carrinho));
    PRI.mostrarToast(quantidade + " item(ns) adicionado(s)!", "success");
}

function mostrarErroProduto() {
    document.getElementById("productGallery").hidden = true;
    document.getElementById("nomeProd").textContent = "Indisponível";
    document.getElementById("precoProd").textContent = "R$ 0,00";
    document.getElementById("barraPreco").textContent = "R$ 0,00";
    document.getElementById("descricaoProd").textContent =
        "Não foi possível carregar o produto.";
    document.getElementById("breadcrumbProduct").textContent = "Indisponível";
    document.getElementById("addToCart").disabled = true;
    document.getElementById("barraAdd").disabled = true;
}
