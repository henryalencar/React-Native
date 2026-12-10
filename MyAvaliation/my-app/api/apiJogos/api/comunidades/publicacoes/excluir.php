
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);
$publicacaoId = $dados["publicacao_id"] ?? null;

if (!filter_var($publicacaoId, FILTER_VALIDATE_INT)) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma publicação válida."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {

    $conexao->beginTransaction();

    // Buscar publicação
    $sql = "SELECT id, usuario_id, comunidade_id
            FROM publicacoes_comunidades
            WHERE id = :id
            LIMIT 1
            FOR UPDATE";

    $consulta = $conexao->prepare($sql);
    $consulta->execute([
        ":id" => $publicacaoId
    ]);

    $publicacao = $consulta->fetch();

    if (!$publicacao) {
        $conexao->rollBack();

        http_response_code(404);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Publicação não encontrada."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Verificar se é o autor
    $ehAutor = (int) $publicacao["usuario_id"] === (int) $usuario["id"];

    // Verificar se é administrador
    $sqlAdmin = "SELECT id
                 FROM membros_comunidades
                 WHERE comunidade_id = :comunidade_id
                 AND usuario_id = :usuario_id
                 AND papel = 'administrador'
                 LIMIT 1";

    $consultaAdmin = $conexao->prepare($sqlAdmin);
    $consultaAdmin->execute([
        ":comunidade_id" => $publicacao["comunidade_id"],
        ":usuario_id" => $usuario["id"]
    ]);

    $ehAdministrador = (bool) $consultaAdmin->fetch();

    if (!$ehAutor && !$ehAdministrador) {
        $conexao->rollBack();

        http_response_code(403);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você não tem permissão para excluir esta publicação."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Excluir comentários
    $sqlComentarios = "DELETE FROM comentarios_comunidades
                       WHERE publicacao_id = :publicacao_id";

    $consultaComentarios = $conexao->prepare($sqlComentarios);
    $consultaComentarios->execute([
        ":publicacao_id" => $publicacaoId
    ]);

    // Excluir curtidas
    $sqlCurtidas = "DELETE FROM curtidas_comunidades
                    WHERE publicacao_id = :publicacao_id";

    $consultaCurtidas = $conexao->prepare($sqlCurtidas);
    $consultaCurtidas->execute([
        ":publicacao_id" => $publicacaoId
    ]);

    // Excluir publicação
    $sqlExcluir = "DELETE FROM publicacoes_comunidades
                   WHERE id = :id";

    $consultaExcluir = $conexao->prepare($sqlExcluir);
    $consultaExcluir->execute([
        ":id" => $publicacaoId
    ]);

    $conexao->commit();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Publicação excluída com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao excluir publicação."
    ], JSON_UNESCAPED_UNICODE);

}

?>
