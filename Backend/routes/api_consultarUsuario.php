<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

$cpf = $_GET['cpf'] ?? null;

if (!$cpf) {
    echo json_encode(['success' => false, 'error' => 'CPF não informado']);
    exit;
}

try {
    $stmt = $conn->prepare("SELECT * FROM cliente WHERE cpf_cli = :cpf");
    $stmt->execute([':cpf' => $cpf]);
    $usuario = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($usuario) {
        echo json_encode([
            'success' => true,
            'nome' => $usuario['nome_cli'],
            'email' => $usuario['email_cli'],
            'cpf' => $usuario['cpf_cli'],
            'rua' => $usuario['rua_cli'],
            'bairro' => $usuario['bairro_cli'],
            'cidade' => $usuario['cidade_cli'],
            'cep' => $usuario['cep_cli']
        ]);
    } else {
        echo json_encode(['success' => false]);
    }
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>