
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize POST."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);

$comunidadeId = $dados["comunidade_id"] ?? null;
$usuarioId = $dados["usuario_id"] ?? null;

if (empty($comunidadeId) || empty($usuarioId)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID da comunidade e o ID do usuário."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ((int) $usuarioId === (int) $usuario["id"]) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Você não pode remover a si mesmo. Utilize a opção de sair da comunidade."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a comunidade existe
    $sql = "SELECT id FROM comunidades WHERE id = :id LIMIT 1";

    $consulta = $conexao->prepare($sql);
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

    // Verificar se quem está fazendo a solicitação é administrador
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

    $administrador = $consulta->fetch();

    if (!$administrador || $administrador["papel"] !== "administrador") {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o administrador pode remover membros."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário pertence à comunidade
    $sql = "SELECT papel
            FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuarioId
    ]);

    $membro = $consulta->fetch();

    if (!$membro) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Este usuário não participa da comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    if ($membro["papel"] === "administrador") {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não é permitido remover o administrador da comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Remover membro
    $sql = "DELETE FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuarioId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Membro removido da comunidade com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao remover membro."
    ], JSON_UNESCAPED_UNICODE);

}

?>
