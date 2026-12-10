
<?php

header("Content-Type: application/json; charset=UTF-8");

// ======================================
// CAMINHOS
// ======================================

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../verificarToken.php";

// ======================================
// RESPOSTA PADRÃO
// ======================================

function responder($codigo, $dados) {
    http_response_code($codigo);

    echo json_encode(
        $dados,
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

// ======================================
// VERIFICAR MÉTODO
// ======================================

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    responder(405, [
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);
}

// ======================================
// AUTENTICAÇÃO
// ======================================

$usuario = verificarToken($conexao);

// ======================================
// RECEBER DADOS
// ======================================

$nome = trim($_POST["nome"] ?? "");
$biografia = trim($_POST["biografia"] ?? "");

// ======================================
// VALIDAR NOME
// ======================================

if (empty($nome) || mb_strlen($nome) < 3) {
    responder(400, [
        "sucesso" => false,
        "mensagem" => "O nome precisa ter pelo menos 3 caracteres."
    ]);
}

if (mb_strlen($nome) > 80) {
    responder(400, [
        "sucesso" => false,
        "mensagem" => "O nome pode ter até 80 caracteres."
    ]);
}

// ======================================
// VALIDAR BIOGRAFIA
// ======================================

if (mb_strlen($biografia) > 250) {
    responder(400, [
        "sucesso" => false,
        "mensagem" => "A biografia pode ter no máximo 250 caracteres."
    ]);
}

try {

    // ==================================
    // BUSCAR DADOS ATUAIS DO USUÁRIO
    // ==================================

    $consultaAtual = $conexao->prepare(
        "SELECT foto, perfil_privado
         FROM usuarios
         WHERE id = :id
         LIMIT 1"
    );

    $consultaAtual->execute([
        ":id" => $usuario["usuario_id"]
    ]);

    $dadosAtuais = $consultaAtual->fetch(PDO::FETCH_ASSOC);

    if (!$dadosAtuais) {
        responder(404, [
            "sucesso" => false,
            "mensagem" => "Usuário não encontrado."
        ]);
    }

    // ==================================
    // PRIVACIDADE DO PERFIL
    // ==================================

    $perfilPrivado = (int) $dadosAtuais["perfil_privado"];

    if (isset($_POST["perfil_privado"])) {

        $valorPrivacidade = $_POST["perfil_privado"];

        if (!in_array($valorPrivacidade, ["0", "1"], true)) {
            responder(400, [
                "sucesso" => false,
                "mensagem" => "Configuração de privacidade inválida."
            ]);
        }

        $perfilPrivado = (int) $valorPrivacidade;
    }

    // ==================================
    // MANTER FOTO ATUAL
    // ==================================

    $foto = $dadosAtuais["foto"];

    // ==================================
    // RECEBER NOVA FOTO
    // ==================================

    if (
        isset($_FILES["foto"]) &&
        $_FILES["foto"]["error"] !== UPLOAD_ERR_NO_FILE
    ) {

        if ($_FILES["foto"]["error"] !== UPLOAD_ERR_OK) {
            responder(400, [
                "sucesso" => false,
                "mensagem" => "Não foi possível receber a imagem."
            ]);
        }

        // TAMANHO MÁXIMO: 5 MB

        if ($_FILES["foto"]["size"] > 5 * 1024 * 1024) {
            responder(400, [
                "sucesso" => false,
                "mensagem" => "A imagem deve ter no máximo 5 MB."
            ]);
        }

        // ==================================
        // VALIDAR FORMATO DA IMAGEM
        // ==================================

        $finfo = new finfo(FILEINFO_MIME_TYPE);

        $tipo = $finfo->file(
            $_FILES["foto"]["tmp_name"]
        );

        $tiposPermitidos = [
            "image/jpeg" => "jpg",
            "image/png" => "png",
            "image/webp" => "webp"
        ];

        if (!isset($tiposPermitidos[$tipo])) {
            responder(400, [
                "sucesso" => false,
                "mensagem" => "Formato inválido. Use JPG, PNG ou WEBP."
            ]);
        }

        // ==================================
        // PASTA DE UPLOADS
        // ==================================

        $pasta = dirname(__DIR__, 2) . "/uploads/perfis/";

        if (!is_dir($pasta)) {

            if (!mkdir($pasta, 0755, true)) {
                responder(500, [
                    "sucesso" => false,
                    "mensagem" => "Não foi possível criar a pasta de imagens."
                ]);
            }
        }

        // ==================================
        // SALVAR IMAGEM
        // ==================================

        $nomeArquivo = bin2hex(random_bytes(16))
            . "." . $tiposPermitidos[$tipo];

        $destino = $pasta . $nomeArquivo;

        if (!move_uploaded_file(
            $_FILES["foto"]["tmp_name"],
            $destino
        )) {
            responder(500, [
                "sucesso" => false,
                "mensagem" => "Não foi possível salvar a imagem."
            ]);
        }

        // ==================================
        // GERAR URL PÚBLICA
        // ==================================

        $protocolo = (
            !empty($_SERVER["HTTPS"]) &&
            $_SERVER["HTTPS"] !== "off"
        ) ? "https" : "http";

        $caminhoProjeto = dirname(
            dirname(dirname($_SERVER["SCRIPT_NAME"]))
        );

        $foto = $protocolo . "://" .
            $_SERVER["HTTP_HOST"] .
            rtrim($caminhoProjeto, "/") .
            "/uploads/perfis/" .
            $nomeArquivo;

        // ==================================
        // REMOVER FOTO ANTIGA
        // ==================================

        if (!empty($dadosAtuais["foto"])) {

            $fotoAntiga = $dadosAtuais["foto"];

            $nomeFotoAntiga = basename(
                parse_url($fotoAntiga, PHP_URL_PATH) ?: ""
            );

            $caminhoFotoAntiga = $pasta . $nomeFotoAntiga;

            if (
                $nomeFotoAntiga !== "" &&
                is_file($caminhoFotoAntiga)
            ) {
                unlink($caminhoFotoAntiga);
            }
        }
    }

    // ==================================
    // ATUALIZAR BANCO DE DADOS
    // ==================================

    $sql = "UPDATE usuarios
            SET nome = :nome,
                biografia = :biografia,
                foto = :foto,
                perfil_privado = :perfil_privado
            WHERE id = :id";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":nome" => $nome,
        ":biografia" => $biografia,
        ":foto" => $foto,
        ":perfil_privado" => $perfilPrivado,
        ":id" => $usuario["usuario_id"]
    ]);

    // ==================================
    // BUSCAR USUÁRIO ATUALIZADO
    // ==================================

    $sqlUsuario = "SELECT
                       id,
                       nome,
                       email,
                       foto,
                       biografia,
                       perfil_privado
                   FROM usuarios
                   WHERE id = :id
                   LIMIT 1";

    $consultaUsuario = $conexao->prepare($sqlUsuario);

    $consultaUsuario->execute([
        ":id" => $usuario["usuario_id"]
    ]);

    $usuarioAtualizado = $consultaUsuario->fetch(PDO::FETCH_ASSOC);

    // Converter privacidade para boolean
    $usuarioAtualizado["perfil_privado"] =
        (bool) $usuarioAtualizado["perfil_privado"];

    // ==================================
    // RESPOSTA
    // ==================================

    responder(200, [
        "sucesso" => true,
        "mensagem" => "Perfil atualizado com sucesso!",
        "usuario" => $usuarioAtualizado
    ]);

} catch (PDOException $erro) {

    error_log(
        "Erro SQL ao atualizar perfil: " . $erro->getMessage()
    );

    responder(500, [
        "sucesso" => false,
        "mensagem" => "Erro ao atualizar o perfil no banco de dados."
    ]);

} catch (Throwable $erro) {

    error_log(
        "Erro ao atualizar perfil: " . $erro->getMessage()
    );

    responder(500, [
        "sucesso" => false,
        "mensagem" => "Ocorreu um erro ao processar o perfil."
    ]);
}

?>
