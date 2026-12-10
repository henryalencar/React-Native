
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../middlewares/autenticar.php";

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
                d.id,
                d.publicacao_id,
                d.motivo,
                d.descricao,
                d.status,
                d.criado_em,
                d.atualizado_em,

                p.texto AS publicacao_texto,
                p.imagem AS publicacao_imagem,

                c.id AS comunidade_id,
                c.nome AS comunidade_nome,
                c.imagem AS comunidade_imagem

            FROM denuncias_comunidades d

            INNER JOIN publicacoes_comunidades p
                ON p.id = d.publicacao_id

            INNER JOIN comunidades c
                ON c.id = p.comunidade_id

            WHERE d.usuario_id = :usuario_id

            ORDER BY d.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $denuncias = $consulta->fetchAll();

    echo json_encode([
        "sucesso" => true,
        "total" => count($denuncias),
        "denuncias" => $denuncias
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao consultar suas denúncias."
    ], JSON_UNESCAPED_UNICODE);

}

?>
