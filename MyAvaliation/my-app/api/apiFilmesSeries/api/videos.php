
<?php

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../config/tmdb.php';

// ==========================================
// PARÂMETROS
// ==========================================

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$tipo = $_GET['tipo'] ?? 'movie';

if ($id <= 0) {
    responder([
        'erro' => true,
        'mensagem' => 'ID inválido.'
    ], 400);
}

if (!in_array($tipo, ['movie', 'tv'], true)) {
    responder([
        'erro' => true,
        'mensagem' => 'Tipo de conteúdo inválido.'
    ], 400);
}

// ==========================================
// BUSCAR VÍDEOS NO TMDB
// ==========================================

try {

    $dados = consultarTMDB("/{$tipo}/{$id}/videos");

    $videos = $dados['results'] ?? [];

    // ==========================================
    // FILTRAR TRAILERS DO YOUTUBE
    // ==========================================

    $trailers = array_filter($videos, function ($video) {
        return
            ($video['site'] ?? '') === 'YouTube' &&
            in_array(
                $video['type'] ?? '',
                ['Trailer', 'Teaser'],
                true
            ) &&
            !empty($video['key']);
    });

    $trailers = array_values($trailers);

    // ==========================================
    // PRIORIZAR TRAILERS OFICIAIS
    // ==========================================

    usort($trailers, function ($a, $b) {

        $oficialA = !empty($a['official']) ? 1 : 0;
        $oficialB = !empty($b['official']) ? 1 : 0;

        if ($oficialA !== $oficialB) {
            return $oficialB - $oficialA;
        }

        $trailerA = ($a['type'] ?? '') === 'Trailer' ? 1 : 0;
        $trailerB = ($b['type'] ?? '') === 'Trailer' ? 1 : 0;

        return $trailerB - $trailerA;
    });

    // ==========================================
    // RESPOSTA
    // ==========================================

    responder([
        'erro' => false,
        'id' => $id,
        'tipo' => $tipo,
        'total' => count($trailers),
        'trailers' => $trailers
    ]);

} catch (Throwable $e) {

    responder([
        'erro' => true,
        'mensagem' => 'Não foi possível buscar os trailers.',
        'trailers' => []
    ], 500);

}
