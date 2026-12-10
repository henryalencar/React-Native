
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../middlewares/autenticar.php";

$usuario = autenticarUsuario($conexao);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido. Utilize POST."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// ======================================
// RECEBER DADOS
// ======================================

$dados = $_POST;

if (empty($dados)) {
    $dados = json_decode(file_get_contents("php://input"), true) ?? [];
}

$comunidadeId = $dados["comunidade_id"] ?? null;
$nome = trim($dados["nome"] ?? "");
$descricao = trim($dados["descricao"] ?? "");
$categoria = $dados["categoria"] ?? "";
$privada = $dados["privada"] ?? null;

if (
    empty($comunidadeId) ||
    $nome === "" ||
    $categoria === "" ||
    $privada === null
) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe comunidade_id, nome, categoria e privada."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (mb_strlen($nome) > 100 || mb_strlen($descricao) > 500) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O nome deve ter até 100 caracteres e a descrição até 500."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

$categoriasPermitidas = [
    "filmes",
    "series",
    "animes",
    "jogos",
    "geral"
];

if (!in_array($categoria, $categoriasPermitidas, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Categoria inválida."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

if (!in_array((string) $privada, ["0", "1"], true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "O campo privada deve ser 0 ou 1."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

try {

    // ======================================
    // BUSCAR COMUNIDADE E PERMISSÃO
    // ======================================

    $sql = "SELECT *
            FROM comunidades
            WHERE id = :id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);
    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    $comunidadeAtual = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$comunidadeAtual) {
        http_response_code(404);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Comunidade não encontrada."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    $sql = "SELECT papel
            FROM membros_comunidades
            WHERE comunidade_id = :comunidade_id
            AND usuario_id = :usuario_id
            LIMIT 1";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":comunidade_id" => $comunidadeId,
        ":usuario_id" => $usuario["id"]
    ]);

    $membro = $consulta->fetch(PDO::FETCH_ASSOC);

    if (
        !$membro ||
        $membro["papel"] !== "administrador"
    ) {
        http_response_code(403);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Somente o administrador pode editar esta comunidade."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // ======================================
    // PREPARAR IMAGEM
    // ======================================

    $imagem = $comunidadeAtual["imagem"];
    $caminhoArquivo = null;
    $imagemAntiga = null;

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

        if ($arquivo["size"] > 5 * 1024 * 1024) {
            http_response_code(400);

            echo json_encode([
                "sucesso" => false,
                "mensagem" => "A imagem deve ter no máximo 5 MB."
            ], JSON_UNESCAPED_UNICODE);

            exit;
        }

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

        $protocolo = (
            !empty($_SERVER["HTTPS"]) &&
            $_SERVER["HTTPS"] !== "off"
        ) ? "https://" : "http://";

        $imagem = $protocolo
            . $_SERVER["HTTP_HOST"]
            . "/apiJogos/uploads/comunidades/"
            . $nomeArquivo;

        $imagemAntiga = $comunidadeAtual["imagem"];
    }

    // ======================================
    // ATUALIZAR COMUNIDADE
    // ======================================

    $sql = "UPDATE comunidades
            SET nome = :nome,
                descricao = :descricao,
                categoria = :categoria,
                imagem = :imagem,
                privada = :privada
            WHERE id = :id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":nome" => $nome,
        ":descricao" => $descricao !== "" ? $descricao : null,
        ":categoria" => $categoria,
        ":imagem" => $imagem,
        ":privada" => (int) $privada,
        ":id" => $comunidadeId
    ]);

    // ======================================
    // BUSCAR DADOS ATUALIZADOS
    // ======================================

    $sql = "SELECT *
            FROM comunidades
            WHERE id = :id";

    $consulta = $conexao->prepare($sql);
    $consulta->execute([
        ":id" => $comunidadeId
    ]);

    $comunidade = $consulta->fetch(PDO::FETCH_ASSOC);

    // ======================================
    // REMOVER IMAGEM ANTIGA
    // ======================================

    if (
        $imagemAntiga &&
        $imagemAntiga !== $imagem
    ) {
        $caminhoAntigo = __DIR__ . "/../../uploads/comunidades/"
            . basename(parse_url($imagemAntiga, PHP_URL_PATH));

        if (is_file($caminhoAntigo)) {
            unlink($caminhoAntigo);
        }
    }

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Comunidade atualizada com sucesso!",
        "comunidade" => $comunidade
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $erro) {

    if (
        isset($caminhoArquivo) &&
        $caminhoArquivo !== null &&
        file_exists($caminhoArquivo)
    ) {
        unlink($caminhoArquivo);
    }

    error_log("Erro ao editar comunidade: " . $erro->getMessage());

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao editar comunidade."
    ], JSON_UNESCAPED_UNICODE);
}

?>
