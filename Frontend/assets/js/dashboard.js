document.addEventListener("DOMContentLoaded", carregarDashboard);

async function carregarDashboard() {
    const cpf = localStorage.getItem("usuario_cpf");

    if (!cpf) {
        window.location.href = "login.html";
        return;
    }

    configurarMenuLateral();
    configurarEdicaoDados();

    if (new URLSearchParams(window.location.search).get("secao") === "compras") {
        mostrarSecao(false);
    }

    await Promise.all([
        carregarDadosUsuario(cpf),
        carregarCompras()
    ]);
}

async function carregarDadosUsuario(cpf) {
    try {
        const url = PRI.apiUrl(
            "/api.php?classe=consultarUsuario&cpf=" + encodeURIComponent(cpf)
        );
        const resposta = await fetch(url);
        const usuario = await resposta.json();

        if (usuario.success) {
            mostrarDadosUsuario(usuario);
        } else {
            PRI.mostrarToast("Não foi possível carregar sua conta.", "error");
        }
    } catch (erro) {
        console.error("Erro ao carregar a conta:", erro);
        PRI.mostrarToast("Erro de conexão ao carregar sua conta.", "error");
    }
}

async function carregarCompras() {
    try {
        const resposta = await fetch(
            PRI.apiUrl("/api.php?classe=carrinho&acao=historico"),
            { credentials: "same-origin" }
        );

        if (resposta.status === 401) {
            localStorage.removeItem("usuario_nome");
            localStorage.removeItem("usuario_cpf");
            window.location.href = "login.html?retorno=compras";
            return;
        }

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.success) {
            throw new Error(resultado.error || "Não foi possível carregar as compras.");
        }

        mostrarCompras(resultado.compras);
    } catch (erro) {
        console.error("Erro ao carregar as compras:", erro);
        const mensagemErro = erro instanceof Error && erro.message
            ? erro.message
            : "Não foi possível carregar suas compras.";
        const titulo = document.getElementById("emptyOrdersTitle");
        const mensagem = document.getElementById("emptyOrdersMessage");

        if (titulo) {
            titulo.textContent = "Não foi possível carregar suas compras";
        }
        if (mensagem) {
            mensagem.textContent = mensagemErro;
        }

        document.getElementById("emptyOrders").classList.remove("d-none");
        document.getElementById("ordersTableContainer").classList.add("d-none");
        PRI.mostrarToast(mensagemErro, "error");
    }
}

function mostrarCompras(compras) {
    if (!Array.isArray(compras)) {
        throw new Error("A resposta do histórico de compras é inválida.");
    }

    const vazio = document.getElementById("emptyOrders");
    const tabela = document.getElementById("ordersTableContainer");
    const corpoTabela = document.getElementById("ordersTableBody");
    const tituloVazio = document.getElementById("emptyOrdersTitle");
    const mensagemVazia = document.getElementById("emptyOrdersMessage");

    corpoTabela.replaceChildren();
    vazio.classList.toggle("d-none", compras.length > 0);
    tabela.classList.toggle("d-none", compras.length === 0);

    if (compras.length === 0) {
        tituloVazio.textContent = "Nenhuma compra por aqui ainda";
        mensagemVazia.textContent =
            "Quando você finalizar um pedido, ele aparece nesta lista.";
        return;
    }

    compras.forEach(function (compra) {
        const linha = document.createElement("tr");
        const itens = Array.isArray(compra.itens) ? compra.itens : [];
        const resumoItens = itens.map(function (item) {
            return item.nome + " (" + item.quantidade + ")";
        }).join(", ");
        const data = new Date(compra.data_compra);
        const dataFormatada = Number.isNaN(data.getTime())
            ? compra.data_compra
            : data.toLocaleString("pt-BR", {
                timeZone: "America/Sao_Paulo"
            });
        const totalFormatado = Number(compra.valor_total).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

        [
            "#" + compra.id_compra,
            dataFormatada,
            resumoItens || "Sem itens",
            totalFormatado,
            "Finalizada"
        ].forEach(function (valor) {
            const celula = document.createElement("td");
            celula.textContent = valor;
            linha.appendChild(celula);
        });

        corpoTabela.appendChild(linha);
    });
}

