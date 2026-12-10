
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

$notificacao_id = isset($dados["notificacao_id"])
    ? (int) $dados["notificacao_id"]
    : 0;

if ($notificacao_id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID da notificação."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $sql = "DELETE FROM notificacoes
            WHERE id = :notificacao_id
            AND usuario_id = :usuario_id";

    $stmt = $conexao->prepare($sql);

    $stmt->execute([
        ":notificacao_id" => $notificacao_id,
        ":usuario_id" => $usuario["id"]
    ]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Notificação não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Notificação excluída com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao excluir a notificação."
    ], JSON_UNESCAPED_UNICODE);

}
