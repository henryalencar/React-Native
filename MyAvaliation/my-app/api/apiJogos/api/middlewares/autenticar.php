
<?php

require_once __DIR__ . "/../../config/conexao.php";

function autenticarUsuario($conexao)
{
    // Recebe o token enviado pelo aplicativo
    $cabecalho = getallheaders();

    $autorizacao = $cabecalho["Authorization"]
        ?? $cabecalho["authorization"]
        ?? "";

    if (empty($autorizacao)) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Token de autenticação não informado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Remove o prefixo Bearer
    $token = preg_replace(
        '/^Bearer\s+/i',
        '',
        trim($autorizacao)
    );

    if (empty($token)) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Token inválido."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Gera o hash do token recebido
    $tokenHash = hash("sha256", $token);

    // Procura uma sessão válida
    $sql = "SELECT usuarios.id, usuarios.nome, usuarios.email, usuarios.foto
            FROM sessoes
            INNER JOIN usuarios
                ON usuarios.id = sessoes.usuario_id
            WHERE sessoes.token_hash = :token_hash
            AND sessoes.expiracao > NOW()
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":token_hash" => $tokenHash
    ]);

    $usuario = $consulta->fetch();

    if (!$usuario) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Sessão inválida ou expirada. Faça login novamente."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    return $usuario;
}

?>
