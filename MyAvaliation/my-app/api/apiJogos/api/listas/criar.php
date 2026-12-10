
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/resposta.php";
require_once __DIR__ . "/../verificarToken.php";

// ======================================
// VERIFICAR USUÁRIO AUTENTICADO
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

$nome = trim($dados["nome"] ?? "");
$descricao = trim($dados["descricao"] ?? "");
$privacidade = $dados["privacidade"] ?? "privada";
$capa = $dados["capa"] ?? null;

// ======================================
// VALIDAR NOME
// ======================================

if ($nome === "") {
    responderErro("Informe o nome da lista.");
}

if (mb_strlen($nome) > 100) {
    responderErro("O nome deve ter no máximo 100 caracteres.");
}

// ======================================
// VALIDAR DESCRIÇÃO
// ======================================

if (mb_strlen($descricao) > 500) {
    responderErro("A descrição deve ter no máximo 500 caracteres.");
}

// ======================================
// VALIDAR PRIVACIDADE
// ======================================

if (!in_array($privacidade, ["publica", "privada"], true)) {
    responderErro("Privacidade inválida.");
}

// ======================================
// CRIAR LISTA
// ======================================

try {

    $sql = "INSERT INTO listas (
                usuario_id,
                nome,
                descricao,
                privacidade,
                capa
            ) VALUES (
                :usuario_id,
                :nome,
                :descricao,
                :privacidade,
                :capa
            )";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuarioId,
        ":nome" => $nome,
        ":descricao" => $descricao !== "" ? $descricao : null,
        ":privacidade" => $privacidade,
        ":capa" => $capa
    ]);

    $listaId = $conexao->lastInsertId();

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Lista criada com sucesso!",
        "lista" => [
            "id" => (int) $listaId,
            "usuario_id" => (int) $usuarioId,
            "nome" => $nome,
            "descricao" => $descricao,
            "privacidade" => $privacidade,
            "capa" => $capa
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    responderErro(
        "Não foi possível criar a lista.",
        500
    );

}

?>
