
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../middlewares/autenticar.php";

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

$denunciaId = $dados["denuncia_id"] ?? null;
$novoStatus = $dados["status"] ?? "";

$statusPermitidos = [
    "analisada",
    "resolvida",
    "rejeitada"
];

// Validar ID
if (empty($denunciaId) || !filter_var($denunciaId, FILTER_VALIDATE_INT)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um ID de denúncia válido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// Validar status
if (!in_array($novoStatus, $statusPermitidos, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Status inválido. Utilize analisada, resolvida ou rejeitada."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    $conexao->beginTransaction();

    // Buscar denúncia, comunidade e autor da denúncia
    $sql = "SELECT
                d.id,
                d.publicacao_id,
                d.usuario_id,
                d.status,
                p.comunidade_id,
                c.nome AS comunidade_nome
            FROM denuncias_comunidades d
            INNER JOIN publicacoes_comunidades p
                ON p.id = d.publicacao_id
            INNER JOIN comunidades c
                ON c.id = p.comunidade_id
            WHERE d.id = :denuncia_id
            LIMIT 1
            FOR UPDATE";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":denuncia_id" => $denunciaId
    ]);

    $denuncia = $consulta->fetch();

    if (!$denuncia) {
        $conexao->rollBack();

        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Denúncia não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o usuário é administrador da comunidade
    $sql = "SELECT papel
            FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $denuncia["comunidade_id"],
        ":usuario_id" => $usuario["id"]
    ]);

    $membro = $consulta->fetch();

    if (!$membro || $membro["papel"] !== "administrador") {
        $conexao->rollBack();

        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o administrador pode responder às denúncias desta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o status já é o mesmo
    if ($denuncia["status"] === $novoStatus) {

        $conexao->rollBack();

        echo json_encode([
            "sucesso" => true,
            "mensagem" => "A denúncia já possui este status.",
            "status" => $denuncia["status"]
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Atualizar status da denúncia
    $sql = "UPDATE denuncias_comunidades
            SET status = :status,
                atualizado_em = NOW()
            WHERE id = :id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":status" => $novoStatus,
        ":id" => $denunciaId
    ]);

    // Definir mensagem da notificação
    // Definir mensagem da notificação
$mensagemNotificacao = "Sua denúncia na comunidade " .
                       $denuncia["comunidade_nome"] .
                       " foi atualizada.";

switch ($novoStatus) {

    case "analisada":
        $mensagemNotificacao = "Sua denúncia na comunidade " .
                               $denuncia["comunidade_nome"] .
                               " está sendo analisada.";
        break;

    case "resolvida":
        $mensagemNotificacao = "Sua denúncia na comunidade " .
                               $denuncia["comunidade_nome"] .
                               " foi resolvida.";
        break;

    case "rejeitada":
        $mensagemNotificacao = "Sua denúncia na comunidade " .
                               $denuncia["comunidade_nome"] .
                               " foi analisada e rejeitada.";
        break;
}

    // Criar notificação para quem realizou a denúncia
    // Não notificar o administrador caso ele tenha denunciado a própria publicação
    if ((int) $denuncia["usuario_id"] !== (int) $usuario["id"]) {

        $sqlNotificacao = "INSERT INTO notificacoes (
                                usuario_id,
                                usuario_origem_id,
                                comunidade_id,
                                publicacao_id,
                                denuncia_id,
                                tipo,
                                mensagem
                            ) VALUES (
                                :usuario_id,
                                :usuario_origem_id,
                                :comunidade_id,
                                :publicacao_id,
                                :denuncia_id,
                                'denuncia_analisada',
                                :mensagem
                            )";

        $consultaNotificacao = $conexao->prepare($sqlNotificacao);

        $consultaNotificacao->execute([
            ":usuario_id" => $denuncia["usuario_id"],
            ":usuario_origem_id" => $usuario["id"],
            ":comunidade_id" => $denuncia["comunidade_id"],
            ":publicacao_id" => $denuncia["publicacao_id"],
            ":denuncia_id" => $denunciaId,
            ":mensagem" => $mensagemNotificacao
        ]);
    }

    // Confirmar atualização e notificação
    $conexao->commit();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Denúncia atualizada com sucesso!",
        "denuncia" => [
            "id" => (int) $denunciaId,
            "publicacao_id" => (int) $denuncia["publicacao_id"],
            "comunidade_id" => (int) $denuncia["comunidade_id"],
            "status" => $novoStatus
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao atualizar denúncia."
    ], JSON_UNESCAPED_UNICODE);

}

?>
