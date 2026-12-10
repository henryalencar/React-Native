
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$comunidadeId = filter_input(INPUT_GET, "comunidade_id", FILTER_VALIDATE_INT);

if (!$comunidadeId) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um ID de comunidade válido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {

    // Verificar se o usuário é administrador da comunidade
    $sqlAdmin = "SELECT papel
                 FROM membros_comunidades
                 WHERE comunidade_id = :comunidade_id
                 AND usuario_id = :usuario_id
                 LIMIT 1";

    $consultaAdmin = $conexao->prepare($sqlAdmin);
    $consultaAdmin->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $membro = $consultaAdmin->fetch();

    if (!$membro || $membro["papel"] !== "administrador") {
        http_response_code(403);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Apenas o administrador pode visualizar as solicitações."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Buscar solicitações pendentes
    $sql = "SELECT
                s.id,
                s.comunidade_id,
                s.usuario_id,
                s.mensagem,
                s.status,
                s.solicitada_em,
                u.nome AS usuario_nome,
                u.foto AS usuario_foto
            FROM solicitacoes_comunidades s
            INNER JOIN usuarios u
                ON u.id = s.usuario_id
            WHERE s.comunidade_id = :comunidade_id
            AND s.status = 'pendente'
            ORDER BY s.solicitada_em DESC";

    $consulta = $conexao->prepare($sql);
    $consulta->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    $solicitacoes = $consulta->fetchAll();

    echo json_encode([
        "sucesso" => true,
        "total" => count($solicitacoes),
        "solicitacoes" => $solicitacoes
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar as solicitações."
    ], JSON_UNESCAPED_UNICODE);

}

?>
