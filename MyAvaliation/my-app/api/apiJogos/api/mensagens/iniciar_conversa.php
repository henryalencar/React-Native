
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

$usuario1Id = (int) $usuario["id"];
$usuario2Id = (int) ($dados["usuario_id"] ?? 0);

if ($usuario2Id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID do usuário."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ($usuario1Id === $usuario2Id) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Você não pode conversar consigo mesmo."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se o outro usuário existe
    $sql = $conexao->prepare("
        SELECT id
        FROM usuarios
        WHERE id = ?
        LIMIT 1
    ");

    $sql->execute([$usuario2Id]);

    if (!$sql->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar bloqueio em qualquer direção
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
        ":usuario1" => $usuario1Id,
        ":usuario2" => $usuario2Id
    ]);

    if ($sql->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não é possível iniciar uma conversa entre esses usuários."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Organizar IDs
    $menorId = min($usuario1Id, $usuario2Id);
    $maiorId = max($usuario1Id, $usuario2Id);

    // Procurar conversa existente
    $sql = $conexao->prepare("
        SELECT id, usuario1_id, usuario2_id, criado_em
        FROM conversas_privadas
        WHERE usuario1_id = ?
        AND usuario2_id = ?
        LIMIT 1
    ");

    $sql->execute([$menorId, $maiorId]);

    $conversa = $sql->fetch(PDO::FETCH_ASSOC);

    if (!$conversa) {

        $sql = $conexao->prepare("
            INSERT INTO conversas_privadas
            (usuario1_id, usuario2_id)
            VALUES (?, ?)
        ");

        $sql->execute([$menorId, $maiorId]);

        $conversaId = (int) $conexao->lastInsertId();

        $sql = $conexao->prepare("
            SELECT id, usuario1_id, usuario2_id, criado_em
            FROM conversas_privadas
            WHERE id = ?
            LIMIT 1
        ");

        $sql->execute([$conversaId]);

        $conversa = $sql->fetch(PDO::FETCH_ASSOC);

    } else {

        // Reexibir conversa anteriormente ocultada pelo usuário
        if ($usuario1Id === (int) $conversa["usuario1_id"]) {
            $coluna = "oculto_usuario1_em";
        } else {
            $coluna = "oculto_usuario2_em";
        }

        $sql = $conexao->prepare("
            UPDATE conversas_privadas
            SET $coluna = NULL
            WHERE id = ?
        ");

        $sql->execute([$conversa["id"]]);
    }

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Conversa encontrada com sucesso.",
        "conversa" => $conversa
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao iniciar conversa."
    ], JSON_UNESCAPED_UNICODE);

}

?>