function mostrarDadosUsuario(usuario) {
    const campos = [
        { id: "nomeRegistrado", chave: "nome" },
        { id: "emailRegistrado", chave: "email" },
        { id: "cpfRegistrado", chave: "cpf" },
        { id: "ruaRegistrada", chave: "rua" },
        { id: "bairroRegistrado", chave: "bairro" },
        { id: "cidadeRegistrado", chave: "cidade" },
        { id: "cepRegistrado", chave: "cep" }
    ];

    campos.forEach(function (campo) {
        const elemento = document.getElementById(campo.id);

        if (!elemento) {
            return;
        }

        let valor = usuario[campo.chave] || "-";

        if (campo.chave === "cpf" && usuario.cpf) {
            valor = usuario.cpf.replace(
                /(\d{3})(\d{3})(\d{3})(\d{2})/,
                "$1.$2.$3-$4"
            );
        }

        elemento.textContent = valor;
    });

    const nome = document.getElementById("nomeMenu");
    const email = document.getElementById("emailMenu");
    const inicial = document.getElementById("inicialMenu");

    if (nome) {
        nome.textContent = usuario.nome || "Cliente";
    }

    if (email) {
        email.textContent = usuario.email || "";
    }

    if (inicial && usuario.nome) {
        inicial.textContent = usuario.nome.charAt(0).toUpperCase();
    }
}

function configurarMenuLateral() {
    const menuDesktop = document.querySelector("aside.sidebar");
    const menuMobile = document.getElementById("mobileSidebar");
    const botaoExcluirConta = document.getElementById("excluirContaBtn");

    if (menuDesktop && menuMobile) {
        menuMobile.innerHTML = menuDesktop.innerHTML;
        adicionarEventosMenu(menuMobile);
    }

    adicionarEventosMenu(menuDesktop);

    if (botaoExcluirConta) {
        botaoExcluirConta.addEventListener("click", excluirConta);
    }
}

function adicionarEventosMenu(menu) {
    if (!menu) {
        return;
    }

    const botaoConta = menu.querySelector("#menuConta");
    const botaoCompras = menu.querySelector("#menuCompras");
    const botaoSair = menu.querySelector("#btnSair");
    const botaoExcluir = menu.querySelector("#excluirConta");

    if (botaoConta) {
        botaoConta.addEventListener("click", function () {
            mostrarSecao(true);
        });
    }

    if (botaoCompras) {
        botaoCompras.addEventListener("click", function () {
            mostrarSecao(false);
        });
    }

    if (botaoSair) {
        botaoSair.addEventListener("click", sairDaConta);
    }

    if (botaoExcluir) {
        botaoExcluir.addEventListener("click", excluirConta);
    }
}

function mostrarSecao(mostrarConta) {
    const secaoConta = document.getElementById("secaoConta");
    const secaoCompras = document.getElementById("secaoCompras");
    const botaoConta = document.querySelectorAll("#menuConta");
    const botaoCompras = document.querySelectorAll("#menuCompras");
    const titulo = document.getElementById("tituloPagina");
    const subtitulo = document.getElementById("subtituloPagina");

    if (secaoConta) {
        secaoConta.hidden = !mostrarConta;
    }

    if (secaoCompras) {
        secaoCompras.hidden = mostrarConta;
    }

    botaoConta.forEach(function (botao) {
        botao.classList.toggle("active", mostrarConta);
    });

    botaoCompras.forEach(function (botao) {
        botao.classList.toggle("active", !mostrarConta);
    });

    if (titulo) {
        titulo.textContent = mostrarConta ? "Minha conta" : "Minhas compras";
    }

    if (subtitulo) {
        subtitulo.textContent = mostrarConta
            ? "Gerencie suas informações..."
            : "Acompanhe os pedidos...";
    }

    const elementoMenu = document.getElementById("sidebarOffcanvas");
    const menuAberto = bootstrap.Offcanvas.getInstance(elementoMenu);

    if (menuAberto) {
        menuAberto.hide();
    }
}

async function sairDaConta(evento) {
    evento.preventDefault();

    try {
        const resposta = await fetch(
            PRI.apiUrl("/api.php?classe=carrinho"),
            {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ acao: "sair" })
            }
        );
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.success) {
            throw new Error(resultado.error || "Não foi possível encerrar a sessão.");
        }

        localStorage.removeItem("usuario_nome");
        localStorage.removeItem("usuario_cpf");
        window.location.href = PRI.homeUrl();
    } catch (erro) {
        console.error("Erro ao encerrar a sessão:", erro);
        PRI.mostrarToast("Não foi possível sair da conta.", "error");
    }
}

