
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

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

$comunidadeId = (int) ($dados["comunidade_id"] ?? 0);
$mensagem = trim($dados["mensagem"] ?? "");

if ($comunidadeId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ($mensagem === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Digite uma mensagem."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($mensagem) > 5000) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A mensagem não pode ultrapassar 5000 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar comunidade.
    $consulta = $conexao->prepare("
        SELECT id
        FROM comunidades
        WHERE id = :comunidade_id
        LIMIT 1
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    if (!$consulta->fetch()) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar participação.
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

    if (!$consulta->fetch()) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você precisa ser membro desta comunidade para enviar mensagens."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Salvar mensagem normal.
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
            'usuario'
        )
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"],
        ":mensagem" => $mensagem
    ]);

    $mensagemId = $conexao->lastInsertId();

    // Buscar mensagem cadastrada.
    $consulta = $conexao->prepare("
        SELECT
            mc.id,
            mc.comunidade_id,
            mc.usuario_id,
            u.nome AS usuario_nome,
            u.foto AS usuario_foto,
            mc.mensagem,
            mc.tipo,
            mc.criado_em,
            mc.atualizado_em
        FROM mensagens_comunidades mc
        INNER JOIN usuarios u
            ON u.id = mc.usuario_id
        WHERE mc.id = :id
        LIMIT 1
    ");

    $consulta->execute([
        ":id" => $mensagemId
    ]);

    $mensagemSalva = $consulta->fetch(PDO::FETCH_ASSOC);

    if ($mensagemSalva) {
        $mensagemSalva["id"] = (int) $mensagemSalva["id"];
        $mensagemSalva["comunidade_id"] = (int) $mensagemSalva["comunidade_id"];
        $mensagemSalva["usuario_id"] = (int) $mensagemSalva["usuario_id"];
    }

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Mensagem enviada com sucesso!",
        "dados" => $mensagemSalva
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log("Erro ao enviar mensagem: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao enviar mensagem."
    ], JSON_UNESCAPED_UNICODE);

}

?>
