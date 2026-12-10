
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

$comunidadeId = filter_var(
    $_GET["comunidade_id"] ?? null,
    FILTER_VALIDATE_INT
);

if (!$comunidadeId || $comunidadeId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verifica se a comunidade existe e se o usuário é o criador.
    $sqlComunidade = "
        SELECT id, criador_id, nome
        FROM comunidades
        WHERE id = :comunidade_id
        LIMIT 1
    ";

    $consultaComunidade = $conexao->prepare($sqlComunidade);

    $consultaComunidade->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    $comunidade = $consultaComunidade->fetch(PDO::FETCH_ASSOC);

    if (!$comunidade) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Somente o criador pode visualizar e gerenciar os membros.
    if ((int) $comunidade["criador_id"] !== (int) $usuario["id"]) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o criador pode gerenciar os membros desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Busca os participantes da comunidade.
    $sqlMembros = "
        SELECT
            u.id AS usuario_id,
            u.nome,
            u.foto,
            m.papel
        FROM membros_comunidades m

        INNER JOIN usuarios u
            ON u.id = m.usuario_id

        WHERE m.comunidade_id = :comunidade_id

        ORDER BY
            CASE
                WHEN m.papel = 'administrador' THEN 0
                ELSE 1
            END,
            u.nome ASC
    ";

    $consultaMembros = $conexao->prepare($sqlMembros);

    $consultaMembros->execute([
        ":comunidade_id" => $comunidadeId
    ]);

    $membros = $consultaMembros->fetchAll(PDO::FETCH_ASSOC);

    foreach ($membros as &$membro) {
        $membro["usuario_id"] = (int) $membro["usuario_id"];
    }

    unset($membro);

    http_response_code(200);

    echo json_encode([
        "sucesso" => true,
        "comunidade" => [
            "id" => (int) $comunidade["id"],
            "nome" => $comunidade["nome"]
        ],
        "total" => count($membros),
        "membros" => $membros
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar os membros da comunidade."
    ], JSON_UNESCAPED_UNICODE);

}

?>
