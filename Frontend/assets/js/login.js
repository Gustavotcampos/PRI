document.addEventListener("DOMContentLoaded", function () {
    configurarAbas();
    configurarCadastro();
    configurarLogin();
});

function configurarAbas() {
    document.querySelectorAll("#tab-login, #tab-register, [data-auth-tab]")
        .forEach(function (botao) {
            botao.addEventListener("click", function () {
                selecionarAba(botao.dataset.authTab || botao.id);
            });
        });
}

function selecionarAba(abaSelecionada) {
    const loginSelecionado = abaSelecionada === "tab-login";
    const abaLogin = document.getElementById("tab-login");
    const abaCadastro = document.getElementById("tab-register");

    abaLogin.classList.toggle("active", loginSelecionado);
    abaLogin.classList.toggle("text-pri-dark", loginSelecionado);
    abaLogin.classList.toggle("text-muted", !loginSelecionado);
    abaLogin.setAttribute("aria-selected", String(loginSelecionado));

    abaCadastro.classList.toggle("active", !loginSelecionado);
    abaCadastro.classList.toggle("text-pri-dark", !loginSelecionado);
    abaCadastro.classList.toggle("text-muted", loginSelecionado);
    abaCadastro.setAttribute("aria-selected", String(!loginSelecionado));

    const painelLogin = document.getElementById("panel-login");
    const painelCadastro = document.getElementById("panel-register");
    painelLogin.hidden = !loginSelecionado;
    painelCadastro.hidden = loginSelecionado;

    painelLogin.classList.toggle("active", loginSelecionado);
    painelCadastro.classList.toggle("active", !loginSelecionado);
}

function destinoAposAutenticacao() {
    return new URLSearchParams(window.location.search).get("retorno") === "compras"
        ? "dashboard.html?secao=compras"
        : PRI.homeUrl();
}

function mostrarErro(campoId, mensagem) {
    const campo = document.getElementById(campoId);
    const mensagemErro = document.getElementById(campoId + "-error");

    if (campo) {
        campo.classList.add("is-invalid");
    }

    if (mensagemErro) {
        mensagemErro.textContent = mensagem;
    }
}

function limparErro(campoId) {
    const campo = document.getElementById(campoId);

    if (campo) {
        campo.classList.remove("is-invalid");
    }
}

function mostrarCarregamento(botao, carregando) {
    botao.disabled = carregando;
    botao.innerHTML = carregando
        ? '<span class="spinner-border spinner-border-sm me-2"></span>Processando...'
        : botao.dataset.textoOriginal;
}

function configurarCadastro() {
    const formulario = document.getElementById("form-cadastro");

    if (!formulario) {
        return;
    }

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const dados = {
            nome: document.getElementById("cad-nome").value.trim(),
            email: document.getElementById("cad-email").value.trim(),
            cpf: document.getElementById("cad-cpf").value.replace(/\D/g, ""),
            senha: document.getElementById("cad-senha").value,
            confirma: document.getElementById("cad-confirma").value
        };

        let formularioValido = true;

        if (!dados.nome) {
            mostrarErro("cad-nome", "Informe seu nome");
            formularioValido = false;
        } else {
            limparErro("cad-nome");
        }

        if (!dados.email.includes("@")) {
            mostrarErro("cad-email", "Email inválido");
            formularioValido = false;
        } else {
            limparErro("cad-email");
        }

        if (dados.cpf.length !== 11) {
            mostrarErro("cad-cpf", "CPF inválido");
            formularioValido = false;
        } else {
            limparErro("cad-cpf");
        }

        if (dados.senha.length < 6) {
            mostrarErro("cad-senha", "Mínimo 6 caracteres");
            formularioValido = false;
        } else {
            limparErro("cad-senha");
        }

        if (dados.senha !== dados.confirma) {
            mostrarErro("cad-confirma", "Senhas diferentes");
            formularioValido = false;
        } else {
            limparErro("cad-confirma");
        }

        if (!formularioValido) {
            return;
        }

        const botao = formulario.querySelector('button[type="submit"]');
        botao.dataset.textoOriginal = botao.innerHTML;
        mostrarCarregamento(botao, true);

        try {
            const respostaCpf = await fetch(
                PRI.apiUrl("/api.php?classe=verificarCpf"),
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ cpf: dados.cpf })
                }
            );
            const resultadoCpf = await respostaCpf.json();

            if (resultadoCpf.exists) {
                PRI.mostrarToast("CPF já cadastrado!", "error");
                return;
            }

            const resposta = await fetch(
                PRI.apiUrl("/api.php?classe=inserirUsuario"),
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dados)
                }
            );
            const resultado = await resposta.json();

            if (resultado.success) {
                PRI.mostrarToast("Cadastro realizado!", "success");
                localStorage.setItem("usuario_nome", resultado.nome);
                localStorage.setItem("usuario_cpf", resultado.cpf);
                window.setTimeout(function () {
                    window.location.href = destinoAposAutenticacao();
                }, 1000);
            } else {
                PRI.mostrarToast("Erro: " + (resultado.error || ""), "error");
            }
        } catch (erro) {
            console.error("Erro durante o cadastro:", erro);
            PRI.mostrarToast("Erro de conexão.", "error");
        } finally {
            mostrarCarregamento(botao, false);
        }
    });
}

function configurarLogin() {
    const formulario = document.getElementById("form-login");

    if (!formulario) {
        return;
    }

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const dados = {
            email: document.getElementById("login-email").value.trim(),
            senha: document.getElementById("login-senha").value
        };
        let formularioValido = true;

        if (!dados.email.includes("@")) {
            mostrarErro("login-email", "Email inválido");
            formularioValido = false;
        } else {
            limparErro("login-email");
        }

        if (!dados.senha) {
            mostrarErro("login-senha", "Informe a senha");
            formularioValido = false;
        } else {
            limparErro("login-senha");
        }

        if (!formularioValido) {
            return;
        }

        const botao = formulario.querySelector('button[type="submit"]');
        botao.dataset.textoOriginal = botao.innerHTML;
        mostrarCarregamento(botao, true);

        try {
            const resposta = await fetch(
                PRI.apiUrl("/api.php?classe=fazerLogin"),
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dados)
                }
            );
            const resultado = await resposta.json();

            if (resultado.success) {
                PRI.mostrarToast("Login ok!", "success");
                localStorage.setItem("usuario_nome", resultado.nome);
                localStorage.setItem("usuario_cpf", resultado.cpf);
                window.setTimeout(function () {
                    window.location.href = destinoAposAutenticacao();
                }, 1000);
            } else {
                PRI.mostrarToast("Credenciais inválidas", "error");
            }
        } catch (erro) {
            console.error("Erro durante o login:", erro);
            PRI.mostrarToast("Erro de conexão.", "error");
        } finally {
            mostrarCarregamento(botao, false);
        }
    });
}
