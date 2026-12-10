
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/api.php";
require_once __DIR__ . "/../../config/resposta.php";

// Busca os jogos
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
        "Erro ao buscar plataformas.",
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
    responderErro("Erro ao processar os jogos.", 500);
}

// Extrai as plataformas
$plataformas = [];

foreach ($jogos as $jogo) {
    if (!empty($jogo["platform"])) {
        $plataformas[] = $jogo["platform"];
    }
}

// Remove repetidas
$plataformas = array_values(array_unique($plataformas));

// Ordena alfabeticamente
sort($plataformas);

// Retorna resultado
echo json_encode([
    "total" => count($plataformas),
    "plataformas" => $plataformas
], JSON_UNESCAPED_UNICODE);

?>
