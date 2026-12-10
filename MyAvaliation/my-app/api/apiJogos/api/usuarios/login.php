
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);

$email = trim($dados["email"] ?? "");
$senha = $dados["senha"] ?? "";

if (empty($email) || empty($senha)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o e-mail e a senha."
    ]);

    exit;
}

try {

    // Busca o usuário pelo e-mail
    $sql = "SELECT id, nome, email, senha, foto
            FROM usuarios
            WHERE email = :email
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":email" => $email
    ]);

    $usuario = $consulta->fetch();

    // Verifica se o usuário existe e se a senha está correta
    if (!$usuario || !password_verify($senha, $usuario["senha"])) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "E-mail ou senha incorretos."
        ]);

        exit;
    }

    // Gera um token seguro
    $token = bin2hex(random_bytes(32));

    // Armazena somente o hash do token no banco
    $tokenHash = hash("sha256", $token);

    // Define a validade da sessão: 30 dias
    $expiracao = date(
        "Y-m-d H:i:s",
        strtotime("+30 days")
    );

    // Salva a sessão no banco
    $sqlSessao = "INSERT INTO sessoes
                  (usuario_id, token_hash, expiracao)
                  VALUES
                  (:usuario_id, :token_hash, :expiracao)";

    $consultaSessao = $conexao->prepare($sqlSessao);

    $consultaSessao->execute([
        ":usuario_id" => $usuario["id"],
        ":token_hash" => $tokenHash,
        ":expiracao" => $expiracao
    ]);

    // Remove a senha da resposta
    unset($usuario["senha"]);

    http_response_code(200);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Login realizado com sucesso!",
        "token" => $token,
        "usuario" => $usuario,
        "expiracao" => $expiracao
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao realizar login."
    ]);

}

?>
