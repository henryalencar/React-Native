
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../verificarToken.php";

if ($_SERVER["REQUEST_METHOD"] !== "PUT") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

$usuario = verificarToken($conexao);

$dados = json_decode(file_get_contents("php://input"), true);

$id = trim((string) ($dados["id"] ?? ""));
$status = trim($dados["status"] ?? "");

$statusPermitidos = [
    "quero_ver",
    "assistindo",
    "concluido",
    "abandonado",
    "quero_jogar",
    "jogando",
    "zerado"
];

if ($id === "" || !in_array($status, $statusPermitidos, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "ID ou status inválido."
    ]);

    exit;
}

try {

    $sql = "UPDATE favoritos
            SET status = :status
            WHERE conteudo_id = :conteudo_id
            AND usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":status" => $status,
        ":conteudo_id" => $id,
        ":usuario_id" => $usuario["usuario_id"]
    ]);

    if ($consulta->rowCount() === 0) {

        $sqlVerificar = "SELECT id FROM favoritos
                         WHERE conteudo_id = :conteudo_id
                         AND usuario_id = :usuario_id";

        $verificar = $conexao->prepare($sqlVerificar);

        $verificar->execute([
            ":conteudo_id" => $id,
            ":usuario_id" => $usuario["usuario_id"]
        ]);

        if (!$verificar->fetch()) {
            http_response_code(404);

            echo json_encode([
                "sucesso" => false,
                "mensagem" => "Favorito não encontrado."
            ]);

            exit;
        }
    }

    http_response_code(200);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Status atualizado com sucesso!"
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao atualizar status."
    ]);

}

?>
