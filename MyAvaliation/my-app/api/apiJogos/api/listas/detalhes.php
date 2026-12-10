
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/resposta.php";

// ======================================
// RECEBER ID DA LISTA
// ======================================

$listaId = isset($_GET["id"])
    ? (int) $_GET["id"]
    : 0;

if ($listaId <= 0) {
    responderErro("Informe um ID de lista válido.");
}

try {

    // ======================================
    // BUSCAR DADOS DA LISTA
    // ======================================

    $sql = "SELECT
                listas.id,
                listas.usuario_id,
                listas.nome,
                listas.descricao,
                listas.privacidade,
                listas.capa,
                listas.criado_em,
                usuarios.nome AS usuario_nome,
                usuarios.foto AS usuario_foto
            FROM listas

            INNER JOIN usuarios
                ON usuarios.id = listas.usuario_id

            WHERE listas.id = :lista_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":lista_id" => $listaId
    ]);

    $lista = $consulta->fetch();

    if (!$lista) {
        responderErro("Lista não encontrada.", 404);
    }

    // ======================================
    // PROTEGER LISTAS PRIVADAS
    // ======================================

    if ($lista["privacidade"] === "privada") {

        require_once __DIR__ . "/../verificarToken.php";

        $usuario = verificarToken($conexao);

        if ((int) $usuario["usuario_id"] !== (int) $lista["usuario_id"]) {
            responderErro(
                "Você não tem permissão para visualizar esta lista.",
                403
            );
        }
    }

    // ======================================
    // PAGINAÇÃO DOS CONTEÚDOS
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
    // BUSCAR CONTEÚDOS DA LISTA
    // ======================================

    $sqlItens = "SELECT
                    id,
                    lista_id,
                    conteudo_id,
                    tipo_conteudo,
                    titulo,
                    imagem,
                    nota,
                    descricao,
                    data_lancamento,
                    genero,
                    adicionado_em
                 FROM itens_lista
                 WHERE lista_id = :lista_id
                 ORDER BY adicionado_em DESC
                 LIMIT :limite OFFSET :inicio";

    $consultaItens = $conexao->prepare($sqlItens);

    $consultaItens->bindValue(
        ":lista_id",
        $listaId,
        PDO::PARAM_INT
    );

    $consultaItens->bindValue(
        ":limite",
        $limite,
        PDO::PARAM_INT
    );

    $consultaItens->bindValue(
        ":inicio",
        $inicio,
        PDO::PARAM_INT
    );

    $consultaItens->execute();

    $itens = $consultaItens->fetchAll();

    // ======================================
    // CONTAR CONTEÚDOS
    // ======================================

    $consultaTotal = $conexao->prepare(
        "SELECT COUNT(*)
         FROM itens_lista
         WHERE lista_id = :lista_id"
    );

    $consultaTotal->execute([
        ":lista_id" => $listaId
    ]);

    $total = (int) $consultaTotal->fetchColumn();

    // ======================================
    // RESPOSTA
    // ======================================

    echo json_encode([
        "sucesso" => true,
        "lista" => $lista,
        "total" => $total,
        "pagina" => $pagina,
        "limite" => $limite,
        "temMais" => ($inicio + count($itens)) < $total,
        "itens" => $itens
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    responderErro(
        "Não foi possível carregar os detalhes da lista.",
        500
    );

}

?>
