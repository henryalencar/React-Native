
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize GET."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$conversaId = (int) ($_GET["conversa_id"] ?? 0);

if ($conversaId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID da conversa."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // Verificar se o usuário participa da conversa
    $sql = "SELECT
                id,
                usuario1_id,
                usuario2_id
            FROM conversas_privadas
            WHERE id = :conversa_id
            AND (
                usuario1_id = :usuario1
                OR usuario2_id = :usuario2
            )
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conversa_id" => $conversaId,
        ":usuario1" => $usuario["id"],
        ":usuario2" => $usuario["id"]
    ]);

    $conversa = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$conversa) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Conversa não encontrada ou você não participa dela."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Identificar o outro participante
    $outroUsuarioId = (
        (int) $conversa["usuario1_id"] === (int) $usuario["id"]
    )
        ? (int) $conversa["usuario2_id"]
        : (int) $conversa["usuario1_id"];

    // Verificar bloqueio em qualquer direção
    $sql = "SELECT id
            FROM bloqueios_usuarios
            WHERE (
                bloqueador_id = :usuario1
                AND bloqueado_id = :usuario2
            )
            OR (
                bloqueador_id = :usuario3
                AND bloqueado_id = :usuario4
            )
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario1" => $usuario["id"],
        ":usuario2" => $outroUsuarioId,
        ":usuario3" => $outroUsuarioId,
        ":usuario4" => $usuario["id"]
    ]);

    if ($consulta->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não é possível acessar as mensagens desta conversa devido a um bloqueio entre os usuários."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Buscar mensagens da conversa
    $sql = "SELECT
                id,
                conversa_id,
                remetente_id,
                mensagem,
                lida_em,
                criado_em
            FROM mensagens_privadas
            WHERE conversa_id = :conversa_id
            ORDER BY id ASC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conversa_id" => $conversaId
    ]);

    $mensagens = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "sucesso" => true,
        "total" => count($mensagens),
        "mensagens" => $mensagens
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao listar mensagens."
    ], JSON_UNESCAPED_UNICODE);

}

?>
