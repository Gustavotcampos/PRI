<?php
require_once __DIR__ . '/../config/database.php';
header('Content-Type: application/json; charset=utf-8');

$categoria = strtolower(trim($_GET['categoria'] ?? 'all'));
$categoriasPermitidas = [
    'informatica' => ['informatica', 'informática'],
    'moda' => ['moda'],
    'casa' => ['casa'],
    'musica' => ['musica', 'música']
];

try {
    if ($categoria === 'all') {
        $stmt = $conn->query('SELECT * FROM produto');
    } elseif (isset($categoriasPermitidas[$categoria])) {
        $valores = $categoriasPermitidas[$categoria];
        $placeholders = implode(', ', array_fill(0, count($valores), '?'));
        $stmt = $conn->prepare(
            "SELECT * FROM produto WHERE LOWER(categoria_prod) IN ($placeholders)"
        );
        $stmt->execute($valores);
    } else {
        http_response_code(400);
        echo json_encode(['erro' => 'Categoria inválida.']);
        exit;
    }

    echo json_encode($stmt->fetchAll());
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['erro' => 'Não foi possível consultar os produtos.']);
}