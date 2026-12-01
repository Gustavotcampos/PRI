<?php
require_once __DIR__ . '/../config/database.php';

$id = $_GET['id'];

header('Content-Type: application/json; charset=utf-8');

try {
    $stmt = $conn->prepare("SELECT * FROM produto WHERE cod_prod = :id");
    $stmt->execute([':id' => $id]);
    $linha = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$linha) {
        http_response_code(404);
        echo json_encode(['erro' => 'Produto não encontrado']);
        exit;
    }

    echo json_encode($linha);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['erro' => $e->getMessage()]);
}
?>