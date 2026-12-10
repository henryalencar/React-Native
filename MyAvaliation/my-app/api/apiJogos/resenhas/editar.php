
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once "../config/conexao.php";
require_once "../config/autenticar.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

// VERIFICAR USUÁRIO LOGADO

$usuario = autenticarUsuario($conexao);

// RECEBER DADOS

$dados = json_decode(file_get_contents("php://input"), true);

$id = isset($dados["id"]) ? (int) $dados["id"] : 0;
$nota = isset($dados["nota"]) ? (int) $dados["nota"] : 0;
$comentario = trim($dados["comentario"] ?? "");

// VALIDAR DADOS

if ($id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "ID da resenha inválido."
    ]);

    exit;
}

if ($nota < 1 || $nota > 5) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A nota deve ser de 1 a 5 estrelas."
    ]);

    exit;
}

if ($comentario === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O comentário não pode ficar vazio."
    ]);

    exit;
}

if (mb_strlen($comentario) > 5000) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O comentário ultrapassou o limite de 5000 caracteres."
    ]);

    exit;
}

try {

    // VERIFICAR SE A RESENHA PERTENCE AO USUÁRIO

    $consulta = $conexao->prepare("
        SELECT id
        FROM resenhas
        WHERE id = :id
        AND usuario_id = :usuario_id
        LIMIT 1
    ");

    $consulta->execute([
        ":id" => $id,
        ":usuario_id" => $usuario["id"]
    ]);

    if (!$consulta->fetch()) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Resenha não encontrada ou você não tem permissão para editá-la."
        ]);

        exit;
    }

    // ATUALIZAR RESENHA

    $atualizar = $conexao->prepare("
        UPDATE resenhas
        SET nota = :nota,
            comentario = :comentario
        WHERE id = :id
        AND usuario_id = :usuario_id
    ");

    $atualizar->execute([
        ":nota" => $nota,
        ":comentario" => $comentario,
        ":id" => $id,
        ":usuario_id" => $usuario["id"]
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Resenha atualizada com sucesso!"
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao atualizar a resenha."
    ]);

}

?>
