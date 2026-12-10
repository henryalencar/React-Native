
<?php

require_once __DIR__ . '/../config/tmdb.php';

// ==========================================
// VALIDAR ID
// ==========================================

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;

if ($id <= 0) {
    responder([
        'erro' => true,
        'mensagem' => 'ID do conteúdo inválido.'
    ], 400);
}

// ==========================================
// VALIDAR TIPO
// ==========================================

$tipo = $_GET['tipo'] ?? 'movie';

if (!in_array($tipo, ['movie', 'tv'], true)) {
    responder([
        'erro' => true,
        'mensagem' => 'Tipo inválido. Utilize movie ou tv.'
    ], 400);
}

// ==========================================
// CONSULTAR ELENCO NO TMDB
// ==========================================

$dados = consultarTMDB(
    "/{$tipo}/{$id}/credits"
);

// ==========================================
// RETORNAR APENAS OS ATORES
// ==========================================

$elenco = [];

foreach ($dados['cast'] ?? [] as $ator) {

    $elenco[] = [
        'id' => (int) ($ator['id'] ?? 0),

        'name' => $ator['name'] ?? '',

        'original_name' => $ator['original_name'] ?? '',

        'character' => $ator['character'] ?? '',

        'profile_path' => $ator['profile_path'] ?? null,

        'order' => (int) ($ator['order'] ?? 0)
    ];
}

// ==========================================
// RESPOSTA
// ==========================================

responder([
    'erro' => false,
    'total_resultados' => count($elenco),
    'resultados' => $elenco
]);

