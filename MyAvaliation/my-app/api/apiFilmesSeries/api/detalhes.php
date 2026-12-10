
<?php

require_once __DIR__ . '/../config/tmdb.php';

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$tipo = $_GET['tipo'] ?? 'movie';

if ($id <= 0) {
    responder([
        'erro' => true,
        'mensagem' => 'ID do conteúdo inválido.'
    ], 400);
}

if (!in_array($tipo, ['movie', 'tv'], true)) {
    responder([
        'erro' => true,
        'mensagem' => 'Tipo de conteúdo inválido.'
    ], 400);
}

$dados = consultarTMDB("/{$tipo}/{$id}");

responder([
    'erro' => false,
    'id' => $dados['id'] ?? $id,
    'titulo' => $dados['title'] ?? $dados['name'] ?? '',
    'descricao' => $dados['overview'] ?? '',
    'nota' => $dados['vote_average'] ?? 0,
    'imagem' => $dados['poster_path'] ?? null,
    'imagem_fundo' => $dados['backdrop_path'] ?? null,
    'data_lancamento' => $dados['release_date'] ?? $dados['first_air_date'] ?? '',
    'generos' => $dados['genres'] ?? [],
    'idioma_original' => $dados['original_language'] ?? ''
]);
