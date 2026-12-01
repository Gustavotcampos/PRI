<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

$dados = json_decode(file_get_contents('php://input'), true);
$cpf = $dados['cpf'];
$nome = $dados['nome'];
$email = $dados['email'];

if (!$cpf || !$nome || !$email) {
    echo json_encode(['success' => false, 'error' => 'Dados incompletos']);
    exit;
}

try {
    $stmt = $conn->prepare("UPDATE cliente SET nome_cli = :nome, email_cli = :email WHERE cpf_cli = :cpf");
    $stmt->execute([
        ':nome' => $nome,
        ':email' => $email,
        ':cpf' => $cpf,
    ]);

    echo json_encode(['success' => true]);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>