async function excluirConta(evento) {
    evento.preventDefault();

    if (!window.confirm(
        "Excluir sua conta e todo o histórico de compras permanentemente? Esta ação não pode ser desfeita."
    )) {
        return;
    }

    try {
        const resposta = await fetch(
            PRI.apiUrl("/api.php?classe=excluirUsuario"),
            {
                method: "POST",
                credentials: "same-origin"
            }
        );
        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.success) {
            throw new Error(resultado.error || "Não foi possível excluir a conta.");
        }

        localStorage.removeItem("usuario_nome");
        localStorage.removeItem("usuario_cpf");
        PRI.mostrarToast("Conta excluída!", "success");
        window.setTimeout(function () {
            window.location.href = PRI.homeUrl();
        }, 1000);
    } catch (erro) {
        console.error("Erro ao excluir a conta:", erro);
        const mensagem = erro instanceof Error
            ? erro.message
            : "Erro de conexão.";
        PRI.mostrarToast(mensagem, "error");
    }
}

function configurarEdicaoDados() {
    const idsBotoes = ["alterarInfo1", "alterarInfo2"];

    idsBotoes.forEach(function (idBotao) {
        const botao = document.getElementById(idBotao);

        if (botao) {
            botao.addEventListener("click", iniciarEdicao);
        }
    });
}

function iniciarEdicao(evento) {
    const botaoEditar = evento.currentTarget;

    if (botaoEditar.dataset.editando) {
        return;
    }

    evento.preventDefault();
    botaoEditar.dataset.editando = "sim";

    const cartao = botaoEditar.closest(".card");
    const corpoCartao = cartao.querySelector(".card-body");
    const campos = Array.from(corpoCartao.querySelectorAll(".field"))
        .filter(function (campo) {
            return campo.querySelector(".value").id !== "cpfRegistrado";
        });

    const camposEditaveis = campos.map(function (campo) {
        const valor = campo.querySelector(".value");
        const id = valor.id;
        const entrada = document.createElement("input");

        entrada.type = id.includes("email") ? "email" : "text";
        entrada.className = "form-control";
        entrada.value = valor.textContent === "-" ? "" : valor.textContent;
        entrada.id = id + "Input";
        valor.replaceChildren(entrada);

        return {
            id: id,
            valor: valor,
            entrada: entrada
        };
    });

    const botaoSalvar = document.createElement("button");
    botaoSalvar.type = "button";
    botaoSalvar.className = "btn btn-primary btn-sm mt-2";
    botaoSalvar.innerHTML = '<i class="bi bi-check me-1"></i> Salvar';
    corpoCartao.appendChild(botaoSalvar);
    botaoEditar.style.display = "none";

    botaoSalvar.addEventListener("click", function () {
        salvarAlteracoes(
            botaoEditar,
            botaoSalvar,
            camposEditaveis
        );
    });
}

async function salvarAlteracoes(botaoEditar, botaoSalvar, campos) {
    const dados = {
        cpf: document.getElementById("cpfRegistrado").textContent
            .replace(/\D/g, "")
    };
    const nomesApi = {
        nomeRegistrado: "nome",
        emailRegistrado: "email",
        ruaRegistrada: "rua",
        bairroRegistrado: "bairro",
        cidadeRegistrado: "cidade",
        cepRegistrado: "cep"
    };
    let todosPreenchidos = true;

    campos.forEach(function (campo) {
        const nomeApi = nomesApi[campo.id];

        if (!nomeApi) {
            todosPreenchidos = false;
            return;
        }

        dados[nomeApi] = campo.entrada.value.trim();

        if (!dados[nomeApi]) {
            todosPreenchidos = false;
        }
    });

    if (!todosPreenchidos) {
        PRI.mostrarToast("Preencha todos.", "error");
        return;
    }

    const classeApi = botaoEditar.id === "alterarInfo1"
        ? "atualizarUsuario"
        : "atualizarEndereco";

    try {
        const resposta = await fetch(
            PRI.apiUrl("/api.php?classe=" + classeApi),
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dados)
            }
        );
        const resultado = await resposta.json();

        if (resultado.success) {
            PRI.mostrarToast("Atualizado!", "success");

            campos.forEach(function (campo) {
                campo.valor.textContent = campo.entrada.value.trim() || "-";
            });

            const nomeMenu = document.getElementById("nomeMenu");
            const emailMenu = document.getElementById("emailMenu");

            if (dados.nome && nomeMenu) {
                nomeMenu.textContent = dados.nome;
            }

            if (dados.email && emailMenu) {
                emailMenu.textContent = dados.email;
            }
        } else {
            PRI.mostrarToast("Erro.", "error");
        }
    } catch (erro) {
        console.error("Erro ao salvar as alterações:", erro);
        PRI.mostrarToast("Erro de conexão.", "error");
    }

    botaoSalvar.remove();
    botaoEditar.style.display = "";
    delete botaoEditar.dataset.editando;
}
