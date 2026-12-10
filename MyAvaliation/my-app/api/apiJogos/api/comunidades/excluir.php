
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

$dados = json_decode(file_get_contents("php://input"), true) ?? [];

$comunidadeId = filter_var(
    $dados["comunidade_id"] ?? null,
    FILTER_VALIDATE_INT
);

if (!$comunidadeId || $comunidadeId <= 0) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe um ID válido da comunidade."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // ======================================
    // BUSCAR COMUNIDADE
    // ======================================

    $sql = "SELECT id, criador_id, imagem
            FROM comunidades
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    $comunidade = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$comunidade) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // ======================================
    // VERIFICAR ADMINISTRADOR
    // ======================================

    $sql = "SELECT papel
            FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $membro = $consulta->fetch(PDO::FETCH_ASSOC);

    if (
        !$membro ||
        $membro["papel"] !== "administrador" ||
        (int) $comunidade["criador_id"] !== (int) $usuario["id"]
    ) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o criador da comunidade pode excluí-la."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // ======================================
    // EXCLUIR COMUNIDADE
    // ======================================

    $conexao->beginTransaction();

    $sql = "DELETE FROM comunidades
            WHERE id = :id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    if ($consulta->rowCount() === 0) {
        throw new Exception("Não foi possível excluir a comunidade.");
    }

    $conexao->commit();

    // ======================================
    // REMOVER IMAGEM DO SERVIDOR
    // ======================================

    if (!empty($comunidade["imagem"])) {

        $caminhoImagem = parse_url(
            $comunidade["imagem"],
            PHP_URL_PATH
        );

        $nomeArquivo = basename($caminhoImagem);

        $caminhoCompleto = __DIR__
            . "/../../uploads/comunidades/"
            . $nomeArquivo;

        if (
            is_file($caminhoCompleto) &&
            realpath(dirname($caminhoCompleto)) ===
            realpath(__DIR__ . "/../../uploads/comunidades")
        ) {
            unlink($caminhoCompleto);
        }
    }

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Comunidade excluída com sucesso!"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    error_log(
        "Erro ao excluir comunidade: " . $erro->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao excluir comunidade."
    ], JSON_UNESCAPED_UNICODE);
}

?>
