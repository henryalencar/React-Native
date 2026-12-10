
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$comunidadeId = isset($_GET["comunidade_id"])
    ? (int) $_GET["comunidade_id"]
    : 0;

$pagina = max(1, (int) ($_GET["pagina"] ?? 1));
$limite = min(100, max(1, (int) ($_GET["limite"] ?? 30)));
$offset = ($pagina - 1) * $limite;

if ($comunidadeId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a comunidade existe.
    $consulta = $conexao->prepare("
        SELECT id
        FROM comunidades
        WHERE id = :id
        LIMIT 1
    ");

    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    if (!$consulta->fetch()) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário participa da comunidade.
    $consulta = $conexao->prepare("
        SELECT id
        FROM membros_comunidades
        WHERE comunidade_id = :comunidade_id
        AND usuario_id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consulta->fetch()) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você precisa ser membro desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Contar mensagens.
    $consulta = $conexao->prepare("
        SELECT COUNT(*)
        FROM mensagens_comunidades
        WHERE comunidade_id = :comunidade_id
    ");

    $consulta->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    $total = (int) $consulta->fetchColumn();

    // Buscar mensagens e avisos do sistema.
    $consulta = $conexao->prepare("
        SELECT
            mc.id,
            mc.comunidade_id,
            mc.usuario_id,
            u.nome AS usuario_nome,
            u.foto AS usuario_foto,
            mc.mensagem,
            mc.tipo,
            mc.criado_em,
            mc.atualizado_em
        FROM mensagens_comunidades mc
        INNER JOIN usuarios u
            ON u.id = mc.usuario_id
        WHERE mc.comunidade_id = :comunidade_id
        ORDER BY mc.criado_em DESC, mc.id DESC
        LIMIT :limite OFFSET :offset
    ");

    $consulta->bindValue(
        ":comunidade_id",
        $comunidadeId,
        PDO::PARAM_INT
    );

    $consulta->bindValue(
        ":limite",
        $limite,
        PDO::PARAM_INT
    );

    $consulta->bindValue(
        ":offset",
        $offset,
        PDO::PARAM_INT
    );

    $consulta->execute();

    $mensagens = $consulta->fetchAll(PDO::FETCH_ASSOC);

    // Normalizar os dados.
    foreach ($mensagens as &$mensagem) {
        $mensagem["id"] = (int) $mensagem["id"];
        $mensagem["comunidade_id"] = (int) $mensagem["comunidade_id"];
        $mensagem["usuario_id"] = (int) $mensagem["usuario_id"];

        $mensagem["tipo"] = $mensagem["tipo"] ?: "usuario";
    }

    unset($mensagem);

    echo json_encode([
        "sucesso" => true,
        "pagina" => $pagina,
        "limite" => $limite,
        "total" => $total,
        "total_paginas" => (int) ceil($total / $limite),
        "mensagens" => array_reverse($mensagens)
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log("Erro ao listar mensagens da comunidade: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar mensagens."
    ], JSON_UNESCAPED_UNICODE);

}

?>
