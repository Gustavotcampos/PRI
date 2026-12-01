document.addEventListener("DOMContentLoaded", carregarProdutos);

async function carregarProdutos() {
    const listaProdutos = document.getElementById("produtos");
    const listaDescobertas = document.getElementById("descobertas");
    const secaoDescobertas = document.getElementById("discoveriesSection");
    const mensagemVazia = document.getElementById("emptyProducts");

    if (!listaProdutos) {
        return;
    }

    try {
        const produtos = await buscarProdutos("all");
        const destaques = sortearProdutos(produtos, 5);
        let produtosAtuais = produtos;
        let termoBusca = "";
        let requisicaoCategoria = 0;

        function atualizarLista() {
            const termo = termoBusca.toLowerCase().trim();
            const filtrados = produtosAtuais.filter(function (produto) {
                const nome = (produto.nome_prod || "").toLowerCase();
                const descricao = (produto.descricao_prod || "").toLowerCase();
                return nome.includes(termo) || descricao.includes(termo);
            });

            mostrarProdutos(filtrados, listaProdutos, mensagemVazia);
        }

        async function selecionarCategoria(categoria) {
            const idRequisicao = ++requisicaoCategoria;

            try {
                const resultado = await buscarProdutos(categoria);
                if (idRequisicao === requisicaoCategoria) {
                    produtosAtuais = resultado;
                    atualizarLista();
                }
            } catch (erro) {
                if (idRequisicao !== requisicaoCategoria) {
                    return;
                }

                console.error("Erro ao filtrar produtos:", erro);
                listaProdutos.innerHTML =
                    '<div class="col-12 text-center text-muted py-5">Erro ao carregar os produtos desta categoria.</div>';
                listaProdutos.classList.remove("d-none");
                mensagemVazia.classList.add("d-none");
            }
        }

        if (listaDescobertas && destaques.length > 0) {
            mostrarProdutos(destaques, listaDescobertas);
            configurarCliqueProduto(listaDescobertas);
        } else if (secaoDescobertas) {
            secaoDescobertas.classList.add("d-none");
        }

        mostrarProdutos(produtos, listaProdutos, mensagemVazia);
        configurarFiltros(listaProdutos, mensagemVazia, selecionarCategoria);
        configurarBusca(function (termo) {
            termoBusca = termo;
            atualizarLista();
        });
        configurarCliqueProduto(listaProdutos);
    } catch (erro) {
        console.error("Erro ao carregar produtos:", erro);
        listaProdutos.innerHTML =
            '<div class="col-12 text-center text-muted py-5">Erro ao carregar os produtos.</div>';
    }
}

async function buscarProdutos(categoria) {
    const url = PRI.apiUrl(
        "/api.php?classe=produtos&categoria=" + encodeURIComponent(categoria)
    );
    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error("Não foi possível carregar os produtos.");
    }

    const produtos = await resposta.json();
    if (!Array.isArray(produtos)) {
        throw new Error("A resposta do servidor não contém uma lista de produtos.");
    }

    return produtos;
}

function sortearProdutos(produtos, quantidade) {
    const embaralhados = produtos.slice();

    for (let indice = embaralhados.length - 1; indice > 0; indice -= 1) {
        const sorteado = Math.floor(Math.random() * (indice + 1));
        [embaralhados[indice], embaralhados[sorteado]] =
            [embaralhados[sorteado], embaralhados[indice]];
    }

    return embaralhados.slice(0, quantidade);
}

function mostrarProdutos(produtos, lista, mensagemVazia) {
    if (produtos.length === 0) {
        lista.innerHTML = "";
        lista.classList.add("d-none");

        if (mensagemVazia) {
            mensagemVazia.classList.remove("d-none");
        }

        return;
    }

    lista.innerHTML = produtos.map(function (produto) {
        const imagem = produto.imagem_prod
            ? '<img src="' + PRI.assetUrl(produto.imagem_prod) +
                '" alt="' + produto.nome_prod +
                '" loading="lazy" class="img-fluid w-100 h-100 object-fit-cover">'
            : "";

        return `
            <div class="col">
                <article class="card product-card h-100 shadow-sm border-0"
                    data-id="${produto.cod_prod}"
                    style="border-radius: .75rem; overflow: hidden;">
                    <div style="aspect-ratio: 1; background: #f8f9fa; overflow: hidden;">
                        ${imagem}
                    </div>
                    <div class="card-body p-3 d-flex flex-column">
                        <h3 class="fw-semibold text-pri-dark mb-1" style="font-size: .94rem">
                            ${produto.nome_prod}
                        </h3>
                        <p class="fw-bold text-pri-primary mt-auto mb-0" style="font-size: 1rem">
                            ${Number(produto.preco_prod).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL"
                            })}
                        </p>
                    </div>
                </article>
            </div>`;
    }).join("");

    lista.classList.remove("d-none");

    if (mensagemVazia) {
        mensagemVazia.classList.add("d-none");
    }
}

function configurarFiltros(lista, mensagemVazia, selecionarCategoria) {
    const botoes = document.querySelectorAll("[data-category]");

    botoes.forEach(function (botao) {
        botao.addEventListener("click", function () {
            botoes.forEach(function (outroBotao) {
                const selecionado = outroBotao === botao;
                outroBotao.setAttribute("aria-pressed", selecionado);
                outroBotao.classList.toggle("active", selecionado);
            });

            const categoria = botao.dataset.category;
            selecionarCategoria(categoria);
        });
    });
}

function configurarBusca(atualizarResultados) {
    const buscaDesktop = document.getElementById("pesquisa");
    const buscaMobile = document.getElementById("pesquisa-mobile");
    const formularioDesktop = document.getElementById("searchFormDesktop");
    const formularioMobile = document.getElementById("searchFormMobile");
    const secaoDescobertas = document.getElementById("discoveriesSection");
    const cabecalhoProdutos = document.getElementById("productsHeader");

    function buscar(campoBusca) {
        const termo = campoBusca.value.toLowerCase().trim();

        if (buscaDesktop && campoBusca !== buscaDesktop) {
            buscaDesktop.value = campoBusca.value;
        }

        if (buscaMobile && campoBusca !== buscaMobile) {
            buscaMobile.value = campoBusca.value;
        }

        if (secaoDescobertas) {
            secaoDescobertas.classList.toggle("d-none", termo.length > 0);
        }
        if (cabecalhoProdutos) {
            cabecalhoProdutos.classList.toggle("d-none", termo.length > 0);
        }

        atualizarResultados(termo);
    }

    [buscaDesktop, buscaMobile].forEach(function (campoBusca) {
        if (campoBusca) {
            campoBusca.addEventListener("input", function () {
                buscar(campoBusca);
            });
        }
    });

    [formularioDesktop, formularioMobile].forEach(function (formulario) {
        if (formulario) {
            formulario.addEventListener("submit", function (evento) {
                evento.preventDefault();
            });
        }
    });
}

function configurarCliqueProduto(lista) {
    lista.addEventListener("click", function (evento) {
        const cartao = evento.target.closest(".product-card");

        if (!cartao) {
            return;
        }

        const idProduto = encodeURIComponent(cartao.dataset.id);
        window.location.href = "Frontend/pages/produto.html?id=" + idProduto;
    });
}
