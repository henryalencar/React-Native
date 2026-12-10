
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../config/conexao.php";

// ======================================
// RECEBER ID DO USUÁRIO
// ======================================

$id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

if (!$id || $id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "ID do usuário inválido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // ======================================
    // IDENTIFICAR VISITANTE
    // TOKEN OPCIONAL
    // ======================================

    $visitanteId = null;

    $cabecalhos = function_exists("getallheaders")
        ? getallheaders()
        : [];

    $autorizacao = $cabecalhos["Authorization"]
        ?? $cabecalhos["authorization"]
        ?? "";

    if (!empty($autorizacao)) {

        if (stripos($autorizacao, "Bearer ") !== 0) {
            http_response_code(401);

            echo json_encode([
                "sucesso" => false,
                "mensagem" => "Formato de token inválido."
            ], JSON_UNESCAPED_UNICODE);

            exit;
        }

        $token = trim(substr($autorizacao, 7));

        if (empty($token)) {
            http_response_code(401);

            echo json_encode([
                "sucesso" => false,
                "mensagem" => "Token inválido."
            ], JSON_UNESCAPED_UNICODE);

            exit;
        }

        $tokenHash = hash("sha256", $token);

        $sqlToken = "SELECT usuario_id
                     FROM sessoes
                     WHERE token_hash = :token_hash
                     AND expiracao > NOW()
                     LIMIT 1";

        $consultaToken = $conexao->prepare($sqlToken);

        $consultaToken->execute([
            ":token_hash" => $tokenHash
        ]);

        $sessao = $consultaToken->fetch(PDO::FETCH_ASSOC);

        if (!$sessao) {
            http_response_code(401);

            echo json_encode([
                "sucesso" => false,
                "mensagem" => "Token inválido ou expirado."
            ], JSON_UNESCAPED_UNICODE);

            exit;
        }

        $visitanteId = (int) $sessao["usuario_id"];
    }

    // ======================================
    // VERIFICAR SE O USUÁRIO EXISTE
    // E SE O PERFIL É PRIVADO
    // ======================================

    $sqlUsuario = "SELECT id, perfil_privado
                   FROM usuarios
                   WHERE id = :id
                   LIMIT 1";

    $consultaUsuario = $conexao->prepare($sqlUsuario);

    $consultaUsuario->execute([
        ":id" => $id
    ]);

    $usuario = $consultaUsuario->fetch(PDO::FETCH_ASSOC);

    if (!$usuario) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // ======================================
    // CONFERIR PRIVACIDADE
    // ======================================

    $perfilPrivado = (bool) $usuario["perfil_privado"];

    $ehProprioPerfil = $visitanteId !== null
        && $visitanteId === (int) $usuario["id"];

    if ($perfilPrivado && !$ehProprioPerfil) {

        echo json_encode([
            "sucesso" => true,
            "total" => 0,
            "media" => 0,
            "resenhas" => []
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // ======================================
    // BUSCAR ESTATÍSTICAS
    // ======================================

    $sqlEstatisticas = "SELECT
                            COUNT(*) AS total,
                            COALESCE(AVG(nota), 0) AS media
                        FROM resenhas
                        WHERE usuario_id = :usuario_id";

    $consultaEstatisticas = $conexao->prepare($sqlEstatisticas);

    $consultaEstatisticas->execute([
        ":usuario_id" => $id
    ]);

    $estatisticas = $consultaEstatisticas->fetch(PDO::FETCH_ASSOC);

    // ======================================
    // BUSCAR AS 10 RESENHAS MAIS RECENTES
    // ======================================

    $sqlResenhas = "SELECT
                        resenhas.id,
                        resenhas.usuario_id,
                        usuarios.nome AS nome_usuario,
                        usuarios.foto AS foto_usuario,
                        resenhas.conteudo_id,
                        resenhas.tipo_conteudo,
                        resenhas.nota,
                        resenhas.comentario,
                        resenhas.criado_em,
                        resenhas.atualizado_em
                    FROM resenhas
                    INNER JOIN usuarios
                        ON usuarios.id = resenhas.usuario_id
                    WHERE resenhas.usuario_id = :usuario_id
                    ORDER BY resenhas.criado_em DESC
                    LIMIT 10";

    $consultaResenhas = $conexao->prepare($sqlResenhas);

    $consultaResenhas->execute([
        ":usuario_id" => $id
    ]);

    $resenhas = $consultaResenhas->fetchAll(PDO::FETCH_ASSOC);

    // ======================================
    // RETORNAR RESULTADO
    // ======================================

    echo json_encode([
        "sucesso" => true,
        "total" => (int) $estatisticas["total"],
        "media" => round((float) $estatisticas["media"], 1),
        "resenhas" => $resenhas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log($erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar resenhas do usuário."
    ], JSON_UNESCAPED_UNICODE);
}

?>
