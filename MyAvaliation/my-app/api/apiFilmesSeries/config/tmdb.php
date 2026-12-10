
<?php

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// COLOQUE AQUI SEU NOVO API READ ACCESS TOKEN DO TMDB
define('TMDB_TOKEN', 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIwZDVmNWE0YzVlNjlkNjcyNTIxZjY1YjU4YjU2MGU0ZiIsIm5iZiI6MTc5NDkzOTM3MS45OTUwMDAxLCJzdWIiOiI2YWZjOTllYmI5ZmQzNjMxNjFmOGFlMWYiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.vkGlNF8O5vCaN7FPZ78lOSzj1bznY7JVQU8MGrxR7Qs');

define('TMDB_BASE_URL', 'https://api.themoviedb.org/3');

function responder($dados, $status = 200) {
    http_response_code($status);
    echo json_encode(
        $dados,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}


function obterIdiomaTMDB() {
    $idiomasPermitidos = [
        'pt-BR',
        'en-US',
        'es-ES'
    ];

    $idioma = $_GET['idioma'] ?? 'pt-BR';

    if (!in_array($idioma, $idiomasPermitidos, true)) {
        return 'pt-BR';
    }

    return $idioma;
}

function consultarTMDB($endpoint, $parametros = []) {

    if (TMDB_TOKEN === 'COLE_SEU_NOVO_API_READ_ACCESS_TOKEN_AQUI') {
        responder([
            'erro' => true,
            'mensagem' => 'Configure o token do TMDB no arquivo config/tmdb.php.'
        ], 500);
    }

    $url = TMDB_BASE_URL . $endpoint;

    // Utiliza o idioma selecionado no aplicativo.
    $parametros['language'] = $parametros['language'] ?? obterIdiomaTMDB();

    if (!empty($parametros)) {
        $url .= '?' . http_build_query($parametros);
    }

    $curl = curl_init();

    curl_setopt_array($curl, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'Authorization: Bearer ' . TMDB_TOKEN
        ],
        CURLOPT_TIMEOUT => 30
    ]);

    $resposta = curl_exec($curl);
    $erro = curl_error($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);

    curl_close($curl);

    if ($resposta === false) {
        responder([
            'erro' => true,
            'mensagem' => 'Falha ao conectar com o TMDB.',
            'detalhes' => $erro
        ], 500);
    }

    $dados = json_decode($resposta, true);

    if ($status < 200 || $status >= 300) {
        responder([
            'erro' => true,
            'mensagem' => $dados['status_message'] ?? 'Erro retornado pelo TMDB.',
            'codigo' => $status
        ], $status);
    }

    return $dados;
}


function parametroPagina() {
    $pagina = isset($_GET['page']) ? (int) $_GET['page'] : 1;
    return max(1, min($pagina, 500));
}

function responderConteudos($dados) {
    responder([
        'pagina' => $dados['page'] ?? 1,
        'total_paginas' => $dados['total_pages'] ?? 0,
        'total_resultados' => $dados['total_results'] ?? 0,
        'resultados' => $dados['results'] ?? []
    ]);
}
