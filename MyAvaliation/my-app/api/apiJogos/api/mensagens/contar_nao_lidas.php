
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
            COUNT(*) AS total_nao_lidas
        FROM mensagens_privadas m

        INNER JOIN conversas_privadas c
            ON c.id = m.conversa_id

        WHERE m.remetente_id != :remetente_id

        AND m.lida_em IS NULL

        AND (
            c.usuario1_id = :usuario1
            OR c.usuario2_id = :usuario2
        )

        AND (
            (
                c.usuario1_id = :usuario3
                AND (
                    c.oculto_usuario1_em IS NULL
                    OR m.criado_em > c.oculto_usuario1_em
                )
            )
            OR
            (
                c.usuario2_id = :usuario4
                AND (
                    c.oculto_usuario2_em IS NULL
                    OR m.criado_em > c.oculto_usuario2_em
                )
            )
        )

        AND NOT EXISTS (
            SELECT 1
            FROM bloqueios_usuarios b
            WHERE (
                b.bloqueador_id = c.usuario1_id
                AND b.bloqueado_id = c.usuario2_id
            )
            OR (
                b.bloqueador_id = c.usuario2_id
                AND b.bloqueado_id = c.usuario1_id
            )
        )
    ";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":remetente_id" => $usuarioId,
        ":usuario1" => $usuarioId,
        ":usuario2" => $usuarioId,
        ":usuario3" => $usuarioId,
        ":usuario4" => $usuarioId
    ]);

    $resultado = $consulta->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "total_nao_lidas" => (int) $resultado["total_nao_lidas"]
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao contar mensagens não lidas."
    ], JSON_UNESCAPED_UNICODE);

}

?>
