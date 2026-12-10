
<?php

require_once __DIR__ . '/../config/tmdb.php';

$termo = trim($_GET['query'] ?? '');
$pagina = parametroPagina();

if ($termo === '') {
    responder([
        'erro' => true,
        'mensagem' => 'Informe o termo da pesquisa.'
    ], 400);
}

$dados = consultarTMDB('/search/multi', [
    'query' => $termo,
    'page' => $pagina,
    'include_adult' => 'false'
]);

$resultados = array_filter(
    $dados['results'] ?? [],
    function ($item) {
        return in_array($item['media_type'] ?? '', ['movie', 'tv']);
    }
);

responder([
    'pagina' => $dados['page'] ?? 1,
    'total_paginas' => $dados['total_pages'] ?? 0,
    'total_resultados' => $dados['total_results'] ?? 0,
    'resultados' => array_values($resultados)
]);
