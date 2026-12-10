
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize POST."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);

$notificacaoId = $dados["notificacao_id"] ?? null;

if (empty($notificacaoId) || !filter_var($notificacaoId, FILTER_VALIDATE_INT)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um ID de notificação válido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a notificação pertence ao usuário
    $sql = "SELECT id, lida
            FROM notificacoes
            WHERE id = :id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $notificacaoId,
        ":usuario_id" => $usuario["id"]
    ]);

    $notificacao = $consulta->fetch();

    if (!$notificacao) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Notificação não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    if ((int) $notificacao["lida"] === 1) {
        echo json_encode([
            "sucesso" => true,
            "mensagem" => "Esta notificação já foi lida."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Marcar como lida
    $sql = "UPDATE notificacoes
            SET lida = 1
            WHERE id = :id
            AND usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $notificacaoId,
        ":usuario_id" => $usuario["id"]
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Notificação marcada como lida!",
        "notificacao_id" => (int) $notificacaoId,
        "lida" => true
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao atualizar notificação."
    ], JSON_UNESCAPED_UNICODE);

}

?>
