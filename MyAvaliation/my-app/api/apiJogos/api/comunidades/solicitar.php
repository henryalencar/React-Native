
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$usuario = autenticarUsuario($conexao);

$dados = json_decode(file_get_contents("php://input"), true);

$comunidadeId = filter_var(
    $dados["comunidade_id"] ?? null,
    FILTER_VALIDATE_INT
);

$mensagem = trim($dados["mensagem"] ?? "");

if (!$comunidadeId || $comunidadeId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($mensagem) > 300) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A mensagem deve ter no máximo 300 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $conexao->beginTransaction();

    // Verificar se a comunidade existe
    $sql = "SELECT id, nome, privada
            FROM comunidades
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    $comunidade = $consulta->fetch();

    if (!$comunidade) {
        $conexao->rollBack();

        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    if ((int) $comunidade["privada"] !== 1) {
        $conexao->rollBack();

        http_response_code(400);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Esta comunidade é pública. Você pode entrar diretamente."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se já é membro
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

    if ($consultaMembro->fetch()) {
        $conexao->rollBack();

        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você já participa desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar solicitação anterior
    $sqlSolicitacao = "SELECT id, status
                       FROM solicitacoes_comunidades
                       WHERE comunidade_id = :comunidade_id
                       AND usuario_id = :usuario_id
                       LIMIT 1";

    $consultaSolicitacao = $conexao->prepare($sqlSolicitacao);

    $consultaSolicitacao->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $solicitacao = $consultaSolicitacao->fetch();

    if ($solicitacao && $solicitacao["status"] === "pendente") {
        $conexao->rollBack();

        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você já possui uma solicitação pendente."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    if ($solicitacao) {

        // Atualizar solicitação recusada anteriormente
        $sqlAtualizar = "UPDATE solicitacoes_comunidades
                         SET status = 'pendente',
                             mensagem = :mensagem,
                             solicitada_em = CURRENT_TIMESTAMP,
                             respondida_em = NULL
                         WHERE id = :id";

        $consultaAtualizar = $conexao->prepare($sqlAtualizar);

        $consultaAtualizar->execute([
            ":mensagem" => $mensagem !== "" ? $mensagem : null,
            ":id" => $solicitacao["id"]
        ]);

    } else {

        // Criar nova solicitação
        $sqlCriar = "INSERT INTO solicitacoes_comunidades
                     (comunidade_id, usuario_id, mensagem)
                     VALUES
                     (:comunidade_id, :usuario_id, :mensagem)";

        $consultaCriar = $conexao->prepare($sqlCriar);

        $consultaCriar->execute([
            ":comunidade_id" => $comunidadeId,
            ":usuario_id" => $usuario["id"],
            ":mensagem" => $mensagem !== "" ? $mensagem : null
        ]);

    }

    // Buscar administradores da comunidade
    $sqlAdmins = "SELECT usuario_id
                  FROM membros_comunidades
                  WHERE comunidade_id = :comunidade_id
                  AND papel = 'administrador'
                  AND usuario_id != :usuario_id";

    $consultaAdmins = $conexao->prepare($sqlAdmins);

    $consultaAdmins->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $administradores = $consultaAdmins->fetchAll();

    // Preparar notificação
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
                            'solicitacao_recebida',
                            :mensagem
                        )";

    $consultaNotificacao = $conexao->prepare($sqlNotificacao);

    // Notificar cada administrador
    foreach ($administradores as $administrador) {

        $consultaNotificacao->execute([
            ":usuario_id" => $administrador["usuario_id"],
            ":usuario_origem_id" => $usuario["id"],
            ":comunidade_id" => $comunidadeId,
            ":mensagem" => $usuario["nome"] .
                " solicitou entrar na comunidade " .
                $comunidade["nome"] . "."
        ]);

    }

    // Confirmar solicitação e notificações
    $conexao->commit();

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Solicitação de entrada enviada com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao solicitar entrada na comunidade."
    ], JSON_UNESCAPED_UNICODE);

}

?>
