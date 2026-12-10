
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

if ($id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma mensagem válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $consulta = $conexao->prepare("
        SELECT
            mc.id,
            mc.comunidade_id,
            mc.usuario_id,
            membro.papel
        FROM mensagens_comunidades mc
        LEFT JOIN membros_comunidades membro
            ON membro.comunidade_id = mc.comunidade_id
            AND membro.usuario_id = :usuario_id
        WHERE mc.id = :id
        LIMIT 1
    ");

    $consulta->execute([
        ":usuario_id" => $usuario["id"],
        ":id" => $id
    ]);

    $mensagem = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$mensagem) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Mensagem não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $ehAutor = (int) $mensagem["usuario_id"] === (int) $usuario["id"];

    $ehModerador = in_array(
        $mensagem["papel"],
        ["administrador", "moderador"],
        true
    );

    if (!$ehAutor && !$ehModerador) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você não tem permissão para excluir esta mensagem."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $consulta = $conexao->prepare("
        DELETE FROM mensagens_comunidades
        WHERE id = :id
    ");

    $consulta->execute([
        ":id" => $id
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Mensagem excluída com sucesso."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao excluir mensagem."
    ], JSON_UNESCAPED_UNICODE);

}

?>
