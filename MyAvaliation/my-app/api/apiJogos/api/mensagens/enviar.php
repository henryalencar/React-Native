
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

if (!is_array($dados)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Dados inválidos."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$conversaId = (int) ($dados["conversa_id"] ?? 0);
$mensagem = trim($dados["mensagem"] ?? "");

if ($conversaId <= 0 || $mensagem === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe a conversa e a mensagem."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($mensagem, "UTF-8") > 5000) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A mensagem deve ter no máximo 5000 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $usuarioId = (int) $usuario["id"];

    // Verificar participação na conversa
    $sql = $conexao->prepare("
        SELECT id, usuario1_id, usuario2_id
        FROM conversas_privadas
        WHERE id = :conversa
        AND (
            usuario1_id = :usuario1
            OR usuario2_id = :usuario2
        )
        LIMIT 1
    ");

    $sql->execute([
        ":conversa" => $conversaId,
        ":usuario1" => $usuarioId,
        ":usuario2" => $usuarioId
    ]);

    $conversa = $sql->fetch(PDO::FETCH_ASSOC);

    if (!$conversa) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Conversa não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Identificar o outro participante
    $outroUsuarioId = (
        (int) $conversa["usuario1_id"] === $usuarioId
    )
        ? (int) $conversa["usuario2_id"]
        : (int) $conversa["usuario1_id"];

    // Verificar bloqueios em qualquer direção
    $sql = $conexao->prepare("
        SELECT id
        FROM bloqueios_usuarios
        WHERE
            (bloqueador_id = :usuario1 AND bloqueado_id = :usuario2)
            OR
            (bloqueador_id = :usuario2 AND bloqueado_id = :usuario1)
        LIMIT 1
    ");

    $sql->execute([
        ":usuario1" => $usuarioId,
        ":usuario2" => $outroUsuarioId
    ]);

    if ($sql->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não é possível enviar mensagens para este usuário."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Salvar mensagem
    $sql = $conexao->prepare("
        INSERT INTO mensagens_privadas
        (conversa_id, remetente_id, mensagem)
        VALUES (?, ?, ?)
    ");

    $sql->execute([
        $conversaId,
        $usuarioId,
        $mensagem
    ]);

    $mensagemId = (int) $conexao->lastInsertId();

    // Se o destinatário havia ocultado a conversa,
    // a nova mensagem fará a conversa reaparecer.
    $sql = $conexao->prepare("
        UPDATE conversas_privadas
        SET oculto_usuario1_em = CASE
                WHEN usuario1_id = ? THEN NULL
                ELSE oculto_usuario1_em
            END,
            oculto_usuario2_em = CASE
                WHEN usuario2_id = ? THEN NULL
                ELSE oculto_usuario2_em
            END
        WHERE id = ?
    ");

    $sql->execute([
        $outroUsuarioId,
        $outroUsuarioId,
        $conversaId
    ]);

    // Buscar mensagem cadastrada
    $sql = $conexao->prepare("
        SELECT
            id,
            conversa_id,
            remetente_id,
            mensagem,
            lida_em,
            criado_em
        FROM mensagens_privadas
        WHERE id = ?
        LIMIT 1
    ");

    $sql->execute([$mensagemId]);

    $mensagemSalva = $sql->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Mensagem enviada com sucesso!",
        "dados" => $mensagemSalva
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao enviar mensagem."
    ], JSON_UNESCAPED_UNICODE);

}

?>
