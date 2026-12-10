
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

$listaId = (int) ($_POST["lista_id"] ?? 0);
$nome = trim($_POST["nome"] ?? "");
$descricao = trim($_POST["descricao"] ?? "");
$privacidade = $_POST["privacidade"] ?? "";
$capa = trim($_POST["capa"] ?? "");

// ======================================
// VALIDAR DADOS
// ======================================

if ($listaId <= 0) {
    responderErro("Lista inválida.");
}

if ($nome === "") {
    responderErro("Informe o nome da lista.");
}

if (mb_strlen($nome) > 100) {
    responderErro("O nome deve ter no máximo 100 caracteres.");
}

if (mb_strlen($descricao) > 500) {
    responderErro("A descrição deve ter no máximo 500 caracteres.");
}

if (!in_array($privacidade, ["publica", "privada"], true)) {
    responderErro("Privacidade inválida.");
}

// ======================================
// VERIFICAR SE A LISTA PERTENCE AO USUÁRIO
// ======================================

$consultaVerificar = $conexao->prepare(
    "SELECT id, capa
     FROM listas
     WHERE id = :lista_id
     AND usuario_id = :usuario_id
     LIMIT 1"
);

$consultaVerificar->execute([
    ":lista_id" => $listaId,
    ":usuario_id" => $usuarioId
]);

$listaExistente = $consultaVerificar->fetch(PDO::FETCH_ASSOC);

if (!$listaExistente) {
    responderErro(
        "Lista não encontrada ou você não tem permissão para editá-la.",
        403
    );
}

// ======================================
// RECEBER IMAGEM DA GALERIA
// ======================================

if (
    isset($_FILES["imagem"]) &&
    $_FILES["imagem"]["error"] !== UPLOAD_ERR_NO_FILE
) {
    $arquivo = $_FILES["imagem"];

    if ($arquivo["error"] !== UPLOAD_ERR_OK) {
        responderErro("Erro ao receber a imagem.");
    }

    if ($arquivo["size"] > 5 * 1024 * 1024) {
        responderErro("A imagem deve ter no máximo 5 MB.");
    }

    // Verificar o tipo real do arquivo
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($arquivo["tmp_name"]);

    $tiposPermitidos = [
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp"
    ];

    if (!isset($tiposPermitidos[$mime])) {
        responderErro("Formato inválido. Use JPG, PNG ou WEBP.");
    }

    // ======================================
    // CRIAR PASTA DE CAPAS
    // ======================================

    $pasta = __DIR__ . "/../uploads/capasListas/";

    if (!is_dir($pasta)) {
        if (!mkdir($pasta, 0755, true)) {
            responderErro("Não foi possível criar a pasta de imagens.");
        }
    }

    // ======================================
    // GERAR NOME ÚNICO
    // ======================================

    $extensao = $tiposPermitidos[$mime];

    $nomeArquivo = "lista_" . $listaId . "_" .
        bin2hex(random_bytes(12)) . "." . $extensao;

    $destino = $pasta . $nomeArquivo;

    if (!move_uploaded_file($arquivo["tmp_name"], $destino)) {
        responderErro("Não foi possível salvar a imagem.");
    }

    // Montar endereço público da imagem
    $protocolo = (
        !empty($_SERVER["HTTPS"]) &&
        $_SERVER["HTTPS"] !== "off"
    ) ? "https" : "http";

    $diretorioApi = dirname(dirname($_SERVER["SCRIPT_NAME"]));

    $capa = $protocolo . "://" .
        $_SERVER["HTTP_HOST"] .
        $diretorioApi .
        "/uploads/capasListas/" .
        $nomeArquivo;
}

// ======================================
// ATUALIZAR LISTA
// ======================================

try {

    $sql = "UPDATE listas
            SET
                nome = :nome,
                descricao = :descricao,
                privacidade = :privacidade,
                capa = :capa
            WHERE id = :lista_id
            AND usuario_id = :usuario_id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":nome" => $nome,
        ":descricao" => $descricao !== "" ? $descricao : null,
        ":privacidade" => $privacidade,
        ":capa" => $capa !== "" ? $capa : null,
        ":lista_id" => $listaId,
        ":usuario_id" => $usuarioId
    ]);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Lista atualizada com sucesso!",
        "lista_id" => $listaId,
        "capa" => $capa !== "" ? $capa : null
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $erro) {

    responderErro(
        "Não foi possível atualizar a lista.",
        500
    );

}

?>
