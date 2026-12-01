<?php
require_once __DIR__ . '/../config/database.php';
session_start();
header('Content-Type: application/json; charset=utf-8');

$_SESSION['carrinho'] ??= [];

$dados = json_decode(file_get_contents('php://input'), true) ?? [];
$acao = $dados['acao'] ?? $_POST['acao'] ?? $_GET['acao'] ?? '';
$idProduto = (int) ($dados['id_produto'] ?? $_POST['id_produto'] ?? $_GET['id_produto'] ?? 0);

function responder($dados, $status = 200)
{
    http_response_code($status);
    echo json_encode($dados);
    exit;
}

switch ($acao) {
    case 'listar':
        responder(['success' => true, 'carrinho' => $_SESSION['carrinho']]);

    case 'adicionar':
        if ($idProduto > 0) $_SESSION['carrinho'][] = $idProduto;
        responder(['success' => true, 'carrinho' => $_SESSION['carrinho']]);

    case 'remover':
        $indice = array_search($idProduto, $_SESSION['carrinho']);
        if ($indice !== false) array_splice($_SESSION['carrinho'], $indice, 1);
        responder(['success' => true, 'carrinho' => $_SESSION['carrinho']]);

    case 'remover_produto':
        $_SESSION['carrinho'] = array_values(array_filter(
            $_SESSION['carrinho'],
            fn($id) => (int) $id !== $idProduto
        ));
        responder(['success' => true, 'carrinho' => $_SESSION['carrinho']]);

    case 'limpar':
        $_SESSION['carrinho'] = [];
        responder(['success' => true, 'carrinho' => []]);

    case 'historico':
        $cpf = $_SESSION['usuario_cpf'] ?? '';
        if (!$cpf) {
            responder(['success' => false, 'error' => 'Faça login para consultar suas compras.'], 401);
        }

        $consulta = $conn->prepare(
            'SELECT c.id_compra, c.data_compra, c.valor_total,
                    cp.cod_prod, cp.quantidade, p.nome_prod
             FROM compra c
             LEFT JOIN compra_produto cp ON cp.id_compra = c.id_compra
             LEFT JOIN produto p ON p.cod_prod = cp.cod_prod
             WHERE c.cpf_cli = :cpf
             ORDER BY c.data_compra DESC, c.id_compra DESC, cp.cod_prod'
        );
        $consulta->execute([':cpf' => $cpf]);

        $compras = [];
        foreach ($consulta->fetchAll() as $linha) {
            $idCompra = (int) $linha['id_compra'];
            if (!isset($compras[$idCompra])) {
                $dataCompra = new DateTimeImmutable(
                    $linha['data_compra'],
                    new DateTimeZone('UTC')
                );
                $compras[$idCompra] = [
                    'id_compra' => $idCompra,
                    'data_compra' => $dataCompra
                        ->setTimezone(new DateTimeZone('UTC'))
                        ->format(DATE_ATOM),
                    'valor_total' => (float) $linha['valor_total'],
                    'itens' => []
                ];
            }

            if ($linha['cod_prod'] !== null) {
                $compras[$idCompra]['itens'][] = [
                    'nome' => $linha['nome_prod'] ?? 'Produto indisponível',
                    'quantidade' => (int) $linha['quantidade']
                ];
            }
        }

        responder(['success' => true, 'compras' => array_values($compras)]);

    case 'sair':
        unset($_SESSION['usuario_cpf']);
        responder(['success' => true]);

    case 'finalizar':
        $cpf = trim($_SESSION['usuario_cpf'] ?? '');
        if (!$cpf) {
            responder(['success' => false, 'error' => 'Sua sessão expirou. Faça login novamente.'], 401);
        }

        // Support both session cart (legacy) and items from request body (frontend localStorage)
        $itensRecebidos = $dados['itens'] ?? null;
        if ($itensRecebidos && is_array($itensRecebidos) && count($itensRecebidos) > 0) {
            // Frontend sends full objects: [{id, nome, preco, imagem, quantidade}, ...]
            $itens = [];
            foreach ($itensRecebidos as $item) {
                $id = (int)($item['id'] ?? 0);
                $qtd = (int)($item['quantidade'] ?? 1);
                if ($id > 0) $itens[$id] = ($itens[$id] ?? 0) + $qtd;
            }
        } else {
            $itens = array_count_values(array_map('intval', $_SESSION['carrinho']));
        }
        if (!$itens || !$cpf) {
            responder(['success' => false, 'error' => 'Carrinho vazio ou CPF não informado.'], 400);
        }

        try {
            $conn->beginTransaction();

            $inserirCompra = $conn->prepare(
                'INSERT INTO compra (cpf_cli, data_compra, valor_total) VALUES (:cpf, NOW(), 0)'
            );
            $inserirCompra->execute([':cpf' => $cpf]);
            $idCompra = (int) $conn->lastInsertId();
            $total = 0;

            $buscarProduto = $conn->prepare('SELECT preco_prod FROM produto WHERE cod_prod = :id');
            $inserirItem = $conn->prepare(
                'INSERT INTO compra_produto (id_compra, cod_prod, quantidade, preco_unitario) VALUES (:compra, :produto, :quantidade, :preco)'
            );

            foreach ($itens as $id => $quantidade) {
                $buscarProduto->execute([':id' => $id]);
                $produto = $buscarProduto->fetch();
                if (!$produto) throw new Exception("Produto $id não encontrado.");

                $preco = (float) $produto['preco_prod'];
                $total += $preco * $quantidade;
                $inserirItem->execute([
                    ':compra' => $idCompra,
                    ':produto' => $id,
                    ':quantidade' => $quantidade,
                    ':preco' => $preco
                ]);
            }

            $atualizarCompra = $conn->prepare('UPDATE compra SET valor_total = :total WHERE id_compra = :id');
            $atualizarCompra->execute([':total' => $total, ':id' => $idCompra]);
            $conn->commit();

            $compra = [
                'id_compra' => $idCompra,
                'cpf_cli' => $cpf,
                'valor_total' => $total,
                'itens' => $itens,
                'data_compra' => date('Y-m-d H:i:s')
            ];
            $_SESSION['carrinho'] = [];

            responder(['success' => true, 'compra' => $compra, 'carrinho' => []]);
        } catch (Exception $erro) {
            if ($conn->inTransaction()) $conn->rollBack();
            responder(['success' => false, 'error' => $erro->getMessage()], 500);
        }

    default:
        responder(['success' => false, 'error' => 'Ação inválida.'], 400);
}
