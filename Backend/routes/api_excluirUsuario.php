<?php
session_start();
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Método não permitido.']);
    exit;
}

$cpf = trim($_SESSION['usuario_cpf'] ?? '');
if ($cpf === '') {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Faça login para excluir sua conta.']);
    exit;
}

require_once __DIR__ . '/../config/database.php';

try {
    $conn->beginTransaction();

    $removerItens = $conn->prepare(
        'DELETE FROM compra_produto
         WHERE id_compra IN (
             SELECT id_compra FROM compra WHERE cpf_cli = :cpf
         )'
    );
    $removerItens->execute([':cpf' => $cpf]);

    $removerCompras = $conn->prepare('DELETE FROM compra WHERE cpf_cli = :cpf');
    $removerCompras->execute([':cpf' => $cpf]);

    $removerCliente = $conn->prepare('DELETE FROM cliente WHERE cpf_cli = :cpf');
    $removerCliente->execute([':cpf' => $cpf]);

    if ($removerCliente->rowCount() === 0) {
        $conn->rollBack();
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Conta não encontrada.']);
        exit;
    }

    $conn->commit();
    unset($_SESSION['usuario_cpf']);
    session_regenerate_id(true);

    echo json_encode(['success' => true]);
} catch (PDOException $erro) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log('Erro ao excluir conta: ' . $erro->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Não foi possível excluir a conta.']);
}
