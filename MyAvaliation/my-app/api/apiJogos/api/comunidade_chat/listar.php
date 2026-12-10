
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);
$usuario_id = (int) $usuario["id"];

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$comunidade_id = filter_input(INPUT_GET, "comunidade_id", FILTER_VALIDATE_INT);

if (!$comunidade_id || $comunidade_id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verifica se o usuário participa da comunidade.
    $sqlMembro = "
        SELECT usuario_id
        FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
          AND usuario_id = :usuario_id
        LIMIT 1
    ";

    $stmtMembro = $conexao->prepare($sqlMembro);

    $stmtMembro->execute([
        ":comunidade_id" => $comunidade_id,
        ":usuario_id" => $usuario_id
    ]);

    if (!$stmtMembro->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você precisa participar da comunidade para acessar o chat."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Busca as mensagens e os dados dos autores.
    $sql = "
        SELECT
            m.id,
            m.comunidade_id,
            m.usuario_id,
            m.mensagem,
            m.criado_em,
            m.atualizado_em,
            u.nome AS usuario_nome,
            u.foto AS usuario_foto
        FROM mensagens_comunidades m
        INNER JOIN usuarios u
            ON u.id = m.usuario_id
        WHERE m.comunidade_id = :comunidade_id
        ORDER BY m.criado_em ASC, m.id ASC
    ";

    $stmt = $conexao->prepare($sql);

    $stmt->execute([
        ":comunidade_id" => $comunidade_id
    ]);

    $mensagens = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "total" => count($mensagens),
        "mensagens" => $mensagens
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao carregar as mensagens.",
        "erro" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);

}
