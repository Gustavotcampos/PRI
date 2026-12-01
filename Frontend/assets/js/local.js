function getPageBase() {
    const caminho = window.location.pathname;
    if (caminho.includes("/Frontend/pages/")) {
        return "../..";
    }
    if (caminho.includes("/Frontend/")) {
        return "..";
    }
    return ".";
}

function projectUrl(caminho) {
    const base = new URL(getPageBase() + "/", window.location.href);
    return new URL(caminho, base).toString();
}

function apiUrl(rota) {
    return projectUrl("Backend/routes" + rota);
}

function assetUrl(caminho) {
    return caminho ? projectUrl(caminho) : "";
}

function homeUrl() {
    return projectUrl("index.html");
}

const CARRINHO_KEY = "carrinho_mercado";

function getCarrinho() {
    try {
        const carrinho = JSON.parse(localStorage.getItem(CARRINHO_KEY) || "[]");
        return Array.isArray(carrinho) ? carrinho : [];
    } catch (erro) {
        console.error("Não foi possível ler o carrinho salvo:", erro);
        return [];
    }
}

function mostrarToast(mensagem, tipo) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const estilos = {
        success: ["bi-check-circle-fill", "bg-success"],
        error: ["bi-x-circle-fill", "bg-danger"],
        info: ["bi-info-circle-fill", "bg-pri-primary"]
    };
    const [icone, fundo] = estilos[tipo || "success"] || estilos.info;
    const toast = document.createElement("div");

    toast.className = `toast ${fundo} text-white border-0 shadow-lg`;
    toast.setAttribute("role", "alert");
    toast.setAttribute("aria-live", "assertive");
    toast.setAttribute("aria-atomic", "true");
    toast.style.minWidth = "280px";
    toast.style.maxWidth = "360px";
    toast.innerHTML = `
        <div class="toast-header ${fundo} text-white border-0">
            <i class="bi ${icone} me-2 fs-5"></i>
            <strong class="me-auto">PRI</strong>
            <small class="text-white-50">Agora</small>
            <button type="button" class="btn-close btn-close-white ms-2"
                data-bs-dismiss="toast" aria-label="Fechar"></button>
        </div>
        <div class="toast-body"></div>`;
    toast.querySelector(".toast-body").textContent = mensagem;
    container.appendChild(toast);

    const aviso = new bootstrap.Toast(toast, {
        delay: 4000,
        autohide: true
    });

    aviso.show();
    toast.addEventListener("hidden.bs.toast", function () {
        toast.remove();
    });
}

document.addEventListener("DOMContentLoaded", function () {
    const cpf = localStorage.getItem("usuario_cpf");
    const nome = localStorage.getItem("usuario_nome");

    if (cpf && nome) {
        const linkDashboard = projectUrl("Frontend/pages/dashboard.html");
        ["loginLink", "loginLinkMobile"].forEach(function (id) {
            const link = document.getElementById(id);
            if (!link) return;
            const icone = document.createElement("i");
            icone.className = "bi bi-person me-1";
            link.replaceChildren(icone, document.createTextNode(nome));
            link.href = linkDashboard;
            link.setAttribute("aria-label", "Conta de " + nome);
        });
    }
});

window.PRI = {
    getPageBase,
    apiUrl,
    assetUrl,
    homeUrl,
    getCarrinho,
    mostrarToast
};
