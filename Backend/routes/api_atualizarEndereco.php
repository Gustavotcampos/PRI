<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

$dados = json_decode(file_get_contents('php://input'), true);
$rua = $dados['rua'];
$bairro = $dados['bairro'];
$cidade = $dados['cidade'];
$cep = $dados['cep'];
$cpf = $dados['cpf'];

if (!$rua || !$bairro || !$cidade || !$cep || !$cpf) {
    echo json_encode(['success' => false, 'error' => 'Dados incompletos']);
    exit;
}

try {
    $stmt = $conn->prepare("UPDATE cliente SET rua_cli = :rua, bairro_cli = :bairro, cidade_cli = :cidade, cep_cli = :cep WHERE cpf_cli = :cpf");
    $stmt->execute([
        ':rua' => $rua,
        ':bairro' => $bairro,
        ':cidade' => $cidade,
        ':cep' => $cep,
        ':cpf' => $cpf,
    ]);

    echo json_encode(['success' => true]);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>