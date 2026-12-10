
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

$comunidadeId = $dados["comunidade_id"] ?? null;
$texto = trim($dados["texto"] ?? "");
$imagem = $dados["imagem"] ?? null;

if (!filter_var($comunidadeId, FILTER_VALIDATE_INT)) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe uma comunidade válida."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($texto === "" && empty($imagem)) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A publicação precisa ter um texto ou uma imagem."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (strlen($texto) > 5000) {
    http_response_code(400);
    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O texto ultrapassou o limite de 5000 caracteres."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {

    // Verificar se a comunidade existe
    $sqlComunidade = "SELECT id
                      FROM comunidades
                      WHERE id = :id
                      LIMIT 1";

    $consultaComunidade = $conexao->prepare($sqlComunidade);
    $consultaComunidade->execute([
        ":id" => $comunidadeId
    ]);

    if (!$consultaComunidade->fetch()) {
        http_response_code(404);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Verificar se o usuário participa da comunidade
    $sqlMembro = "SELECT id
                  FROM membros_comunidades
                  WHERE comunidade_id = :comunidade_id
                  AND usuario_id = :usuario_id
                  LIMIT 1";

    $consultaMembro = $conexao->prepare($sqlMembro);
    $consultaMembro->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consultaMembro->fetch()) {
        http_response_code(403);
        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você precisa participar da comunidade para publicar."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Criar publicação
    $sql = "INSERT INTO publicacoes_comunidades
            (comunidade_id, usuario_id, texto, imagem)
            VALUES (:comunidade_id, :usuario_id, :texto, :imagem)";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"],
        ":texto" => $texto,
        ":imagem" => $imagem
    ]);

    $publicacaoId = $conexao->lastInsertId();

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Publicação criada com sucesso!",
        "publicacao" => [
            "id" => $publicacaoId,
            "comunidade_id" => $comunidadeId,
            "usuario_id" => $usuario["id"],
            "texto" => $texto,
            "imagem" => $imagem
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao criar publicação."
    ], JSON_UNESCAPED_UNICODE);

}

?>
