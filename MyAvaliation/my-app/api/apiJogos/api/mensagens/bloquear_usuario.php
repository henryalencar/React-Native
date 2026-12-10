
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

if (!is_array($dados)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Dados inválidos."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$bloqueadorId = (int) $usuario["id"];
$bloqueadoId = (int) ($dados["usuario_id"] ?? 0);

if ($bloqueadoId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID do usuário que deseja bloquear."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ($bloqueadorId === $bloqueadoId) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Você não pode bloquear a si mesmo."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se o usuário existe
    $sql = "SELECT id
            FROM usuarios
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $bloqueadoId
    ]);

    if (!$consulta->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se já existe um bloqueio
    $sql = "SELECT id
            FROM bloqueios_usuarios
            WHERE bloqueador_id = :bloqueador
            AND bloqueado_id = :bloqueado
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":bloqueador" => $bloqueadorId,
        ":bloqueado" => $bloqueadoId
    ]);

    if ($consulta->fetch(PDO::FETCH_ASSOC)) {
        echo json_encode([
            "sucesso" => true,
            "mensagem" => "Este usuário já está bloqueado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Registrar bloqueio
    $sql = "INSERT INTO bloqueios_usuarios
            (bloqueador_id, bloqueado_id)
            VALUES (:bloqueador, :bloqueado)";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":bloqueador" => $bloqueadorId,
        ":bloqueado" => $bloqueadoId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Usuário bloqueado com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao bloquear usuário."
    ], JSON_UNESCAPED_UNICODE);

}

?>
