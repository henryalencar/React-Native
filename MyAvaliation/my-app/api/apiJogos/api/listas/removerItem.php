
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/resposta.php";
require_once __DIR__ . "/../verificarToken.php";

// ======================================
// VERIFICAR USUÁRIO
// ======================================

$usuario = verificarToken($conexao);
$usuarioId = $usuario["usuario_id"];

// ======================================
// RECEBER DADOS
// ======================================

$dados = json_decode(
    file_get_contents("php://input"),
    true
);

if (!$dados) {
    responderErro("Dados inválidos.");
}

$itemId = (int) ($dados["item_id"] ?? 0);

if ($itemId <= 0) {
    responderErro("Informe um item válido.");
}

// ======================================
// VERIFICAR PROPRIETÁRIO E ITEM
// ======================================

try {

    $sql = "SELECT
                itens_lista.id,
                itens_lista.titulo
            FROM itens_lista

            INNER JOIN listas
                ON listas.id = itens_lista.lista_id

            WHERE itens_lista.id = :item_id
            AND listas.usuario_id = :usuario_id

            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":item_id" => $itemId,
        ":usuario_id" => $usuarioId
    ]);

    $item = $consulta->fetch();

    if (!$item) {
        responderErro(
            "Conteúdo não encontrado ou você não tem permissão para removê-lo.",
            403
        );
    }

    // ======================================
    // REMOVER ITEM
    // ======================================

    $sql = "DELETE FROM itens_lista
            WHERE id = :item_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":item_id" => $itemId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Conteúdo removido da lista!",
        "item_id" => $itemId,
        "titulo" => $item["titulo"]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    responderErro(
        "Não foi possível remover o conteúdo.",
        500
    );

}

?>
