
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/conexao.php";
require_once __DIR__ . "/../../config/api.php";
require_once __DIR__ . "/../../config/resposta.php";
require_once __DIR__ . "/../verificarToken.php";

// URL base
$url = API_BASE . "/games";

// Captura os filtros
$filtros = [];

if (isset($_GET["platform"])) {
    $filtros["platform"] = trim($_GET["platform"]);
}

if (isset($_GET["category"])) {
    $filtros["category"] = trim($_GET["category"]);
}

if (isset($_GET["sort-by"])) {
    $filtros["sort-by"] = trim($_GET["sort-by"]);
}

// Monta a URL
if (!empty($filtros)) {
    $url .= "?" . http_build_query($filtros);
}

// Conexão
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

// Verifica erro de conexão
if ($resposta === false) {
    responderErro(
        "Erro ao conectar com a FreeToGame.",
        500,
        $erro
    );
}

// Verifica resposta da API
if ($status !== 200) {
    http_response_code($status);
    echo $resposta;
    exit;
}

// Retorna os jogos
echo $resposta;

?>
