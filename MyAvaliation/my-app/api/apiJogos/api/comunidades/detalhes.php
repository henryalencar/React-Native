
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

$comunidadeId = $_GET["comunidade_id"] ?? null;

if (empty($comunidadeId)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID da comunidade."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Buscar informações da comunidade
    $sql = "SELECT
                c.*,
                u.nome AS criador_nome,
                u.foto AS criador_foto,

                (
                    SELECT COUNT(*)
                    FROM membros_comunidades m
                    WHERE m.comunidade_id = c.id
                ) AS total_membros,

                (
                    SELECT COUNT(*)
                    FROM publicacoes_comunidades p
                    WHERE p.comunidade_id = c.id
                ) AS total_publicacoes

            FROM comunidades c

            INNER JOIN usuarios u
                ON u.id = c.criador_id

            WHERE c.id = :comunidade_id

            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    $comunidade = $consulta->fetch();

    if (!$comunidade) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário participa da comunidade
    $sql = "SELECT papel
            FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $membro = $consulta->fetch();

    // Verificar se existe solicitação pendente
    $sql = "SELECT status
            FROM solicitacoes_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            AND status = 'pendente'
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $solicitacao = $consulta->fetch();

    // Impedir acesso aos detalhes de comunidades privadas
    // para quem não participa e não possui solicitação pendente.
    if (
        (int) $comunidade["privada"] === 1 &&
        !$membro &&
        !$solicitacao
    ) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você não tem permissão para visualizar esta comunidade privada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Preparar informações adicionais
    $comunidade["total_membros"] = (int) $comunidade["total_membros"];
    $comunidade["total_publicacoes"] = (int) $comunidade["total_publicacoes"];
    $comunidade["privada"] = (int) $comunidade["privada"];

    $comunidade["usuario_participa"] = $membro ? true : false;
    $comunidade["usuario_papel"] = $membro["papel"] ?? null;

    $comunidade["solicitacao_pendente"] = $solicitacao ? true : false;

    echo json_encode([
        "sucesso" => true,
        "comunidade" => $comunidade
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar detalhes da comunidade."
    ], JSON_UNESCAPED_UNICODE);

}

?>
