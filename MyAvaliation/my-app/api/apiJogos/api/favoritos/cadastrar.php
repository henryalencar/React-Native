
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/api.php";
require_once __DIR__ . "/../../config/resposta.php";
require_once __DIR__ . "/../verificarToken.php";

// Permite apenas POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Método não permitido."
    ]);

    exit;
}

// Verifica o usuário pelo token
$usuario = verificarToken($conexao);

// Recebe os dados enviados pelo aplicativo
$dados = json_decode(file_get_contents("php://input"), true);

if (!is_array($dados)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Dados inválidos."
    ]);

    exit;
}

// Dados obrigatórios
$id = trim((string) ($dados["id"] ?? ""));
$titulo = trim($dados["titulo"] ?? "");
$categoria = trim($dados["categoria"] ?? "");

// Status inicial
$status = trim($dados["status"] ?? "quero_ver");

$statusPermitidos = [
    "quero_ver",
    "assistindo",
    "concluido",
    "abandonado",
    "quero_jogar",
    "jogando",
    "zerado"
];

if ($id === "" || $titulo === "" || $categoria === "") {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Informe o ID, título e categoria."
    ]);

    exit;
}

// Valida o status
if (!in_array($status, $statusPermitidos, true)) {
    http_response_code(400);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Status inválido."
    ]);

    exit;
}

try {

    // Verifica se o favorito já existe para esse usuário
    $sqlVerificar = "SELECT id
                     FROM favoritos
                     WHERE usuario_id = :usuario_id
                     AND conteudo_id = :conteudo_id
                     LIMIT 1";

    $consultaVerificar = $conexao->prepare($sqlVerificar);

    $consultaVerificar->execute([
        ":usuario_id" => $usuario["usuario_id"],
        ":conteudo_id" => $id
    ]);

    if ($consultaVerificar->fetch()) {
        http_response_code(409);

        echo json_encode([
            "sucesso" => false,
            "mensagem" => "Esse conteúdo já está nos seus favoritos."
        ]);

        exit;
    }

    // Insere o favorito no banco
    $sql = "INSERT INTO favoritos (
                usuario_id,
                conteudo_id,
                titulo,
                categoria,
                imagem,
                nota,
                descricao,
                emoji,
                cor,
                genero,
                plataforma,
                desenvolvedora,
                publicadora,
                data_lancamento,
                url_jogo,
                url_perfil,
                status
            ) VALUES (
                :usuario_id,
                :conteudo_id,
                :titulo,
                :categoria,
                :imagem,
                :nota,
                :descricao,
                :emoji,
                :cor,
                :genero,
                :plataforma,
                :desenvolvedora,
                :publicadora,
                :data_lancamento,
                :url_jogo,
                :url_perfil,
                :status
            )";

    $consulta = $conexao->prepare($sql);

    $consulta->execute([
        ":usuario_id" => $usuario["usuario_id"],
        ":conteudo_id" => $id,
        ":titulo" => $titulo,
        ":categoria" => $categoria,
        ":imagem" => $dados["imagem"] ?? null,
        ":nota" => $dados["nota"] ?? null,
        ":descricao" => $dados["descricao"] ?? null,
        ":emoji" => $dados["emoji"] ?? null,
        ":cor" => $dados["cor"] ?? null,
        ":genero" => $dados["genero"] ?? null,
        ":plataforma" => $dados["plataforma"] ?? null,
        ":desenvolvedora" => $dados["desenvolvedora"] ?? null,
        ":publicadora" => $dados["publicadora"] ?? null,
        ":data_lancamento" => $dados["dataLancamento"] ?? null,
        ":url_jogo" => $dados["urlJogo"] ?? null,
        ":url_perfil" => $dados["urlPerfil"] ?? null,
        ":status" => $status
    ]);

    http_response_code(201);

    echo json_encode([
        "sucesso" => true,
        "mensagem" => "Favorito cadastrado com sucesso!"
    ]);

} catch (PDOException $erro) {

    http_response_code(500);

    echo json_encode([
        "sucesso" => false,
        "mensagem" => "Erro ao cadastrar favorito."
    ]);

}

?>
