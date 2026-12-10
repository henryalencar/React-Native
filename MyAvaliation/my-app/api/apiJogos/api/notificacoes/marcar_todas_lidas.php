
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

try {

    $sql = "UPDATE notificacoes
            SET lida = 1
            WHERE usuario_id = :usuario_id
            AND lida = 0";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $quantidade = $consulta->rowCount();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Todas as notificações foram marcadas como lidas!",
        "quantidade_atualizada" => $quantidade
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao marcar notificações como lidas."
    ], JSON_UNESCAPED_UNICODE);

}

?>
