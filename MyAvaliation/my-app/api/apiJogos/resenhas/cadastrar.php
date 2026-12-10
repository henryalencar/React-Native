
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../config/conexao.php";
require_once __DIR__ . "/../config/autenticar.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

// Identifica o usuário pelo token
$usuario = autenticarUsuario($conexao);

// Recebe os dados
$dados = json_decode(file_get_contents("php://input"), true);

if (!is_array($dados)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Dados inválidos."
    ]);

    exit;
}

$conteudoId = trim((string) ($dados["conteudo_id"] ?? ""));
$tipoConteudo = strtolower(trim($dados["tipo_conteudo"] ?? ""));
$nota = filter_var($dados["nota"] ?? null, FILTER_VALIDATE_INT);
$comentario = trim($dados["comentario"] ?? "");

// Valida o tipo de conteúdo
$tiposPermitidos = ["filme", "serie", "anime", "jogo"];

if (
    $conteudoId === "" ||
    strlen($conteudoId) > 100 ||
    !in_array($tipoConteudo, $tiposPermitidos, true) ||
    $nota === false ||
    $nota < 1 ||
    $nota > 5 ||
    $comentario === "" ||
    mb_strlen($comentario) > 5000
) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um conteúdo válido, uma nota de 1 a 5 e um comentário de até 5000 caracteres."
    ]);

    exit;
}

try {

    $sql = "INSERT INTO resenhas
            (usuario_id, conteudo_id, tipo_conteudo, nota, comentario)
            VALUES
            (:usuario_id, :conteudo_id, :tipo_conteudo, :nota, :comentario)";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["id"],
        ":conteudo_id" => $conteudoId,
        ":tipo_conteudo" => $tipoConteudo,
        ":nota" => $nota,
        ":comentario" => $comentario
    ]);

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Resenha publicada com sucesso!",
        "id" => $conexao->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    if ($erro->getCode() === "23000") {
        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Você já publicou uma resenha para este conteúdo. Em breve poderá editá-la."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    error_log($erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao publicar resenha."
    ], JSON_UNESCAPED_UNICODE);
}
?>
