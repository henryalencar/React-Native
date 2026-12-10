
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../middlewares/autenticar.php";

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

$publicacaoId = $dados["publicacao_id"] ?? null;
$texto = trim($dados["texto"] ?? "");
$imagem = $dados["imagem"] ?? null;

if (empty($publicacaoId)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID da publicação."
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
        "mensagem" => "O texto deve ter no máximo 5000 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Buscar publicação
    $sql = "SELECT
                id,
                comunidade_id,
                usuario_id
            FROM publicacoes_comunidades
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $publicacaoId
    ]);

    $publicacao = $consulta->fetch();

    if (!$publicacao) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Publicação não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário é o autor
    if ((int) $publicacao["usuario_id"] !== (int) $usuario["id"]) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você só pode editar suas próprias publicações."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se ainda participa da comunidade
    $sql = "SELECT id
            FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $publicacao["comunidade_id"],
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consulta->fetch()) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você não participa mais desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Atualizar publicação
    $sql = "UPDATE publicacoes_comunidades
            SET texto = :texto,
                imagem = :imagem,
                atualizado_em = NOW()
            WHERE id = :id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":texto" => $texto,
        ":imagem" => $imagem,
        ":id" => $publicacaoId
    ]);

    // Buscar publicação atualizada
    $sql = "SELECT
                p.id,
                p.comunidade_id,
                p.usuario_id,
                p.texto,
                p.imagem,
                p.criado_em,
                p.atualizado_em,
                u.nome AS usuario_nome,
                u.foto AS usuario_foto
            FROM publicacoes_comunidades p
            INNER JOIN usuarios u
                ON u.id = p.usuario_id
            WHERE p.id = :id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $publicacaoId
    ]);

    $publicacaoAtualizada = $consulta->fetch();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Publicação atualizada com sucesso!",
        "publicacao" => $publicacaoAtualizada
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao editar publicação."
    ], JSON_UNESCAPED_UNICODE);

}

?>
