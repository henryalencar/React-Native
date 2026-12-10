
<?php

require_once __DIR__ . '/../config/tmdb.php';

$pagina = parametroPagina();

$parametros = [
    'page' => $pagina,
    'sort_by' => $_GET['sort_by'] ?? 'popularity.desc',
    'include_adult' => 'false'
];

if (!empty($_GET['genre'])) {
    $parametros['with_genres'] = (int) $_GET['genre'];
}

if (!empty($_GET['year'])) {
    $parametros['primary_release_year'] = (int) $_GET['year'];
}

if (!empty($_GET['query'])) {
    $dados = consultarTMDB('/search/movie', [
        'page' => $pagina,
        'query' => trim($_GET['query']),
        'include_adult' => 'false'
    ]);
} else {
    $dados = consultarTMDB('/discover/movie', $parametros);
}

responderConteudos($dados);
