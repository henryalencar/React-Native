
<?php

require_once __DIR__ . '/../config/tmdb.php';

$pagina = parametroPagina();

$parametros = [
    'page' => $pagina,
    'sort_by' => $_GET['sort_by'] ?? 'popularity.desc',
    'with_genres' => '16',
    'with_original_language' => 'ja'
];

if (!empty($_GET['year'])) {
    $parametros['first_air_date_year'] = (int) $_GET['year'];
}

if (!empty($_GET['genre'])) {
    $parametros['with_genres'] = '16,' . (int) $_GET['genre'];
}

if (!empty($_GET['query'])) {
    $dados = consultarTMDB('/search/tv', [
        'page' => $pagina,
        'query' => trim($_GET['query']),
        'with_original_language' => 'ja'
    ]);
} else {
    $dados = consultarTMDB('/discover/tv', $parametros);
}

responderConteudos($dados);
