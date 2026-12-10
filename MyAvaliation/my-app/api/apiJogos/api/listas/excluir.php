
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/resposta.php";
require_once __DIR__ . "/../verificarToken.php";

// Verificar usuário
$usuario = verificarToken($conexao);
$usuarioId = $usuario["usuario_id"];

// Receber dados
$dados = json_decode(file_get_contents("php://input"), true);

if (!$dados) {
    responderErro("Dados inválidos.");
}

$listaId = (int) ($dados["lista_id"] ?? 0);

if ($listaId <= 0) {
    responderErro("ID da lista inválido.");
}

try {

    // Verificar se a lista pertence ao usuário
    $consulta = $conexao->prepare(
        "SELECT id, nome
         FROM listas
         WHERE id = :lista_id
         AND usuario_id = :usuario_id
         LIMIT 1"
    );

    $consulta->execute([
        ":lista_id" => $listaId,
        ":usuario_id" => $usuarioId
    ]);

    $lista = $consulta->fetch();

    if (!$lista) {
        responderErro(
            "Lista não encontrada ou você não tem permissão para excluí-la.",
            404
        );
    }

    // Excluir lista
    $excluir = $conexao->prepare(
        "DELETE FROM listas
         WHERE id = :lista_id
         AND usuario_id = :usuario_id"
    );

    $excluir->execute([
        ":lista_id" => $listaId,
        ":usuario_id" => $usuarioId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Lista excluída com sucesso!",
        "lista_id" => $listaId,
        "nome" => $lista["nome"]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    responderErro(
        "Não foi possível excluir a lista.",
        500
    );

}

?>
