
<?php

function autenticarUsuario(PDO $conexao): ?array
{
    // Recupera o cabeçalho Authorization
    $cabecalho = '';

    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $cabecalho = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (function_exists('getallheaders')) {
        $cabecalhos = getallheaders();

        $cabecalho =
            $cabecalhos['Authorization'] ??
            $cabecalhos['authorization'] ??
            '';
    }

    // Verifica o formato Bearer
    if (!preg_match('/^Bearer\s+(.+)$/i', $cabecalho, $matches)) {
        http_response_code(401);

        echo json_encode([
            'sucesso' => false,
            'mensagem' => 'Token não informado.'
        ]);

        exit;
    }

    $token = trim($matches[1]);

    // Gera o hash do token recebido
    $tokenHash = hash('sha256', $token);

    try {

        // Busca uma sessão válida
        $sql = "SELECT
                    usuarios.id,
                    usuarios.nome,
                    usuarios.email,
                    usuarios.foto
                FROM sessoes
                INNER JOIN usuarios
                    ON usuarios.id = sessoes.usuario_id
                WHERE sessoes.token_hash = :token_hash
                AND sessoes.expiracao > NOW()
                LIMIT 1";

        $consulta = $conexao->prepare($sql);

        $consulta->execute([
            ':token_hash' => $tokenHash
        ]);

        $usuario = $consulta->fetch();

        if (!$usuario) {
            http_response_code(401);

            echo json_encode([
                'sucesso' => false,
                'mensagem' => 'Sessão inválida ou expirada.'
            ]);

            exit;
        }

        return $usuario;

    } catch (PDOException $erro) {

        http_response_code(500);

        echo json_encode([
            'sucesso' => false,
            'mensagem' => 'Erro ao verificar autenticação.'
        ]);

        exit;
    }
}
