
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize GET."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$termo = trim($_GET["busca"] ?? "");

if (mb_strlen($termo, "UTF-8") < 2) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Digite pelo menos 2 caracteres para pesquisar."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $usuarioId = (int) $usuario["id"];

    $sql = "
        SELECT
            id,
            nome,
            foto
        FROM usuarios
        WHERE id != :usuario_id
        AND nome LIKE :busca
        ORDER BY nome ASC
        LIMIT 30
    ";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuarioId,
        ":busca" => "%" . $termo . "%"
    ]);

    $usuarios = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "total" => count($usuarios),
        "usuarios" => $usuarios
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao pesquisar usuários."
    ], JSON_UNESCAPED_UNICODE);

}

?>
