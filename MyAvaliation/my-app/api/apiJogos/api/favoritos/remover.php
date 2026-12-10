
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/api.php";
require_once __DIR__ . "/../../config/resposta.php";
require_once __DIR__ . "/../verificarToken.php";

// Permite apenas requisições DELETE
if ($_SERVER["REQUEST_METHOD"] !== "DELETE") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

// Verifica o usuário autenticado
$usuario = verificarToken($conexao);

// Recebe os dados enviados
$dados = json_decode(file_get_contents("php://input"), true);

// Verifica o ID
$id = trim((string) ($dados["id"] ?? ""));

if ($id === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID do favorito."
    ]);

    exit;
}

try {

    // Remove somente o favorito pertencente ao usuário
    $sql = "DELETE FROM favoritos
            WHERE conteudo_id = :conteudo_id
            AND usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":conteudo_id" => $id,
        ":usuario_id" => $usuario["usuario_id"]
    ]);

    if ($consulta->rowCount() === 0) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Favorito não encontrado."
        ]);

        exit;
    }

    http_response_code(200);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Favorito removido com sucesso!"
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao remover favorito."
    ]);

}

?>
