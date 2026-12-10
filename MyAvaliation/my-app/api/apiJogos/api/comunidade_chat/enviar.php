
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);
$usuario_id = (int) $usuario["id"];

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);

$comunidade_id = isset($dados["comunidade_id"])
    ? (int) $dados["comunidade_id"]
    : 0;

$mensagem = isset($dados["mensagem"])
    ? trim($dados["mensagem"])
    : "";

if ($comunidade_id <= 0) {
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

if (mb_strlen($mensagem, "UTF-8") > 5000) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A mensagem não pode ultrapassar 5000 caracteres."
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
            "mensagem" => "Você precisa participar da comunidade para enviar mensagens."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Insere a mensagem.
    $sql = "
        INSERT INTO mensagens_comunidades
            (comunidade_id, usuario_id, mensagem)
        VALUES
            (:comunidade_id, :usuario_id, :mensagem)
    ";

    $stmt = $conexao->prepare($sql);

    $stmt->execute([
        ":comunidade_id" => $comunidade_id,
        ":usuario_id" => $usuario_id,
        ":mensagem" => $mensagem
    ]);

    $mensagem_id = $conexao->lastInsertId();

    // Busca a mensagem recém-criada.
    $sqlBusca = "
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
        WHERE m.id = :id
        LIMIT 1
    ";

    $stmtBusca = $conexao->prepare($sqlBusca);

    $stmtBusca->execute([
        ":id" => $mensagem_id
    ]);

    $mensagemCriada = $stmtBusca->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Mensagem enviada com sucesso.",
        "dados" => $mensagemCriada
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao enviar a mensagem.",
        "erro" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);

}
