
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

try {

    $usuarioId = (int) $usuario["id"];

    $sql = "
        SELECT
            u.id AS usuario_id,
            u.nome AS usuario_nome,
            u.foto AS usuario_foto,
            b.criado_em AS bloqueado_em

        FROM bloqueios_usuarios b

        INNER JOIN usuarios u
            ON u.id = b.bloqueado_id

        WHERE b.bloqueador_id = :usuario_id

        ORDER BY b.criado_em DESC
    ";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuarioId
    ]);

    $bloqueados = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "total" => count($bloqueados),
        "bloqueados" => $bloqueados
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar usuários bloqueados."
    ], JSON_UNESCAPED_UNICODE);

}

?>
