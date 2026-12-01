<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

$dados = json_decode(file_get_contents('php://input'), true);
if (!is_array($dados)) {
    $dados = $_POST;
}

$email = $dados['email'] ?? null;
$senha = $dados['senha'] ?? null;

if (!$email || !$senha) {
    echo json_encode(['success' => false, 'error' => 'Email e senha são obrigatórios']);
    exit;
}

try {
    $stmt = $conn->prepare("SELECT nome_cli, email_cli, senha_cli, cpf_cli FROM cliente WHERE email_cli = :email AND senha_cli = :senha");
    $stmt->execute([
        ':email' => $email,
        ':senha' => $senha,
    ]);

    $cliente = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($cliente) {
        session_regenerate_id(true);
        $_SESSION['usuario_cpf'] = $cliente['cpf_cli'];
        echo json_encode([
            'success' => true,
            'nome' => $cliente['nome_cli'],
            'cpf' => $cliente['cpf_cli'],
        ]);
    } else {
        echo json_encode(['success' => false]);
    }
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>