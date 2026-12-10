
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

// Paginação
$pagina = max(1, (int) ($_GET["pagina"] ?? 1));
$limite = 10;
$offset = ($pagina - 1) * $limite;

try {

    // Buscar total de publicações das comunidades do usuário
    $sql = "SELECT COUNT(*)
            FROM publicacoes_comunidades p
            INNER JOIN membros_comunidades m
                ON m.comunidade_id = p.comunidade_id
            WHERE m.usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $total = (int) $consulta->fetchColumn();

    // Buscar publicações
    $sql = "SELECT
                p.id,
                p.comunidade_id,
                p.usuario_id,
                p.texto,
                p.imagem,
                p.criado_em,
                p.atualizado_em,

                u.nome AS usuario_nome,
                u.foto AS usuario_foto,

                c.nome AS comunidade_nome,
                c.imagem AS comunidade_imagem,

                (
                    SELECT COUNT(*)
                    FROM curtidas_comunidades curtidas
                    WHERE curtidas.publicacao_id = p.id
                ) AS total_curtidas,

                (
                    SELECT COUNT(*)
                    FROM comentarios_comunidades comentarios
                    WHERE comentarios.publicacao_id = p.id
                ) AS total_comentarios,

                (
                    SELECT COUNT(*)
                    FROM curtidas_comunidades curtidas_usuario
                    WHERE curtidas_usuario.publicacao_id = p.id
                    AND curtidas_usuario.usuario_id = :usuario_curtida
                ) AS usuario_curtiu

            FROM publicacoes_comunidades p

            INNER JOIN usuarios u
                ON u.id = p.usuario_id

            INNER JOIN comunidades c
                ON c.id = p.comunidade_id

            INNER JOIN membros_comunidades m
                ON m.comunidade_id = p.comunidade_id

            WHERE m.usuario_id = :usuario_id

            ORDER BY p.criado_em DESC

            LIMIT :limite OFFSET :offset";

    $consulta = $conexao->prepare($sql);

    $consulta->bindValue(":usuario_curtida", $usuario["id"], PDO::PARAM_INT);
    $consulta->bindValue(":usuario_id", $usuario["id"], PDO::PARAM_INT);
    $consulta->bindValue(":limite", $limite, PDO::PARAM_INT);
    $consulta->bindValue(":offset", $offset, PDO::PARAM_INT);

    $consulta->execute();

    $publicacoes = $consulta->fetchAll();

    foreach ($publicacoes as &$publicacao) {
        $publicacao["total_curtidas"] = (int) $publicacao["total_curtidas"];
        $publicacao["total_comentarios"] = (int) $publicacao["total_comentarios"];
        $publicacao["usuario_curtiu"] =
            (int) $publicacao["usuario_curtiu"] > 0;
    }

    unset($publicacao);

    echo json_encode([
        "sucesso" => true,
        "pagina" => $pagina,
        "limite" => $limite,
        "total" => $total,
        "total_paginas" => (int) ceil($total / $limite),
        "publicacoes" => $publicacoes
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao carregar o feed de comunidades."
    ], JSON_UNESCAPED_UNICODE);

}

?>
