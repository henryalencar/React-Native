
<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize POST."
    ]);

    exit;
}

require_once __DIR__ . "/../../config/conexao.php";

$dados = json_decode(file_get_contents("php://input"), true);

if (!is_array($dados)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Dados inválidos."
    ]);

    exit;
}

$nome = trim($dados["nome"] ?? "");
$email = strtolower(trim($dados["email"] ?? ""));
$senha = $dados["senha"] ?? "";

if ($nome === "" || $email === "" || $senha === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Preencha todos os campos."
    ]);

    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um e-mail válido."
    ]);

    exit;
}

if (strlen($senha) < 8) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A senha precisa ter pelo menos 8 caracteres."
    ]);

    exit;
}

try {

    $consulta = $conexao->prepare(
        "SELECT id FROM usuarios WHERE email = :email"
    );

    $consulta->execute([
        ":email" => $email
    ]);

    if ($consulta->fetch()) {
        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Este e-mail já está cadastrado."
        ]);

        exit;
    }

    $senhaCriptografada = password_hash(
        $senha,
        PASSWORD_DEFAULT
    );

    $consulta = $conexao->prepare(
        "INSERT INTO usuarios (nome, email, senha)
         VALUES (:nome, :email, :senha)"
    );

    $consulta->execute([
        ":nome" => $nome,
        ":email" => $email,
        ":senha" => $senhaCriptografada
    ]);

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Usuário cadastrado com sucesso!",
        "usuario" => [
            "id" => $conexao->lastInsertId(),
            "nome" => $nome,
            "email" => $email
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao cadastrar usuário."
    ], JSON_UNESCAPED_UNICODE);

}

?>
