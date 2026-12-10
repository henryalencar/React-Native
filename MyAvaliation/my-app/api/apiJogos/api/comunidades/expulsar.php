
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

$usuarioAlvoId = filter_var(
    $dados["usuario_id"] ?? null,
    FILTER_VALIDATE_INT
);

if (
    !$comunidadeId ||
    $comunidadeId <= 0 ||
    !$usuarioAlvoId ||
    $usuarioAlvoId <= 0
) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe os dados corretamente."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ((int) $usuario["id"] === $usuarioAlvoId) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Você não pode expulsar a si mesmo."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a comunidade existe e obter seu criador.
    $consulta = $conexao->prepare("
        SELECT id, criador_id
        FROM comunidades
        WHERE id = :id
        LIMIT 1
    ");

    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    $comunidade = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$comunidade) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Somente o criador pode expulsar membros.
    if ((int) $comunidade["criador_id"] !== (int) $usuario["id"]) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o criador pode expulsar membros."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário alvo participa da comunidade.
    $consulta = $conexao->prepare("
        SELECT id, papel
        FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuarioAlvoId
    ]);

    $membro = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$membro) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Este usuário não participa da comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Impedir a expulsão de administradores.
    if ($membro["papel"] === "administrador") {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não é possível expulsar um administrador."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Buscar nome do membro que será removido.
    $consulta = $conexao->prepare("
        SELECT nome
        FROM usuarios
        WHERE id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":usuario_id" => $usuarioAlvoId
    ]);

    $usuarioAlvo = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$usuarioAlvo) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $nomeUsuario = $usuarioAlvo["nome"];

    $conexao->beginTransaction();

    // Remover membro da comunidade.
    $consulta = $conexao->prepare("
        DELETE FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuarioAlvoId
    ]);

    // Remover eventual solicitação pendente.
    $consulta = $conexao->prepare("
        DELETE FROM solicitacoes_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuarioAlvoId
    ]);

    // Criar aviso automático no chat.
    $mensagemSistema = $nomeUsuario . " foi removido da comunidade.";

    // O usuario_id identifica quem realizou a ação.
    // O texto informa quem foi removido.
    $consulta = $conexao->prepare("
        INSERT INTO mensagens_comunidades (
            comunidade_id,
            usuario_id,
            mensagem,
            tipo
        ) VALUES (
            :comunidade_id,
            :usuario_id,
            :mensagem,
            'sistema'
        )
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"],
        ":mensagem" => $mensagemSistema
    ]);

    $conexao->commit();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Membro removido da comunidade com sucesso."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log("Erro ao expulsar membro: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao remover membro da comunidade."
    ], JSON_UNESCAPED_UNICODE);

}

?>
