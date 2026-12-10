
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../verificarToken.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

$usuario = verificarToken($conexao);

try {

    $sql = "SELECT
                conteudo_id AS id,
                titulo,
                categoria,
                imagem,
                nota,
                descricao,
                emoji,
                cor,
                genero,
                plataforma,
                desenvolvedora,
                publicadora,
                data_lancamento AS dataLancamento,
                url_jogo AS urlJogo,
                url_perfil AS urlPerfil,
                status
            FROM favoritos
            WHERE usuario_id = :usuario_id
            ORDER BY criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["usuario_id"]
    ]);

    $favoritos = $consulta->fetchAll(PDO::FETCH_ASSOC);

    http_response_code(200);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Coleção carregada com sucesso!",
        "favoritos" => $favoritos
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao buscar favoritos."
    ]);

}

?>
