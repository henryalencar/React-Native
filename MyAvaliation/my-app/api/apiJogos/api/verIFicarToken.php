
<?php

function verificarToken($conexao) { 

    // Recebe o token enviado pelo aplicativo
    $cabecalho = getallheaders();

    $autorizacao = $cabecalho["Authorization"]
        ?? $cabecalho["authorization"]
        ?? "";

    // Verifica se o token foi enviado
    if (empty($autorizacao)) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Token não informado."
        ]);

        exit;
    }

    // Remove o prefixo Bearer
    if (stripos($autorizacao, "Bearer ") !== 0) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Formato de token inválido."
        ]);

        exit;
    }

    $token = trim(substr($autorizacao, 7));

    if (empty($token)) {
        http_response_code(401);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Token inválido."
        ]);

        exit;
    }

    // Criptografa o token recebido para comparar com o banco
    $tokenHash = hash("sha256", $token);

    try {

        // Procura uma sessão válida
        $sql = "SELECT
                    sessoes.usuario_id,
                    sessoes.expiracao,
                    usuarios.nome,
                    usuarios.email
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

        // Verifica se a sessão existe
        if (!$usuario) {
            http_response_code(401);

            echo json_encode([
                "sucesso" => false,
                "mensagem" => "Token inválido ou expirado."
            ]);

            exit;
        }

        // Retorna os dados do usuário autenticado
        return $usuario;

    } catch (PDOException $erro) {

        http_response_code(500);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Erro ao verificar autenticação."
        ]);

        exit;
    }
}

?>
