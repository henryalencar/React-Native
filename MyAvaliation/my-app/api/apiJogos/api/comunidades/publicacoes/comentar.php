
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);

$publicacaoId = $dados["publicacao_id"] ?? null;
$comentario = trim($dados["comentario"] ?? "");

if (!filter_var($publicacaoId, FILTER_VALIDATE_INT)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma publicação válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ($comentario === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Digite um comentário."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($comentario) > 2000) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O comentário ultrapassou o limite de 2000 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a publicação existe
    $sqlPublicacao = "SELECT id, comunidade_id, usuario_id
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
            "mensagem" => "Você precisa participar da comunidade para comentar."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Inserir comentário
    $sql = "INSERT INTO comentarios_comunidades
            (publicacao_id, usuario_id, comentario)
            VALUES (:publicacao_id, :usuario_id, :comentario)";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":publicacao_id" => $publicacaoId,
        ":usuario_id" => $usuario["id"],
        ":comentario" => $comentario
    ]);

    $comentarioId = $conexao->lastInsertId();

    // Criar notificação para o autor da publicação
    // Não notificar quando o autor comenta na própria publicação
    if ((int) $publicacao["usuario_id"] !== (int) $usuario["id"]) {

        $sqlNotificacao = "INSERT INTO notificacoes (
                                usuario_id,
                                usuario_origem_id,
                                comunidade_id,
                                publicacao_id,
                                tipo,
                                mensagem
                            ) VALUES (
                                :usuario_id,
                                :usuario_origem_id,
                                :comunidade_id,
                                :publicacao_id,
                                'comentario',
                                :mensagem
                            )";

        $consultaNotificacao = $conexao->prepare($sqlNotificacao);

        $consultaNotificacao->execute([
            ":usuario_id" => $publicacao["usuario_id"],
            ":usuario_origem_id" => $usuario["id"],
            ":comunidade_id" => $publicacao["comunidade_id"],
            ":publicacao_id" => $publicacaoId,
            ":mensagem" => $usuario["nome"] . " comentou na sua publicação."
        ]);
    }

    // Retornar comentário criado
    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Comentário publicado com sucesso!",
        "comentario" => [
            "id" => $comentarioId,
            "publicacao_id" => $publicacaoId,
            "usuario_id" => $usuario["id"],
            "usuario_nome" => $usuario["nome"],
            "usuario_foto" => $usuario["foto"],
            "comentario" => $comentario
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao publicar comentário."
    ], JSON_UNESCAPED_UNICODE);

}

?>
