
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

    // Verificar se a comunidade existe.
    $consulta = $conexao->prepare("
        SELECT id, privada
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

    // Comunidades privadas precisam de solicitação.
    if ((int) $comunidade["privada"] === 1) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Esta comunidade é privada. Solicite entrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se já participa.
    $consulta = $conexao->prepare("
        SELECT id
        FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    if ($consulta->fetch()) {
        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você já participa desta comunidade."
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

    // Adicionar usuário como membro.
    $consulta = $conexao->prepare("
        INSERT INTO membros_comunidades (
            comunidade_id,
            usuario_id,
            papel
        ) VALUES (
            :comunidade_id,
            :usuario_id,
            'membro'
        )
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    // Criar aviso automático no chat.
    $mensagemSistema = $nomeUsuario . " entrou na comunidade.";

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

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Você entrou na comunidade com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log("Erro ao entrar na comunidade: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao entrar na comunidade."
    ], JSON_UNESCAPED_UNICODE);

}

?>
