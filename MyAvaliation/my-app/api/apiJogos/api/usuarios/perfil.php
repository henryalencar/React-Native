
<?php
require_once __DIR__ . "/../verificarToken.php";

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";

// ======================================
// RECEBER ID DO USUÁRIO
// ======================================

$id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

if (!$id || $id <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "ID do usuário inválido."
    ]);

    exit;
}

try {

    // ======================================
    // IDENTIFICAR VISITANTE (TOKEN OPCIONAL)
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
            ]);

            exit;
        }

        $visitanteId = (int) $sessao["usuario_id"];
    }

    // ======================================
    // BUSCAR PERFIL
    // ======================================

    $sql = "SELECT
                id,
                nome,
                foto,
                biografia,
                perfil_privado
            FROM usuarios
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $id
    ]);

    $usuario = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$usuario) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ]);

        exit;
    }

    // ======================================
    // VERIFICAR PRIVACIDADE
    // ======================================

    $perfilPrivado = (bool) $usuario["perfil_privado"];

    $ehProprioPerfil = $visitanteId !== null
        && $visitanteId === (int) $usuario["id"];

    // Perfil privado: esconder informações de outros visitantes
    if ($perfilPrivado && !$ehProprioPerfil) {

        echo json_encode([
            "sucesso" => true,
            "perfil_privado" => true,
            "proprio_perfil" => false,
            "mensagem" => "Este perfil é privado.",
            "usuario" => [
                "id" => (int) $usuario["id"],
                "nome" => $usuario["nome"],
                "foto" => $usuario["foto"]
            ]
        ]);

        exit;
    }

    // ======================================
    // RETORNAR PERFIL COMPLETO
    // ======================================

    echo json_encode([
        "sucesso" => true,
        "perfil_privado" => $perfilPrivado,
        "proprio_perfil" => $ehProprioPerfil,
        "usuario" => [
            "id" => (int) $usuario["id"],
            "nome" => $usuario["nome"],
            "foto" => $usuario["foto"],
            "biografia" => $usuario["biografia"]
        ]
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar perfil do usuário."
    ]);
}

?>
