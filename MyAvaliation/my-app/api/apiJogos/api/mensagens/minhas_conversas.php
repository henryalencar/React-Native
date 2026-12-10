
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
            c.id AS conversa_id,

            u.id AS usuario_id,
            u.nome AS usuario_nome,
            u.foto AS usuario_foto,

            ultima.mensagem AS ultima_mensagem,
            ultima.remetente_id AS ultimo_remetente_id,
            ultima.criado_em AS ultima_mensagem_em,

            (
                SELECT COUNT(*)
                FROM mensagens_privadas mp
                WHERE mp.conversa_id = c.id
                AND mp.remetente_id != :usuario_contagem
                AND mp.lida_em IS NULL
            ) AS mensagens_nao_lidas,

            c.criado_em

        FROM conversas_privadas c

        INNER JOIN usuarios u
            ON u.id = CASE
                WHEN c.usuario1_id = :usuario_usuario1
                THEN c.usuario2_id
                ELSE c.usuario1_id
            END

        LEFT JOIN mensagens_privadas ultima
            ON ultima.id = (
                SELECT MAX(mp2.id)
                FROM mensagens_privadas mp2
                WHERE mp2.conversa_id = c.id
            )

        WHERE (
            (
                c.usuario1_id = :usuario_where1
                AND (
                    c.oculto_usuario1_em IS NULL
                    OR ultima.criado_em > c.oculto_usuario1_em
                )
            )
            OR
            (
                c.usuario2_id = :usuario_where2
                AND (
                    c.oculto_usuario2_em IS NULL
                    OR ultima.criado_em > c.oculto_usuario2_em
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

        ORDER BY
            COALESCE(ultima.criado_em, c.criado_em) DESC
    ";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_contagem" => $usuarioId,
        ":usuario_usuario1" => $usuarioId,
        ":usuario_where1" => $usuarioId,
        ":usuario_where2" => $usuarioId
    ]);

    $conversas = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "total" => count($conversas),
        "conversas" => $conversas
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar suas conversas."
    ], JSON_UNESCAPED_UNICODE);

}

?>
