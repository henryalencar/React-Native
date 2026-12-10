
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

$listaId = (int) ($dados["lista_id"] ?? 0);
$conteudoId = trim((string) ($dados["conteudo_id"] ?? ""));
$tipo = trim($dados["tipo_conteudo"] ?? "");
$titulo = trim($dados["titulo"] ?? "");

$imagem = $dados["imagem"] ?? null;
$nota = $dados["nota"] ?? null;
$descricao = $dados["descricao"] ?? null;
$dataLancamento = $dados["data_lancamento"] ?? null;
$genero = $dados["genero"] ?? null;

// ======================================
// VALIDAR CAMPOS
// ======================================

if ($listaId <= 0) {
    responderErro("Lista inválida.");
}

if ($conteudoId === "") {
    responderErro("Informe o ID do conteúdo.");
}

if ($titulo === "") {
    responderErro("Informe o título do conteúdo.");
}

if (!in_array(
    $tipo,
    ["filme", "serie", "anime", "jogo"],
    true
)) {
    responderErro("Tipo de conteúdo inválido.");
}

if (
    mb_strlen($conteudoId) > 150 ||
    mb_strlen($titulo) > 255
) {
    responderErro("Os dados do conteúdo são muito longos.");
}

// ======================================
// VERIFICAR PROPRIETÁRIO DA LISTA
// ======================================

try {

    $consulta = $conexao->prepare(
        "SELECT id
         FROM listas
         WHERE id = :lista_id
         AND usuario_id = :usuario_id
         LIMIT 1"
    );

    $consulta->execute([
        ":lista_id" => $listaId,
        ":usuario_id" => $usuarioId
    ]);

    if (!$consulta->fetch()) {
        responderErro(
            "Lista não encontrada ou você não tem permissão para alterá-la.",
            403
        );
    }

    // ======================================
    // ADICIONAR CONTEÚDO
    // ======================================

    $sql = "INSERT INTO itens_lista (
                lista_id,
                conteudo_id,
                tipo_conteudo,
                titulo,
                imagem,
                nota,
                descricao,
                data_lancamento,
                genero
            ) VALUES (
                :lista_id,
                :conteudo_id,
                :tipo_conteudo,
                :titulo,
                :imagem,
                :nota,
                :descricao,
                :data_lancamento,
                :genero
            )";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":lista_id" => $listaId,
        ":conteudo_id" => $conteudoId,
        ":tipo_conteudo" => $tipo,
        ":titulo" => $titulo,
        ":imagem" => $imagem,
        ":nota" => $nota,
        ":descricao" => $descricao,
        ":data_lancamento" => $dataLancamento,
        ":genero" => $genero
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Conteúdo adicionado à lista!",
        "item" => [
            "id" => (int) $conexao->lastInsertId(),
            "lista_id" => $listaId,
            "conteudo_id" => $conteudoId,
            "tipo_conteudo" => $tipo,
            "titulo" => $titulo
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    // Código 23000: violação de chave única.
    if ($erro->getCode() === "23000") {
        responderErro(
            "Esse conteúdo já está nessa lista."
        );
    }

    responderErro(
        "Não foi possível adicionar o conteúdo.",
        500
    );

}

?>
