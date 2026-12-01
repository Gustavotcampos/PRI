<?php
header('Content-Type: application/json; charset=utf-8');

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$requisicao = $_GET['classe'] ?? $_POST['classe'] ?? null;

if (!in_array($metodo, ['GET', 'POST'], true)) {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Método não permitido.']);
    exit;
}

switch ($requisicao) {
    case 'produtos':
        require_once __DIR__ . '/api_produtos.php';
        break;
    case 'mostrarprodutos':
        require_once __DIR__ . '/api_gerarProdutos.php';
        break;
    case 'verificarCpf':
        require_once __DIR__ . '/api_verificarCpf.php';
        break;
    case 'inserirUsuario':
        require_once __DIR__ . '/api_inserirUsuario.php';
        break;
    case 'fazerLogin':
        require_once __DIR__ . '/api_fazerLogin.php';
        break;
    case 'consultarUsuario':
        require_once __DIR__ . '/api_consultarUsuario.php';
        break;
    case 'atualizarUsuario':
        require_once __DIR__ . '/api_atualizarUsuario.php';
        break;
    case 'atualizarEndereco':
        require_once __DIR__ . '/api_atualizarEndereco.php';
        break;
    case 'excluirUsuario':
        require_once __DIR__ . '/api_excluirUsuario.php';
        break;
    case 'carrinho':
        require_once __DIR__ . '/api_carrinho.php';
        break;
    default:
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Rota não encontrada.']);
        break;
}
?>