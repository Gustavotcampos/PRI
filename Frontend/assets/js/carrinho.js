document.addEventListener("DOMContentLoaded", function () {
    const conteudoCarrinho = document.getElementById("cartContent");
    const mensagemCarrinhoVazio = document.getElementById("emptyCart");
    const cartaoItens = conteudoCarrinho.closest(".card");
    const botaoFinalizar = document.getElementById("checkoutBtn");
    const botaoLimpar = document.getElementById("clearCartBtn");

    mostrarCarrinho();

    if (botaoLimpar) {
        botaoLimpar.addEventListener("click", limparCarrinho);
    }

    if (botaoFinalizar) {
        botaoFinalizar.addEventListener("click", finalizarCompra);
    }

    function mostrarCarrinho() {
        const itens = PRI.getCarrinho();

        if (itens.length === 0) {
            cartaoItens.classList.add("d-none");
            mensagemCarrinhoVazio.classList.remove("d-none");
            atualizarTotais(0, 0);
            botaoFinalizar.disabled = true;
            return;
        }

        cartaoItens.classList.remove("d-none");
        mensagemCarrinhoVazio.classList.add("d-none");

        let quantidadeTotal = 0;
        let subtotal = 0;

        conteudoCarrinho.innerHTML = itens.map(function (item) {
            const totalItem = item.preco * item.quantidade;
            quantidadeTotal += item.quantidade;
            subtotal += totalItem;

            const imagem = item.imagem
                ? '<img src="' + PRI.assetUrl(item.imagem) + '" alt="' + item.nome +
                    '" class="cart-item-img rounded" ' +
                    'style="width: 72px; height: 72px; object-fit: cover" loading="lazy">'
                : "";

            return `
                <div class="list-group-item d-flex gap-3 align-items-center flex-wrap"
                    data-id="${item.id}" style="border-color: rgba(0,0,0,.05)">
                    ${imagem}
                    <div class="flex-grow-1 min-w-0">
                        <h6 class="fw-semibold text-pri-dark mb-1" style="font-size: .95rem">
                            ${item.nome}
                        </h6>
                        <p class="text-pri-primary fw-bold mb-1" style="font-size: .9rem">
                            ${formatarPreco(item.preco)}
                        </p>
                    </div>
                    <div class="input-group qty-input" style="width: 140px">
                        <button class="btn btn-outline-secondary btn-qty"
                            data-action="menos" data-id="${item.id}" aria-label="Diminuir">
                            <i class="bi bi-dash"></i>
                        </button>
                        <input type="text" class="form-control text-center"
                            value="${item.quantidade}" readonly aria-label="Quantidade"
                            style="border-left: none; border-right: none">
                        <button class="btn btn-outline-secondary btn-qty"
                            data-action="mais" data-id="${item.id}" aria-label="Aumentar">
                            <i class="bi bi-plus"></i>
                        </button>
                    </div>
                    <div class="text-end me-2" style="min-width: 70px">
                        <strong class="text-pri-dark">${formatarPreco(totalItem)}</strong>
                    </div>
                    <button class="btn btn-link text-danger p-0 btn-remove"
                        data-id="${item.id}" aria-label="Remover ${item.nome}">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>`;
        }).join("");

        atualizarTotais(quantidadeTotal, subtotal);
        configurarBotoesItens();
        botaoFinalizar.disabled = false;
    }

    function atualizarTotais(quantidade, subtotal) {
        const textoQuantidade = quantidade + " " +
            (quantidade === 1 ? "ITEM" : "ITENS");
        const valor = formatarPreco(subtotal);

        document.getElementById("itemCount").textContent = textoQuantidade;
        document.getElementById("subtotalCount").textContent = quantidade;
        document.getElementById("subtotalValue").textContent = valor;
        document.getElementById("totalValue").textContent = valor;
    }

    function formatarPreco(valor) {
        return "R$ " + Number(valor).toFixed(2).replace(".", ",");
    }

    function configurarBotoesItens() {
        const botoesQuantidade = conteudoCarrinho.querySelectorAll(".btn-qty");
        const botoesRemover = conteudoCarrinho.querySelectorAll(".btn-remove");

        botoesQuantidade.forEach(function (botao) {
            botao.addEventListener("click", function () {
                alterarQuantidade(
                    botao.dataset.id,
                    botao.dataset.action
                );
            });
        });

        botoesRemover.forEach(function (botao) {
            botao.addEventListener("click", function () {
                removerItem(botao.dataset.id);
            });
        });
    }

    function alterarQuantidade(id, acao) {
        const itens = PRI.getCarrinho();
        const item = itens.find(function (produto) {
            return String(produto.id) === String(id);
        });

        if (!item) {
            return;
        }

        if (acao === "mais") {
            item.quantidade += 1;
        } else {
            item.quantidade -= 1;
        }

        if (item.quantidade < 1) {
            removerItem(id);
            return;
        }

        salvarCarrinho(itens);
    }

    function removerItem(id) {
        const itens = PRI.getCarrinho().filter(function (item) {
            return String(item.id) !== String(id);
        });

        salvarCarrinho(itens);
        PRI.mostrarToast("Item removido", "success");
    }

    function salvarCarrinho(itens) {
        localStorage.setItem("carrinho_mercado", JSON.stringify(itens));
        mostrarCarrinho();
    }

    function limparCarrinho() {
        if (!window.confirm("Limpar carrinho?")) {
            return;
        }

        localStorage.removeItem("carrinho_mercado");
        mostrarCarrinho();
        PRI.mostrarToast("Carrinho limpo", "success");
    }

    async function finalizarCompra() {
        const cpf = localStorage.getItem("usuario_cpf");

        if (!cpf) {
            PRI.mostrarToast("Faça login", "error");
            return;
        }

        const itens = PRI.getCarrinho();

        if (itens.length === 0) {
            return;
        }

        botaoFinalizar.disabled = true;
        botaoFinalizar.innerHTML =
            '<span class="spinner-border spinner-border-sm me-2"></span> Processando...';

        try {
            const resposta = await fetch(
                PRI.apiUrl("/api.php?classe=carrinho"),
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        acao: "finalizar",
                        itens: itens
                    })
                }
            );
            const resultado = await resposta.json();

            if (resultado.success) {
                localStorage.removeItem("carrinho_mercado");
                PRI.mostrarToast("Pedido finalizado!", "success");
                window.setTimeout(function () {
                    window.location.href = "comprafinalizada.html";
                }, 1000);
            } else {
                PRI.mostrarToast(
                    resultado.error || resultado.message || "Erro ao finalizar a compra.",
                    "error"
                );
                restaurarBotaoFinalizar();
            }
        } catch (erro) {
            console.error("Erro ao finalizar a compra:", erro);
            PRI.mostrarToast("Erro de conexão", "error");
            restaurarBotaoFinalizar();
        }
    }

    function restaurarBotaoFinalizar() {
        botaoFinalizar.disabled = false;
        botaoFinalizar.innerHTML =
            '<i class="bi bi-credit-card me-2"></i> Finalizar compra';
    }
});
