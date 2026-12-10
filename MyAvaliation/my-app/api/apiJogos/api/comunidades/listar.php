
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$usuario = autenticarUsuario($conexao);

try {

    $sql = "SELECT
                c.id,
                c.criador_id,
                c.nome,
                c.descricao,
                c.categoria,
                c.imagem,
                c.privada,
                c.criado_em,
                u.nome AS criador_nome,
                u.foto AS criador_foto,

                COUNT(DISTINCT m.usuario_id) AS total_membros,

                MAX(
                    CASE
                        WHEN m_usuario.usuario_id IS NOT NULL THEN 1
                        ELSE 0
                    END
                ) AS participando,

                MAX(
                    CASE
                        WHEN s.usuario_id IS NOT NULL
                        AND s.status = 'pendente' THEN 1
                        ELSE 0
                    END
                ) AS solicitacao_pendente

            FROM comunidades c

            INNER JOIN usuarios u
                ON u.id = c.criador_id

            LEFT JOIN membros_comunidades m
                ON m.comunidade_id = c.id

            LEFT JOIN membros_comunidades m_usuario
                ON m_usuario.comunidade_id = c.id
                AND m_usuario.usuario_id = :usuario_id

            LEFT JOIN solicitacoes_comunidades s
                ON s.comunidade_id = c.id
                AND s.usuario_id = :usuario_id_solicitacao

            WHERE
                c.privada = 0
                OR m_usuario.usuario_id IS NOT NULL
                OR s.status = 'pendente'

            GROUP BY
                c.id,
                c.criador_id,
                c.nome,
                c.descricao,
                c.categoria,
                c.imagem,
                c.privada,
                c.criado_em,
                u.nome,
                u.foto

            ORDER BY c.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"],
        ":usuario_id_solicitacao" => $usuario["id"]
    ]);

    $comunidades = $consulta->fetchAll();

    foreach ($comunidades as &$comunidade) {
        $comunidade["id"] = (int) $comunidade["id"];
        $comunidade["criador_id"] = (int) $comunidade["criador_id"];
        $comunidade["privada"] = (int) $comunidade["privada"];
        $comunidade["total_membros"] = (int) $comunidade["total_membros"];
        $comunidade["participando"] = (bool) $comunidade["participando"];
        $comunidade["solicitacao_pendente"] = (bool) $comunidade["solicitacao_pendente"];
    }

    unset($comunidade);

    http_response_code(200);

    echo json_encode([
        "sucesso" => true,
        "total" => count($comunidades),
        "comunidades" => $comunidades
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar comunidades."
    ], JSON_UNESCAPED_UNICODE);

}

?>
