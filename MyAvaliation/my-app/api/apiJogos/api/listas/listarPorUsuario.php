
<?php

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
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// ======================================
// PAGINAÇÃO
// ======================================

$limite = isset($_GET["limite"])
    ? (int) $_GET["limite"]
    : 10;

$pagina = isset($_GET["pagina"])
    ? (int) $_GET["pagina"]
    : 1;

$limite = max(1, min($limite, 30));
$pagina = max(1, $pagina);

$inicio = ($pagina - 1) * $limite;

try {

    // ======================================
    // VERIFICAR SE O USUÁRIO EXISTE
    // ======================================

    $consultaUsuario = $conexao->prepare(
        "SELECT id, perfil_privado
         FROM usuarios
         WHERE id = :id
         LIMIT 1"
    );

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

        $consultaToken = $conexao->prepare(
            "SELECT usuario_id
             FROM sessoes
             WHERE token_hash = :token_hash
             AND expiracao > NOW()
             LIMIT 1"
        );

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
    // VERIFICAR PRIVACIDADE DO PERFIL
    // ======================================

    $perfilPrivado = (bool) $usuario["perfil_privado"];

    $ehProprioPerfil = $visitanteId !== null
        && $visitanteId === (int) $usuario["id"];

    if ($perfilPrivado && !$ehProprioPerfil) {

        echo json_encode([
            "sucesso" => true,
            "total" => 0,
            "pagina" => $pagina,
            "limite" => $limite,
            "temMais" => false,
            "listas" => []
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // ======================================
    // BUSCAR LISTAS PÚBLICAS DO USUÁRIO
    // ======================================

    $sql = "SELECT
                listas.id,
                listas.usuario_id,
                listas.nome,
                listas.descricao,
                listas.privacidade,
                listas.capa,
                listas.criado_em,
                listas.atualizado_em,
                usuarios.nome AS usuario_nome,
                usuarios.foto AS usuario_foto,
                COUNT(itens_lista.id) AS total_itens

            FROM listas

            INNER JOIN usuarios
                ON usuarios.id = listas.usuario_id

            LEFT JOIN itens_lista
                ON itens_lista.lista_id = listas.id

            WHERE listas.usuario_id = :usuario_id
            AND listas.privacidade = 'publica'

            GROUP BY listas.id

            ORDER BY listas.criado_em DESC

            LIMIT :limite OFFSET :inicio";

    $consulta = $conexao->prepare($sql);

    $consulta->bindValue(
        ":usuario_id",
        $id,
        PDO::PARAM_INT
    );

    $consulta->bindValue(
        ":limite",
        $limite,
        PDO::PARAM_INT
    );

    $consulta->bindValue(
        ":inicio",
        $inicio,
        PDO::PARAM_INT
    );

    $consulta->execute();

    $listas = $consulta->fetchAll(PDO::FETCH_ASSOC);

    // ======================================
    // CONTAR TOTAL DE LISTAS
    // ======================================

    $consultaTotal = $conexao->prepare(
        "SELECT COUNT(*)
         FROM listas
         WHERE usuario_id = :usuario_id
         AND privacidade = 'publica'"
    );

    $consultaTotal->execute([
        ":usuario_id" => $id
    ]);

    $total = (int) $consultaTotal->fetchColumn();

    // ======================================
    // RETORNAR RESULTADO
    // ======================================

    echo json_encode([
        "sucesso" => true,
        "total" => $total,
        "pagina" => $pagina,
        "limite" => $limite,
        "temMais" => ($inicio + count($listas)) < $total,
        "listas" => $listas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log($erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Não foi possível carregar as listas do usuário."
    ], JSON_UNESCAPED_UNICODE);

}

?>
