<?php
$host = getenv('DB_HOST');
$port = getenv('DB_PORT') ?: '5432';
$dbname = getenv('DB_NAME');
$usuario = getenv('DB_USER');
$senha = getenv('DB_PASSWORD');
$endpoint = getenv('DB_ENDPOINT');

if (!$host || !$dbname || !$usuario || !$senha || !$endpoint) {
    http_response_code(500);
    die(json_encode(['erro' => 'Configuração do banco de dados incompleta.']));
}

$dsn = "pgsql:host={$host};port={$port};dbname={$dbname};sslmode=require;options='endpoint={$endpoint}'";

try {
    $conn = new PDO($dsn, $usuario, $senha, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    error_log('Erro de conexão com o banco: ' . $e->getMessage());
    die(json_encode(['erro' => 'Não foi possível conectar ao banco de dados.']));
}
