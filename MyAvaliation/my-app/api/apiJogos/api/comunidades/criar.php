
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$usuario = autenticarUsuario($conexao);

// ======================================
// RECEBER DADOS
// ======================================

$dados = $_POST;

if (empty($dados)) {
    $dados = json_decode(file_get_contents("php://input"), true) ?? [];
}

$nome = trim($dados["nome"] ?? "");
$descricao = trim($dados["descricao"] ?? "");
$categoria = $dados["categoria"] ?? "geral";
$privada = isset($dados["privada"]) ? (int) $dados["privada"] : 0;

$categoriasPermitidas = [
    "filmes",
    "series",
    "animes",
    "jogos",
    "geral"
];

if ($nome === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o nome da comunidade."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($nome) > 100) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O nome deve ter no máximo 100 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($descricao) > 500) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "A descrição deve ter no máximo 500 caracteres."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (!in_array($categoria, $categoriasPermitidas, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Categoria inválida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (!in_array($privada, [0, 1], true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Privacidade inválida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// ======================================
// PREPARAR IMAGEM
// ======================================

$imagem = $dados["imagem"] ?? null;
$caminhoArquivo = null;

if (
    isset($_FILES["imagem"]) &&
    $_FILES["imagem"]["error"] !== UPLOAD_ERR_NO_FILE
) {
    $arquivo = $_FILES["imagem"];

    if ($arquivo["error"] !== UPLOAD_ERR_OK) {
        http_response_code(400);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não foi possível receber a imagem."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Limite de 5 MB
    if ($arquivo["size"] > 5 * 1024 * 1024) {
        http_response_code(400);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "A imagem deve ter no máximo 5 MB."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Verificar se o arquivo é uma imagem válida
    $informacoesImagem = getimagesize($arquivo["tmp_name"]);

    if ($informacoesImagem === false) {
        http_response_code(400);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "O arquivo enviado não é uma imagem válida."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $tiposPermitidos = [
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp"
    ];

    $tipoImagem = $informacoesImagem["mime"];

    if (!isset($tiposPermitidos[$tipoImagem])) {
        http_response_code(400);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Formato inválido. Envie JPG, PNG ou WEBP."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Criar pasta de imagens
    $pastaUploads = __DIR__ . "/../../uploads/comunidades";

    if (
        !is_dir($pastaUploads) &&
        !mkdir($pastaUploads, 0755, true)
    ) {
        http_response_code(500);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não foi possível preparar a pasta de imagens."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Gerar nome aleatório
    $nomeArquivo = bin2hex(random_bytes(16))
        . "."
        . $tiposPermitidos[$tipoImagem];

    $caminhoArquivo = $pastaUploads . "/" . $nomeArquivo;

    if (!move_uploaded_file(
        $arquivo["tmp_name"],
        $caminhoArquivo
    )) {
        http_response_code(500);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Não foi possível salvar a imagem."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // Montar endereço público da imagem
    $protocolo = (
        !empty($_SERVER["HTTPS"]) &&
        $_SERVER["HTTPS"] !== "off"
    ) ? "https://" : "http://";

    $imagem = $protocolo
        . $_SERVER["HTTP_HOST"]
        . "/apiJogos/uploads/comunidades/"
        . $nomeArquivo;
}

// ======================================
// CRIAR COMUNIDADE
// ======================================

try {
    $conexao->beginTransaction();

    $sql = "INSERT INTO comunidades
            (
                criador_id,
                nome,
                descricao,
                categoria,
                imagem,
                privada
            )
            VALUES
            (
                :criador_id,
                :nome,
                :descricao,
                :categoria,
                :imagem,
                :privada
            )";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":criador_id" => $usuario["id"],
        ":nome" => $nome,
        ":descricao" => $descricao !== "" ? $descricao : null,
        ":categoria" => $categoria,
        ":imagem" => $imagem,
        ":privada" => $privada
    ]);

    $comunidadeId = $conexao->lastInsertId();

    // Adicionar o criador como administrador
    $sqlMembro = "INSERT INTO membros_comunidades
                  (
                      comunidade_id,
                      usuario_id,
                      papel
                  )
                  VALUES
                  (
                      :comunidade_id,
                      :usuario_id,
                      'administrador'
                  )";

    $consultaMembro = $conexao->prepare($sqlMembro);

    $consultaMembro->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $conexao->commit();

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Comunidade criada com sucesso!",
        "comunidade" => [
            "id" => $comunidadeId,
            "criador_id" => $usuario["id"],
            "nome" => $nome,
            "descricao" => $descricao,
            "categoria" => $categoria,
            "imagem" => $imagem,
            "privada" => $privada,
            "papel" => "administrador"
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    if ($conexao->inTransaction()) {
        $conexao->rollBack();
    }

    // Remover imagem caso a criação falhe
    if (
        $caminhoArquivo !== null &&
        file_exists($caminhoArquivo)
    ) {
        unlink($caminhoArquivo);
    }

    error_log("Erro ao criar comunidade: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao criar comunidade."
    ], JSON_UNESCAPED_UNICODE);
}

?>
