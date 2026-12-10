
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
$comentarioId = $dados["comentario_id"] ?? null;

if (!filter_var($comentarioId, FILTER_VALIDATE_INT)) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um comentário válido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {

    // Buscar comentário e comunidade da publicação
    $sql = "SELECT
                c.id,
                c.usuario_id,
                p.comunidade_id
            FROM comentarios_comunidades c
            INNER JOIN publicacoes_comunidades p
                ON p.id = c.publicacao_id
            WHERE c.id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);
    $consulta->execute([
        ":id" => $comentarioId
    ]);

    $comentario = $consulta->fetch();

    if (!$comentario) {
        http_response_code(404);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comentário não encontrado."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Verificar se é o autor ou administrador da comunidade
    $ehAutor = (int) $comentario["usuario_id"] === (int) $usuario["id"];

    $sqlAdmin = "SELECT id
                 FROM membros_comunidades
                 WHERE comunidade_id = :comunidade_id
                 AND usuario_id = :usuario_id
                 AND papel = 'administrador'
                 LIMIT 1";

    $consultaAdmin = $conexao->prepare($sqlAdmin);
    $consultaAdmin->execute([
        ":comunidade_id" => $comentario["comunidade_id"],
        ":usuario_id" => $usuario["id"]
    ]);

    $ehAdministrador = (bool) $consultaAdmin->fetch();

    if (!$ehAutor && !$ehAdministrador) {
        http_response_code(403);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você não tem permissão para excluir este comentário."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Excluir comentário
    $sqlExcluir = "DELETE FROM comentarios_comunidades
                   WHERE id = :id";

    $excluir = $conexao->prepare($sqlExcluir);
    $excluir->execute([
        ":id" => $comentarioId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Comentário excluído com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao excluir comentário."
    ], JSON_UNESCAPED_UNICODE);

}

?>
