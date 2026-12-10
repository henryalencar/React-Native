
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/api.php";
require_once __DIR__ . "/../../config/resposta.php";

// Verifica o ID
if (!isset($_GET["id"]) || !is_numeric($_GET["id"]) || intval($_GET["id"]) <= 0) {
    responderErro("Informe um ID de jogo válido.", 400);
}

$id = intval($_GET["id"]);

// URL dos detalhes
$url = API_BASE . "/game?id=" . $id;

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

// Retorna os detalhes
echo $resposta;

?>
