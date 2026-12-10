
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

    // Verificar se a comunidade existe
    $sqlComunidade = "SELECT id, privada
                      FROM comunidades
                      WHERE id = :id
                      LIMIT 1";

    $consultaComunidade = $conexao->prepare($sqlComunidade);
    $consultaComunidade->execute([
        ":id" => $comunidadeId
    ]);

    $comunidade = $consultaComunidade->fetch();

    if (!$comunidade) {
        http_response_code(404);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Verificar participação
    $sqlMembro = "SELECT id
                  FROM membros_comunidades
                  WHERE comunidade_id = :comunidade_id
                  AND usuario_id = :usuario_id
                  LIMIT 1";

    $consultaMembro = $conexao->prepare($sqlMembro);
    $consultaMembro->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consultaMembro->fetch()) {
        http_response_code(403);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você precisa participar da comunidade para visualizar as publicações."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Buscar publicações
    $sql = "SELECT
                p.id,
                p.comunidade_id,
                p.usuario_id,
                p.texto,
                p.imagem,
                p.criado_em,
                u.nome AS usuario_nome,
                u.foto AS usuario_foto,
                (SELECT COUNT(*)
                 FROM curtidas_comunidades c
                 WHERE c.publicacao_id = p.id) AS total_curtidas,
                (SELECT COUNT(*)
                 FROM comentarios_comunidades co
                 WHERE co.publicacao_id = p.id) AS total_comentarios,
                EXISTS (
                    SELECT 1
                    FROM curtidas_comunidades c2
                    WHERE c2.publicacao_id = p.id
                    AND c2.usuario_id = :usuario_curtida
                ) AS usuario_curtiu
            FROM publicacoes_comunidades p
            INNER JOIN usuarios u
                ON u.id = p.usuario_id
            WHERE p.comunidade_id = :comunidade_id
            ORDER BY p.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_curtida" => $usuario["id"],
        ":comunidade_id" => $comunidadeId
    ]);

    $publicacoes = $consulta->fetchAll();

    echo json_encode([
        "sucesso" => true,
        "total" => count($publicacoes),
        "publicacoes" => $publicacoes
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar publicações."
    ], JSON_UNESCAPED_UNICODE);

}

?>
