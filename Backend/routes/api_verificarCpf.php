<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

$dados = json_decode(file_get_contents('php://input'), true);
$cpf = $dados['cpf'] ?? null;

if (empty($cpf)) {
    echo json_encode(['error' => 'CPF não fornecido']);
    exit;
}

try {
    $stmt = $conn->prepare("SELECT * FROM cliente WHERE cpf_cli = :cpf");
    $stmt->execute([':cpf' => $cpf]);
    $usuario = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode(['exists' => (bool) $usuario]);
} catch (PDOException $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
?>