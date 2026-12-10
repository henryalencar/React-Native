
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

$comunidadeId = $_GET["comunidade_id"] ?? null;
$status = $_GET["status"] ?? null;

if (empty($comunidadeId) || !filter_var($comunidadeId, FILTER_VALIDATE_INT)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um ID de comunidade válido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$statusPermitidos = [
    "pendente",
    "analisada",
    "resolvida",
    "rejeitada"
];

if ($status !== null && !in_array($status, $statusPermitidos, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Status de denúncia inválido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a comunidade existe
    $sql = "SELECT id
            FROM comunidades
            WHERE id = :comunidade_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    if (!$consulta->fetch()) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário é administrador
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

    if (!$membro || $membro["papel"] !== "administrador") {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o administrador pode visualizar as denúncias desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Buscar denúncias
    $sql = "SELECT
                d.id,
                d.publicacao_id,
                d.usuario_id AS denunciante_id,
                d.motivo,
                d.descricao,
                d.status,
                d.criado_em,
                d.atualizado_em,

                denunciante.nome AS denunciante_nome,
                denunciante.foto AS denunciante_foto,

                p.texto AS publicacao_texto,
                p.imagem AS publicacao_imagem,
                p.usuario_id AS autor_id,

                autor.nome AS autor_nome,
                autor.foto AS autor_foto

            FROM denuncias_comunidades d

            INNER JOIN publicacoes_comunidades p
                ON p.id = d.publicacao_id

            INNER JOIN usuarios denunciante
                ON denunciante.id = d.usuario_id

            INNER JOIN usuarios autor
                ON autor.id = p.usuario_id

            WHERE p.comunidade_id = :comunidade_id";

    $parametros = [
        ":comunidade_id" => $comunidadeId
    ];

    if ($status !== null) {
        $sql .= " AND d.status = :status";

        $parametros[":status"] = $status;
    }

    $sql .= " ORDER BY
                CASE
                    WHEN d.status = 'pendente' THEN 1
                    ELSE 2
                END,
                d.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute($parametros);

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
        "mensagem" => "Erro ao listar denúncias."
    ], JSON_UNESCAPED_UNICODE);

}

?>
