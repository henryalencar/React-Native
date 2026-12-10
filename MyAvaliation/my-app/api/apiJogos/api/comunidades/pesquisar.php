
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

$termo = trim($_GET["termo"] ?? "");
$categoria = trim($_GET["categoria"] ?? "");

$categoriasPermitidas = [
    "filmes",
    "series",
    "animes",
    "jogos",
    "geral"
];

if ($categoria !== "" && !in_array($categoria, $categoriasPermitidas, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Categoria inválida."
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

                u.nome AS criador_nome,
                u.foto AS criador_foto,

                (
                    SELECT COUNT(*)
                    FROM membros_comunidades mc
                    WHERE mc.comunidade_id = c.id
                ) AS total_membros,

                (
                    SELECT COUNT(*)
                    FROM publicacoes_comunidades p
                    WHERE p.comunidade_id = c.id
                ) AS total_publicacoes,

                (
                    SELECT mc.papel
                    FROM membros_comunidades mc
                    WHERE mc.comunidade_id = c.id
                    AND mc.usuario_id = :usuario_membro
                    LIMIT 1
                ) AS usuario_papel,

                (
                    SELECT sc.status
                    FROM solicitacoes_comunidades sc
                    WHERE sc.comunidade_id = c.id
                    AND sc.usuario_id = :usuario_solicitacao
                    AND sc.status = 'pendente'
                    LIMIT 1
                ) AS solicitacao_status

            FROM comunidades c

            INNER JOIN usuarios u
                ON u.id = c.criador_id

            WHERE
                (
                    c.privada = 0

                    OR EXISTS (
                        SELECT 1
                        FROM membros_comunidades mc
                        WHERE mc.comunidade_id = c.id
                        AND mc.usuario_id = :usuario_privado
                    )
                )

                AND (
                    :termo_vazio = ''
                    OR c.nome LIKE :termo_nome
                    OR c.descricao LIKE :termo_descricao
                )

                AND (
                    :categoria_vazia = ''
                    OR c.categoria = :categoria
                )

            ORDER BY c.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_membro" => $usuario["id"],
        ":usuario_solicitacao" => $usuario["id"],
        ":usuario_privado" => $usuario["id"],
        ":termo_vazio" => $termo,
        ":termo_nome" => "%" . $termo . "%",
        ":termo_descricao" => "%" . $termo . "%",
        ":categoria_vazia" => $categoria,
        ":categoria" => $categoria
    ]);

    $comunidades = $consulta->fetchAll();

    foreach ($comunidades as &$comunidade) {
        $comunidade["privada"] = (int) $comunidade["privada"];
        $comunidade["total_membros"] = (int) $comunidade["total_membros"];
        $comunidade["total_publicacoes"] = (int) $comunidade["total_publicacoes"];

        $comunidade["usuario_participa"] =
            $comunidade["usuario_papel"] !== null;

        $comunidade["solicitacao_pendente"] =
            $comunidade["solicitacao_status"] === "pendente";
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
        "mensagem" => "Erro ao pesquisar comunidades."
    ], JSON_UNESCAPED_UNICODE);

}

?>
