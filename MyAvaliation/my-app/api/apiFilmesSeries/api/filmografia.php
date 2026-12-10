
<?php

require_once '../config/tmdb.php';

$id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if ($id <= 0) {
    responder([
        'erro' => true,
        'mensagem' => 'ID da pessoa inválido.'
    ], 400);
}

$dados = consultarTMDB("/person/{$id}/combined_credits");

if (!$dados || isset($dados['success']) && $dados['success'] === false) {
    responder([
        'erro' => true,
        'mensagem' => 'Não foi possível buscar a filmografia.'
    ], 404);
}

$trabalhos = [];

$creditos = array_merge(
    $dados['cast'] ?? [],
    $dados['crew'] ?? []
);

foreach ($creditos as $item) {

    $tipo = $item['media_type'] ?? '';

    if (!in_array($tipo, ['movie', 'tv'])) {
        continue;
    }

    $trabalhos[] = [
        'id' => $item['id'] ?? 0,
        'tipo' => $tipo,
        'titulo' => $item['title'] ?? $item['name'] ?? '',
        'titulo_original' => $item['original_title'] ?? $item['original_name'] ?? '',
        'personagem' => $item['character'] ?? '',
        'funcao' => $item['job'] ?? '',
        'departamento' => $item['department'] ?? '',
        'data_lancamento' => $item['release_date'] ?? $item['first_air_date'] ?? '',
        'nota' => $item['vote_average'] ?? 0,
        'popularidade' => $item['popularity'] ?? 0,
        'descricao' => $item['overview'] ?? '',
        'poster' => isset($item['poster_path'])
            ? 'https://image.tmdb.org/t/p/w500' . $item['poster_path']
            : null,
        'backdrop' => isset($item['backdrop_path'])
            ? 'https://image.tmdb.org/t/p/w780' . $item['backdrop_path']
            : null
    ];
}

// Ordenar pela data de lançamento, mais recentes primeiro
usort($trabalhos, function ($a, $b) {
    return strcmp(
        $b['data_lancamento'],
        $a['data_lancamento']
    );
});

responder([
    'erro' => false,
    'total_resultados' => count($trabalhos),
    'resultados' => $trabalhos
]);

?>
