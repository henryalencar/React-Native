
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

    $sql = "SELECT
                c.id,
                c.criador_id,
                c.nome,
                c.descricao,
                c.categoria,
                c.imagem,
                c.privada,
                c.criado_em,
                c.atualizado_em,

                m.papel AS usuario_papel,
                m.entrou_em,

                (
                    SELECT COUNT(*)
                    FROM membros_comunidades mc
                    WHERE mc.comunidade_id = c.id
                ) AS total_membros,

                (
                    SELECT COUNT(*)
                    FROM publicacoes_comunidades p
                    WHERE p.comunidade_id = c.id
                ) AS total_publicacoes

            FROM membros_comunidades m

            INNER JOIN comunidades c
                ON c.id = m.comunidade_id

            WHERE m.usuario_id = :usuario_id

            ORDER BY m.entrou_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $comunidades = $consulta->fetchAll();

    foreach ($comunidades as &$comunidade) {
        $comunidade["privada"] = (int) $comunidade["privada"];
        $comunidade["total_membros"] = (int) $comunidade["total_membros"];
        $comunidade["total_publicacoes"] = (int) $comunidade["total_publicacoes"];
    }

    unset($comunidade);

    echo json_encode([
        "sucesso" => true,
        "total" => count($comunidades),
        "comunidades" => $comunidades
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar suas comunidades."
    ], JSON_UNESCAPED_UNICODE);

}

?>
