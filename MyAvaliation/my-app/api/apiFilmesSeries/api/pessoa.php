
<?php

require_once '../config/tmdb.php';

$id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if ($id <= 0) {
    responder([
        'erro' => true,
        'mensagem' => 'ID da pessoa inválido.'
    ], 400);
}

$dados = consultarTMDB("/person/{$id}");

if (!$dados || isset($dados['success']) && $dados['success'] === false) {
    responder([
        'erro' => true,
        'mensagem' => 'Não foi possível encontrar os dados da pessoa.'
    ], 404);
}

responder([
    'erro' => false,
    'pessoa' => [
        'id' => $dados['id'] ?? $id,
        'nome' => $dados['name'] ?? '',
        'nome_original' => $dados['original_name'] ?? '',
        'biografia' => $dados['biography'] ?? '',
        'data_nascimento' => $dados['birthday'] ?? null,
        'data_falecimento' => $dados['deathday'] ?? null,
        'local_nascimento' => $dados['place_of_birth'] ?? '',
        'foto' => isset($dados['profile_path'])
            ? 'https://image.tmdb.org/t/p/w500' . $dados['profile_path']
            : null,
        'departamento' => $dados['known_for_department'] ?? '',
        'popularidade' => $dados['popularity'] ?? 0,
        'site_oficial' => $dados['homepage'] ?? null,
        'genero' => $dados['gender'] ?? 0
    ]
]);

?>
