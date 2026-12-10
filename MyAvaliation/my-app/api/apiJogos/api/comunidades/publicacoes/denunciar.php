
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
$motivo = $dados["motivo"] ?? "";
$descricao = trim($dados["descricao"] ?? "");

$motivosPermitidos = [
    "spam",
    "assedio",
    "discurso_odio",
    "conteudo_inadequado",
    "informacao_falsa",
    "outro"
];

// Validar ID
if (empty($publicacaoId) || !filter_var($publicacaoId, FILTER_VALIDATE_INT)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um ID de publicação válido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// Validar motivo
if (!in_array($motivo, $motivosPermitidos, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Motivo da denúncia inválido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// Validar descrição
if (strlen($descricao) > 2000) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A descrição deve ter no máximo 2000 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se a publicação existe
    $sql = "SELECT id
            FROM publicacoes_comunidades
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $publicacaoId
    ]);

    if (!$consulta->fetch()) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Publicação não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Impedir denúncia duplicada pendente do mesmo usuário
    $sql = "SELECT id
            FROM denuncias_comunidades
            WHERE publicacao_id = :publicacao_id
            AND usuario_id = :usuario_id
            AND status = 'pendente'
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":publicacao_id" => $publicacaoId,
        ":usuario_id" => $usuario["id"]
    ]);

    if ($consulta->fetch()) {
        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você já denunciou esta publicação. Sua denúncia está pendente de análise."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Registrar denúncia
    $sql = "INSERT INTO denuncias_comunidades (
                publicacao_id,
                usuario_id,
                motivo,
                descricao
            ) VALUES (
                :publicacao_id,
                :usuario_id,
                :motivo,
                :descricao
            )";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":publicacao_id" => $publicacaoId,
        ":usuario_id" => $usuario["id"],
        ":motivo" => $motivo,
        ":descricao" => $descricao !== "" ? $descricao : null
    ]);

    $denunciaId = $conexao->lastInsertId();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Denúncia enviada com sucesso! Ela será analisada.",
        "denuncia" => [
            "id" => $denunciaId,
            "publicacao_id" => (int) $publicacaoId,
            "usuario_id" => (int) $usuario["id"],
            "motivo" => $motivo,
            "descricao" => $descricao,
            "status" => "pendente"
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao registrar denúncia."
    ], JSON_UNESCAPED_UNICODE);

}

?>
