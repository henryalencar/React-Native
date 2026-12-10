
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

$solicitacaoId = $dados["solicitacao_id"] ?? null;
$acao = $dados["acao"] ?? "";

if (
    !filter_var($solicitacaoId, FILTER_VALIDATE_INT) ||
    !in_array($acao, ["aceitar", "recusar"], true)
) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma solicitação válida e uma ação: aceitar ou recusar."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $conexao->beginTransaction();

    // Buscar a solicitação e o nome da comunidade
    $sql = "SELECT
                s.id,
                s.comunidade_id,
                s.usuario_id,
                s.status,
                c.nome AS comunidade_nome
            FROM solicitacoes_comunidades s
            INNER JOIN comunidades c
                ON c.id = s.comunidade_id
            WHERE s.id = :id
            LIMIT 1
            FOR UPDATE";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $solicitacaoId
    ]);

    $solicitacao = $consulta->fetch();

    if (!$solicitacao) {
        $conexao->rollBack();

        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Solicitação não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    if ($solicitacao["status"] !== "pendente") {
        $conexao->rollBack();

        http_response_code(400);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Esta solicitação já foi respondida."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário autenticado é administrador
    $sqlAdmin = "SELECT id
                 FROM membros_comunidades
                 WHERE comunidade_id = :comunidade_id
                 AND usuario_id = :usuario_id
                 AND papel = 'administrador'
                 LIMIT 1";

    $consultaAdmin = $conexao->prepare($sqlAdmin);

    $consultaAdmin->execute([
        ":comunidade_id" => $solicitacao["comunidade_id"],
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consultaAdmin->fetch()) {
        $conexao->rollBack();

        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Apenas o administrador pode responder às solicitações."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    if ($acao === "aceitar") {

        // Verificar se já é membro
        $sqlMembro = "SELECT id
                      FROM membros_comunidades
                      WHERE comunidade_id = :comunidade_id
                      AND usuario_id = :usuario_id
                      LIMIT 1";

        $consultaMembro = $conexao->prepare($sqlMembro);

        $consultaMembro->execute([
            ":comunidade_id" => $solicitacao["comunidade_id"],
            ":usuario_id" => $solicitacao["usuario_id"]
        ]);

        if (!$consultaMembro->fetch()) {

            // Adicionar usuário à comunidade
            $sqlInserir = "INSERT INTO membros_comunidades
                           (comunidade_id, usuario_id, papel)
                           VALUES (:comunidade_id, :usuario_id, 'membro')";

            $inserir = $conexao->prepare($sqlInserir);

            $inserir->execute([
                ":comunidade_id" => $solicitacao["comunidade_id"],
                ":usuario_id" => $solicitacao["usuario_id"]
            ]);
        }

        $novoStatus = "aceita";

        $mensagem = "Solicitação aprovada! O usuário agora participa da comunidade.";

        $mensagemNotificacao = "Sua solicitação para participar da comunidade " .
                               $solicitacao["comunidade_nome"] .
                               " foi aceita!";

        $tipoNotificacao = "solicitacao_aceita";

    } else {

        $novoStatus = "recusada";

        $mensagem = "Solicitação recusada com sucesso.";

        $mensagemNotificacao = "Sua solicitação para participar da comunidade " .
                               $solicitacao["comunidade_nome"] .
                               " foi recusada.";

        $tipoNotificacao = "solicitacao_recusada";

    }

    // Atualizar solicitação
    $sqlAtualizar = "UPDATE solicitacoes_comunidades
                     SET status = :status,
                         respondida_em = NOW()
                     WHERE id = :id";

    $atualizar = $conexao->prepare($sqlAtualizar);

    $atualizar->execute([
        ":status" => $novoStatus,
        ":id" => $solicitacaoId
    ]);

    // Criar notificação para quem solicitou entrada
    $sqlNotificacao = "INSERT INTO notificacoes (
                            usuario_id,
                            usuario_origem_id,
                            comunidade_id,
                            tipo,
                            mensagem
                        ) VALUES (
                            :usuario_id,
                            :usuario_origem_id,
                            :comunidade_id,
                            :tipo,
                            :mensagem
                        )";

    $consultaNotificacao = $conexao->prepare($sqlNotificacao);

    $consultaNotificacao->execute([
        ":usuario_id" => $solicitacao["usuario_id"],
        ":usuario_origem_id" => $usuario["id"],
        ":comunidade_id" => $solicitacao["comunidade_id"],
        ":tipo" => $tipoNotificacao,
        ":mensagem" => $mensagemNotificacao
    ]);

    // Confirmar todas as operações
    $conexao->commit();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => $mensagem,
        "solicitacao" => [
            "id" => $solicitacaoId,
            "status" => $novoStatus
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao responder à solicitação."
    ], JSON_UNESCAPED_UNICODE);

}

?>
