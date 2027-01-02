# Validação local da integração

Em um checkout isolado da integração, executar `node scripts/check-integration.mjs` na raiz. O comando encerra com erro na primeira bateria que falhar. Ele não usa dados exportados, não instala dependências e não inclui publicação.

O ambiente usado para validação foi Linux x64 como usuário comum, Node 24, Python 3 e Chromium. Dependências de teste locais na raiz do checkout foram @playwright/test 1.66.1, @electric-sql/pglite 0.6.4, @embedded-postgres/linux-x64 17.9.0-beta.17 e pg 8.16.3. Para usar um executável do Chromium já disponível, indicar seu caminho absoluto em SWAPSTAY_TEST_CHROMIUM. Sem essa variável o Playwright utiliza o navegador já instalado para ele.

O servidor local ocupa exclusivamente 127.0.0.1 na porta 8177. Os casos simulam os serviços e o navegador bloqueia resolução externa. O banco PostgreSQL temporário é restaurado em uma segunda pasta local, só aceita loopback e é removido ao final. O diagnóstico de imagens externas é omitido intencionalmente. Nenhum resultado substitui verificação em aparelho real, ambiente gerenciado ou confirmação de recebimento de alertas.

Registrar no checkpoint o commit testado, total de casos aprovados e omitidos, falhas e reexecuções. Após publicação compatível, comparar os arquivos servidos com os blobs de produção e conferir os jobs do GitHub separadamente.
