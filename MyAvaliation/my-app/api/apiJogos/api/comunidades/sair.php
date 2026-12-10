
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

if (!$comunidadeId || $comunidadeId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se o usuário participa da comunidade.
    $consulta = $conexao->prepare("
        SELECT id, papel
        FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $membro = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$membro) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você não participa desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Impedir que o administrador saia sem transferir a administração.
    if ($membro["papel"] === "administrador") {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "O administrador não pode sair da comunidade. Transfira a administração primeiro."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Buscar nome do usuário.
    $consulta = $conexao->prepare("
        SELECT nome
        FROM usuarios
        WHERE id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $dadosUsuario = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$dadosUsuario) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $nomeUsuario = $dadosUsuario["nome"];

    $conexao->beginTransaction();

    // Registrar aviso antes de remover a participação.
    $mensagemSistema = $nomeUsuario . " saiu da comunidade.";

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

    // Remover participação.
    $consulta = $conexao->prepare("
        DELETE FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    // Remover eventual solicitação antiga.
    $consulta = $conexao->prepare("
        DELETE FROM solicitacoes_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $conexao->commit();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Você saiu da comunidade com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log("Erro ao sair da comunidade: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao sair da comunidade."
    ], JSON_UNESCAPED_UNICODE);

}

?>
