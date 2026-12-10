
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
$inicio = ($pagina - 1) * $limite;

try {

    // Contar notificações
    $sql = "SELECT COUNT(*) AS total
            FROM notificacoes
            WHERE usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $total = (int) $consulta->fetch()["total"];

    // Contar notificações não lidas
    $sql = "SELECT COUNT(*) AS nao_lidas
            FROM notificacoes
            WHERE usuario_id = :usuario_id
            AND lida = 0";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $naoLidas = (int) $consulta->fetch()["nao_lidas"];

    // Buscar notificações
    $sql = "SELECT
                n.id,
                n.usuario_id,
                n.usuario_origem_id,
                n.comunidade_id,
                n.publicacao_id,
                n.denuncia_id,
                n.tipo,
                n.mensagem,
                n.lida,
                n.criado_em,

                origem.nome AS usuario_origem_nome,
                origem.foto AS usuario_origem_foto,

                c.nome AS comunidade_nome

            FROM notificacoes n

            LEFT JOIN usuarios origem
                ON origem.id = n.usuario_origem_id

            LEFT JOIN comunidades c
                ON c.id = n.comunidade_id

            WHERE n.usuario_id = :usuario_id

            ORDER BY n.criado_em DESC

            LIMIT :limite OFFSET :inicio";

    $consulta = $conexao->prepare($sql);

    $consulta->bindValue(
        ":usuario_id",
        $usuario["id"],
        PDO::PARAM_INT
    );

    $consulta->bindValue(
        ":limite",
        $limite,
        PDO::PARAM_INT
    );

    $consulta->bindValue(
        ":inicio",
        $inicio,
        PDO::PARAM_INT
    );

    $consulta->execute();

    $notificacoes = $consulta->fetchAll();

    echo json_encode([
        "sucesso" => true,
        "pagina" => $pagina,
        "limite" => $limite,
        "total" => $total,
        "total_paginas" => (int) ceil($total / $limite),
        "nao_lidas" => $naoLidas,
        "notificacoes" => $notificacoes
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar notificações."
    ], JSON_UNESCAPED_UNICODE);

}

?>
