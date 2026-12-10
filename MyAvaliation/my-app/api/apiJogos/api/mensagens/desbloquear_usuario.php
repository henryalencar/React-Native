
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

$usuarioId = (int) $usuario["id"];
$bloqueadoId = (int) ($dados["usuario_id"] ?? 0);

if ($bloqueadoId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID do usuário."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $sql = "DELETE FROM bloqueios_usuarios
            WHERE bloqueador_id = :bloqueador
            AND bloqueado_id = :bloqueado";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":bloqueador" => $usuarioId,
        ":bloqueado" => $bloqueadoId
    ]);

    if ($consulta->rowCount() === 0) {
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Este usuário não está bloqueado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Usuário desbloqueado com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao desbloquear usuário."
    ], JSON_UNESCAPED_UNICODE);

}

?>
