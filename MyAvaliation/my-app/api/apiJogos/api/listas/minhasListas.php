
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
// BUSCAR LISTAS DO USUÁRIO
// ======================================

try {

    $sql = "SELECT
                listas.id,
                listas.usuario_id,
                listas.nome,
                listas.descricao,
                listas.privacidade,
                listas.capa,
                listas.criado_em,
                listas.atualizado_em,
                usuarios.nome AS usuario_nome,
                usuarios.foto AS usuario_foto,
                COUNT(itens_lista.id) AS total_itens

            FROM listas

            INNER JOIN usuarios
                ON usuarios.id = listas.usuario_id

            LEFT JOIN itens_lista
                ON itens_lista.lista_id = listas.id

            WHERE listas.usuario_id = :usuario_id

            GROUP BY listas.id

            ORDER BY listas.criado_em DESC";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuarioId
    ]);

    $listas = $consulta->fetchAll(PDO::FETCH_ASSOC);

    // ======================================
    // RETORNAR RESULTADO
    // ======================================

    echo json_encode([
        "sucesso" => true,
        "total" => count($listas),
        "listas" => $listas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log($erro->getMessage());

    responderErro(
        "Não foi possível carregar suas listas.",
        500
    );

}

?>
