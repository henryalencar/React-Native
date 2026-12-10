
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../../config/resposta.php";

// Verifica se a descrição foi informada
if (!isset($_GET["texto"]) || trim($_GET["texto"]) === "") {
    responderErro("Informe uma descrição para traduzir.", 400);
}

$texto = trim($_GET["texto"]);

// URL do serviço de tradução
$url = "https://api.mymemory.translated.net/get?" . http_build_query([
    "q" => $texto,
    "langpair" => "en|pt-BR"
]);

$curl = curl_init();

curl_setopt_array($curl, [
    CURLOPT_URL => $url,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 30,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_SSL_VERIFYPEER => true
]);

$resposta = curl_exec($curl);

$erro = curl_error($curl);
$status = curl_getinfo($curl, CURLINFO_HTTP_CODE);

curl_close($curl);

// Verifica conexão
if ($resposta === false) {
    responderErro(
        "Erro ao conectar com o serviço de tradução.",
        500,
        $erro
    );
}

// Verifica resposta
if ($status !== 200) {
    responderErro("Erro ao traduzir a descrição.", 502);
}

// Converte JSON
$dados = json_decode($resposta, true);

if (
    !isset($dados["responseData"]["translatedText"]) ||
    $dados["responseStatus"] != 200
) {
    responderErro("Não foi possível traduzir a descrição.", 502);
}

// Obtém tradução
$traducao = html_entity_decode(
    $dados["responseData"]["translatedText"],
    ENT_QUOTES | ENT_HTML5,
    "UTF-8"
);

// Retorna tradução
echo json_encode(
    ["descricao" => $traducao],
    JSON_UNESCAPED_UNICODE
);

?>
