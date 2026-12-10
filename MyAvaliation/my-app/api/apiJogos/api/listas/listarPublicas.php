
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/resposta.php";

// ======================================
// PAGINAÇÃO
// ======================================

$limite = isset($_GET["limite"])
    ? (int) $_GET["limite"]
    : 10;

$pagina = isset($_GET["pagina"])
    ? (int) $_GET["pagina"]
    : 1;

$limite = max(1, min($limite, 30));
$pagina = max(1, $pagina);

$inicio = ($pagina - 1) * $limite;

// ======================================
// BUSCAR LISTAS PÚBLICAS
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

            WHERE listas.privacidade = 'publica'

            GROUP BY listas.id

            ORDER BY listas.criado_em DESC

            LIMIT :limite OFFSET :inicio";

    $consulta = $conexao->prepare($sql);

    $consulta->bindValue(":limite", $limite, PDO::PARAM_INT);
    $consulta->bindValue(":inicio", $inicio, PDO::PARAM_INT);

    $consulta->execute();

    $listas = $consulta->fetchAll(PDO::FETCH_ASSOC);

    // ======================================
    // CONTAR TOTAL DE LISTAS PÚBLICAS
    // ======================================

    $consultaTotal = $conexao->prepare(
        "SELECT COUNT(*)
         FROM listas
         WHERE privacidade = 'publica'"
    );

    $consultaTotal->execute();

    $total = (int) $consultaTotal->fetchColumn();

    // ======================================
    // RETORNAR RESULTADO
    // ======================================

    echo json_encode([
        "sucesso" => true,
        "total" => $total,
        "pagina" => $pagina,
        "limite" => $limite,
        "temMais" => ($inicio + count($listas)) < $total,
        "listas" => $listas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    error_log($erro->getMessage());

    responderErro(
        "Não foi possível carregar as listas públicas.",
        500
    );

}

?>
