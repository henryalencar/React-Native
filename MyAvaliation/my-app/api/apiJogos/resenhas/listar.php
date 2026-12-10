
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../config/conexao.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

$conteudoId = trim($_GET["conteudo_id"] ?? "");
$tipoConteudo = strtolower(trim($_GET["tipo_conteudo"] ?? ""));

$tiposPermitidos = ["filme", "serie", "anime", "jogo"];

if (
    $conteudoId === "" ||
    strlen($conteudoId) > 100 ||
    !in_array($tipoConteudo, $tiposPermitidos, true)
) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID e o tipo do conteúdo."
    ]);

    exit;
}

try {

    // Busca as resenhas
    $sql = "SELECT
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
            WHERE resenhas.conteudo_id = :conteudo_id
            AND resenhas.tipo_conteudo = :tipo_conteudo
            ORDER BY resenhas.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conteudo_id" => $conteudoId,
        ":tipo_conteudo" => $tipoConteudo
    ]);

    $resenhas = $consulta->fetchAll();

    // Calcula a média das avaliações
    $sqlMedia = "SELECT
                    COUNT(*) AS total,
                    COALESCE(AVG(nota), 0) AS media
                 FROM resenhas
                 WHERE conteudo_id = :conteudo_id
                 AND tipo_conteudo = :tipo_conteudo";

    $consultaMedia = $conexao->prepare($sqlMedia);

    $consultaMedia->execute([
        ":conteudo_id" => $conteudoId,
        ":tipo_conteudo" => $tipoConteudo
    ]);

    $avaliacao = $consultaMedia->fetch();

    echo json_encode([
        "sucesso" => true,
        "total" => (int) $avaliacao["total"],
        "media" => round((float) $avaliacao["media"], 1),
        "resenhas" => $resenhas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log($erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar resenhas."
    ], JSON_UNESCAPED_UNICODE);
}
?>
