# DuckGame Package Format (proposta v1)

Status: proposta para implementação. Um arquivo `.duckgame` é um ZIP de dados do projeto, não um executável.

## Estrutura

```text
meu-jogo.duckgame
├── manifest.json
├── project.json
├── assets/
│   ├── images/
│   ├── audio/
│   └── models/
└── scripts/
    └── main.lua
```

## manifest.json

```json
{
  "format": "duckgame",
  "formatVersion": 1,
  "gameId": "game_123",
  "version": "1.0.0",
  "title": "Meu jogo",
  "minimumClientVersion": "2.0.0",
  "entryScene": "scene_main",
  "entryScript": "scripts/main.lua",
  "permissions": [],
  "files": {
    "project.json": "sha256:HASH_DO_ARQUIVO",
    "scripts/main.lua": "sha256:HASH_DO_ARQUIVO"
  }
}
```

O exemplo usa hashes ilustrativos; o empacotador deve calcular os SHA-256 reais. IDs, versão, título e caminhos são validados pelo backend e pelo cliente.

## project.json

```json
{
  "schemaVersion": 1,
  "scenes": [
    {
      "id": "scene_main",
      "name": "Cena principal",
      "objects": []
    }
  ]
}
```

Objetos e componentes serão definidos pelo runtime versionado. Campos desconhecidos devem ser rejeitados ou ignorados conforme a versão do esquema, nunca interpretados como código executável.

## Regras obrigatórias de validação

- Rejeitar ZIPs com caminhos absolutos, `..`, links simbólicos, nomes duplicados ou arquivos fora das pastas permitidas.
- Rejeitar executáveis, bibliotecas nativas, instaladores e arquivos não previstos.
- Limitar tamanho comprimido, tamanho descomprimido, quantidade de arquivos e dimensões de mídia.
- Conferir hash de cada arquivo e versão do formato.
- Não executar scripts durante importação, análise, upload ou moderação.
- Lua só pode rodar dentro do sandbox do runtime, com APIs limitadas e tempo/memória controlados.
- Permissões são declaradas no manifesto e aprovadas antes da publicação; rede e acesso ao sistema de arquivos não são permissões padrão.
- O cliente só instala pacotes assinados/aprovados pelo serviço de publicação.

## Compatibilidade

O runtime deve declarar quais versões de `formatVersion` aceita. Versões futuras precisam de migração explícita. Não presumir compatibilidade entre versões sem testes.

## Estado atual

Este documento define a proposta do formato. O importador/exportador, schema validator, sandbox Lua, assinatura de pacotes e runtime ainda precisam ser implementados e testados.
