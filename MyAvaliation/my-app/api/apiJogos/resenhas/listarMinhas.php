
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../config/conexao.php";
require_once __DIR__ . "/../config/autenticar.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

// Identifica o usuário pelo token
$usuario = autenticarUsuario($conexao);

try {

    // Busca todas as estatísticas do usuário
    $sqlEstatisticas = "SELECT
                            COUNT(*) AS total,
                            COALESCE(AVG(nota), 0) AS media
                        FROM resenhas
                        WHERE usuario_id = :usuario_id";

    $consultaEstatisticas = $conexao->prepare($sqlEstatisticas);

    $consultaEstatisticas->execute([
        ":usuario_id" => $usuario["id"]
    ]);

    $estatisticas = $consultaEstatisticas->fetch(PDO::FETCH_ASSOC);

    // Busca as 10 resenhas mais recentes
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
        ":usuario_id" => $usuario["id"]
    ]);

    $resenhas = $consultaResenhas->fetchAll(PDO::FETCH_ASSOC);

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
        "mensagem" => "Erro ao buscar suas resenhas."
    ], JSON_UNESCAPED_UNICODE);
}
?>
