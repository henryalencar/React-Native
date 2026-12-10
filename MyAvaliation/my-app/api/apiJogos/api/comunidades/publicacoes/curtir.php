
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

if (!filter_var($publicacaoId, FILTER_VALIDATE_INT)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma publicação válida."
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

    // Verificar se o usuário participa da comunidade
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
            "mensagem" => "Você precisa participar da comunidade para curtir publicações."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se já existe uma curtida
    $sqlCurtida = "SELECT id
                   FROM curtidas_comunidades
                   WHERE publicacao_id = :publicacao_id
                   AND usuario_id = :usuario_id
                   LIMIT 1";

    $consultaCurtida = $conexao->prepare($sqlCurtida);

    $consultaCurtida->execute([
        ":publicacao_id" => $publicacaoId,
        ":usuario_id" => $usuario["id"]
    ]);

    $curtida = $consultaCurtida->fetch();

    if ($curtida) {

        // Remover curtida
        $sql = "DELETE FROM curtidas_comunidades
                WHERE publicacao_id = :publicacao_id
                AND usuario_id = :usuario_id";

        $consulta = $conexao->prepare($sql);

        $consulta->execute([
            ":publicacao_id" => $publicacaoId,
            ":usuario_id" => $usuario["id"]
        ]);

        $curtiu = false;
        $mensagem = "Curtida removida com sucesso!";

    } else {

        // Adicionar curtida
        $sql = "INSERT INTO curtidas_comunidades
                (publicacao_id, usuario_id)
                VALUES (:publicacao_id, :usuario_id)";

        $consulta = $conexao->prepare($sql);

        $consulta->execute([
            ":publicacao_id" => $publicacaoId,
            ":usuario_id" => $usuario["id"]
        ]);

        $curtiu = true;
        $mensagem = "Publicação curtida com sucesso!";

        // Criar notificação para o autor da publicação
        // Não notificar quando o próprio autor curtir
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
                                    'curtida',
                                    :mensagem
                                )";

            $consultaNotificacao = $conexao->prepare($sqlNotificacao);

            $consultaNotificacao->execute([
                ":usuario_id" => $publicacao["usuario_id"],
                ":usuario_origem_id" => $usuario["id"],
                ":comunidade_id" => $publicacao["comunidade_id"],
                ":publicacao_id" => $publicacaoId,
                ":mensagem" => $usuario["nome"] . " curtiu sua publicação."
            ]);
        }
    }

    // Buscar total atualizado
    $sqlTotal = "SELECT COUNT(*)
                 FROM curtidas_comunidades
                 WHERE publicacao_id = :publicacao_id";

    $consultaTotal = $conexao->prepare($sqlTotal);

    $consultaTotal->execute([
        ":publicacao_id" => $publicacaoId
    ]);

    $totalCurtidas = (int) $consultaTotal->fetchColumn();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => $mensagem,
        "curtiu" => $curtiu,
        "total_curtidas" => $totalCurtidas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao processar a curtida."
    ], JSON_UNESCAPED_UNICODE);

}

?>
