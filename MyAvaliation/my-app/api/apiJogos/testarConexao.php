
<?php

require_once __DIR__ . "/config/conexao.php";

echo json_encode([
    "sucesso" => true,
    "mensagem" => "Conexão com o banco realizada com sucesso!"
], JSON_UNESCAPED_UNICODE);

?>
