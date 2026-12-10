
<?php

function responderErro($mensagem, $status = 400, $erro = null) {

    http_response_code($status);

    $resposta = [
        "sucesso" => false,
        "mensagem" => $mensagem
    ];

    if ($erro !== null) {
        $resposta["erro"] = $erro;
    }

    echo json_encode(
        $resposta,
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

?>
