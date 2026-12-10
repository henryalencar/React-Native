
<?php

require_once __DIR__ . '/../config/tmdb.php';

$pagina = parametroPagina();

$parametros = [
    'page' => $pagina,
    'sort_by' => $_GET['sort_by'] ?? 'popularity.desc',
    'without_genres' => '16'
];

if (!empty($_GET['genre'])) {
    $parametros['with_genres'] = (int) $_GET['genre'];
    unset($parametros['without_genres']);
}

if (!empty($_GET['year'])) {
    $parametros['first_air_date_year'] = (int) $_GET['year'];
}

if (!empty($_GET['query'])) {
    $dados = consultarTMDB('/search/tv', [
        'page' => $pagina,
        'query' => trim($_GET['query'])
    ]);
} else {
    $dados = consultarTMDB('/discover/tv', $parametros);
}

responderConteudos($dados);
