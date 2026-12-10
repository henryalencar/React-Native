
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

$id = isset($dados["id"]) ? (int) $dados["id"] : 0;
$mensagem = trim($dados["mensagem"] ?? "");

if ($id <= 0 || $mensagem === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe a mensagem corretamente."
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

    $consulta = $conexao->prepare("
        SELECT id, comunidade_id
        FROM mensagens_comunidades
        WHERE id = :id
        AND usuario_id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":id" => $id,
        ":usuario_id" => $usuario["id"]
    ]);

    $mensagemAtual = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$mensagemAtual) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Mensagem não encontrada ou você não tem permissão para editá-la."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $consulta = $conexao->prepare("
        UPDATE mensagens_comunidades
        SET mensagem = :mensagem
        WHERE id = :id
        AND usuario_id = :usuario_id
    ");

    $consulta->execute([
        ":mensagem" => $mensagem,
        ":id" => $id,
        ":usuario_id" => $usuario["id"]
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Mensagem atualizada com sucesso!",
        "dados" => [
            "id" => $id,
            "comunidade_id" => (int) $mensagemAtual["comunidade_id"],
            "usuario_id" => (int) $usuario["id"],
            "mensagem" => $mensagem
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao editar mensagem."
    ], JSON_UNESCAPED_UNICODE);

}

?>
