
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/api.php";
require_once __DIR__ . "/../../config/resposta.php";

// Verifica se o nome foi informado
if (!isset($_GET["nome"]) || trim($_GET["nome"]) === "") {
    responderErro("Informe o nome de um jogo para pesquisar.", 400);
}

$nome = trim($_GET["nome"]);

// Busca todos os jogos
$url = API_BASE . "/games";

$curl = curl_init();

curl_setopt_array($curl, [
    CURLOPT_URL => $url,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_FOLLOWLOCATION => true
]);

$resposta = curl_exec($curl);

$erro = curl_error($curl);
$status = curl_getinfo($curl, CURLINFO_HTTP_CODE);

curl_close($curl);

// Verifica conexão
if ($resposta === false) {
    responderErro(
        "Erro ao conectar com a FreeToGame.",
        500,
        $erro
    );
}

// Verifica resposta
if ($status !== 200) {
    http_response_code($status);
    echo $resposta;
    exit;
}

// Converte JSON
$jogos = json_decode($resposta, true);

if (!is_array($jogos)) {
    responderErro("Não foi possível processar os jogos.", 500);
}

// Pesquisa pelo nome
$resultados = [];

foreach ($jogos as $jogo) {
    if (
        isset($jogo["title"]) &&
        stripos($jogo["title"], $nome) !== false
    ) {
        $resultados[] = $jogo;
    }
}

// Retorna os resultados
echo json_encode(
    $resultados,
    JSON_UNESCAPED_UNICODE
);

?>
