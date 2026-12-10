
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

$publicacaoId = filter_input(INPUT_GET, "publicacao_id", FILTER_VALIDATE_INT);

if (!$publicacaoId) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma publicação válida."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {

    // Verificar se a publicação existe
    $sqlPublicacao = "SELECT id, comunidade_id
                      FROM publicacoes_comunidades
                      WHERE id = :id
                      LIMIT 1";

    $consultaPublicacao = $conexao->prepare($sqlPublicacao);
    $consultaPublicacao->execute([
        ":id" => $publicacaoId
    ]);

    $publicacao = $consultaPublicacao->fetch();

    if (!$publicacao) {
        http_response_code(404);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Publicação não encontrada."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Verificar participação na comunidade
    $sqlMembro = "SELECT id
                  FROM membros_comunidades
                  WHERE comunidade_id = :comunidade_id
                  AND usuario_id = :usuario_id
                  LIMIT 1";

    $consultaMembro = $conexao->prepare($sqlMembro);
    $consultaMembro->execute([
        ":comunidade_id" => $publicacao["comunidade_id"],
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consultaMembro->fetch()) {
        http_response_code(403);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você precisa participar da comunidade para visualizar os comentários."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Buscar comentários
    $sql = "SELECT
                c.id,
                c.publicacao_id,
                c.usuario_id,
                c.comentario,
                c.criado_em,
                u.nome AS usuario_nome,
                u.foto AS usuario_foto
            FROM comentarios_comunidades c
            INNER JOIN usuarios u
                ON u.id = c.usuario_id
            WHERE c.publicacao_id = :publicacao_id
            ORDER BY c.criado_em ASC";

    $consulta = $conexao->prepare($sql);
    $consulta->execute([
        ":publicacao_id" => $publicacaoId
    ]);

    $comentarios = $consulta->fetchAll();

    echo json_encode([
        "sucesso" => true,
        "total" => count($comentarios),
        "comentarios" => $comentarios
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar comentários."
    ], JSON_UNESCAPED_UNICODE);

}

?>
