# API de Jogos

API desenvolvida em PHP, integrada à FreeToGame.

## Tecnologias utilizadas

- PHP
- cURL
- JSON
- FreeToGame API
- XAMPP

## Base URL

http://localhost/apiJogos/api/jogos/

## Rotas disponíveis

### 1. Listar jogos

GET /listar.php

Retorna a lista de jogos disponíveis.

### 2. Filtrar jogos

GET /listar.php?platform=browser

GET /listar.php?category=shooter

GET /listar.php?sort-by=release-date

GET /listar.php?platform=browser&category=shooter

Filtra e ordena os jogos por plataforma, categoria ou data de lançamento.

### 3. Consultar detalhes

GET /detalhes.php?id=452

Consulta os detalhes de um jogo pelo ID.

**Testes no Insomnia:**

- GET /detalhes.php?id=452 (Esperado: 200 OK e os detalhes do jogo)
- GET /detalhes.php (Esperado: 400 Bad Request)
- GET /detalhes.php?id=abc (Esperado: 400 Bad Request)

### 4. Pesquisar jogos

GET /pesquisar.php?nome=fortnite

GET /pesquisar.php?nome=overwatch

GET /pesquisar.php?nome=pubg

GET /pesquisar.php

Pesquisa jogos pelo nome.

### 5. Listar categorias

GET /categorias.php

Retorna todas as categorias encontradas.

### 6. Listar plataformas

GET /plataformas.php

Retorna as plataformas disponíveis.

## Fonte dos dados

Os dados são fornecidos pela FreeToGame.

Site oficial: https://freetogame.com

Documentação: https://freetogame.comapi-doc

## Como executar

1. Instale o XAMPP.
2. Inicie o Apache.
3. Coloque o projeto na pasta htdocs.
4. Acesse as rotas pelo navegador ou Insomnia.

## Testar na rede (Emulador)

1. No navegador do emulador, acesse: http://10.59.47.20/
2. Se abrir a página do XAMPP, teste a rota da API: http://10.59.47.20/apiJogos/api/jogos/listar.php
