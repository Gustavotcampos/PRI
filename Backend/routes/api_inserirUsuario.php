<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

$dados = json_decode(file_get_contents('php://input'), true);

$nome = $dados['nome'];
$email = $dados['email'];
$cpf = $dados['cpf'];
$senha = $dados['senha'];

if (!$nome || !$email || !$cpf || !$senha) {
    echo json_encode(['success' => false, 'error' => 'Dados incompletos']);
    exit;
}

try {
    $stmt = $conn->prepare("INSERT INTO cliente (nome_cli, email_cli, cpf_cli, senha_cli) VALUES (:nome, :email, :cpf, :senha)");
    $stmt->execute([
        ':nome' => $nome,
        ':email' => $email,
        ':cpf' => $cpf,
        ':senha' => $senha,
    ]);

    session_regenerate_id(true);
    $_SESSION['usuario_cpf'] = $cpf;
    echo json_encode(['success' => true, 'nome' => $nome, 'cpf' => $cpf]);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>