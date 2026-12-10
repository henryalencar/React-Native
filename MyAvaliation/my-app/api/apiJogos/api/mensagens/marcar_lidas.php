
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize POST."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$dados = json_decode(file_get_contents("php://input"), true);

$conversaId = (int) ($dados["conversa_id"] ?? 0);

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
            "mensagem" => "Não é possível marcar mensagens como lidas devido a um bloqueio entre os usuários."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Marcar como lidas somente as mensagens recebidas
    $sql = "UPDATE mensagens_privadas
            SET lida_em = CURRENT_TIMESTAMP
            WHERE conversa_id = :conversa_id
            AND remetente_id != :usuario_id
            AND lida_em IS NULL";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conversa_id" => $conversaId,
        ":usuario_id" => $usuario["id"]
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Mensagens marcadas como lidas!",
        "quantidade_atualizada" => $consulta->rowCount()
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao marcar mensagens como lidas."
    ], JSON_UNESCAPED_UNICODE);

}

?>
