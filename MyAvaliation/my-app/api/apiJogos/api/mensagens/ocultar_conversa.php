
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

    $usuarioId = (int) $usuario["id"];

    // Identificar a conversa e o participante
    $sql = "
        SELECT
            id,
            usuario1_id,
            usuario2_id
        FROM conversas_privadas
        WHERE id = :conversa_id
        AND (
            usuario1_id = :usuario1
            OR usuario2_id = :usuario2
        )
        LIMIT 1
    ";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conversa_id" => $conversaId,
        ":usuario1" => $usuarioId,
        ":usuario2" => $usuarioId
    ]);

    $conversa = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$conversa) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Conversa não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Atualizar somente a ocultação do usuário logado
    if ((int) $conversa["usuario1_id"] === $usuarioId) {
        $coluna = "oculto_usuario1_em";
    } else {
        $coluna = "oculto_usuario2_em";
    }

    $sql = "
        UPDATE conversas_privadas
        SET $coluna = CURRENT_TIMESTAMP
        WHERE id = :conversa_id
    ";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conversa_id" => $conversaId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Conversa ocultada com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao ocultar conversa."
    ], JSON_UNESCAPED_UNICODE);

}

?>
