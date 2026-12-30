# SwapStay • Global Edition • 30/12/2026

## Continuidade
- Base GitHub main: 332c39df41fb721f3364dec819a9d0c2ca20a2f8 (PR 83, primeiro carregamento de Explorar). Backup de código: backup/global-20261230-332c39d. Trabalho: feature/global-20261230. Não sobrescrever main.
- Não havia SWAPSTAY_PROGRESS.md na base. Site estático, sem build React/Vite, módulos JS, CSS versionado, SW v73, Supabase Postgres/Auth/Storage/Edge. A cópia local tem checkout parcial, conferir blobs editados contra o GitHub. Backup de dados e restauração ainda sem confirmação.
- Retomar pela ponta da branch e pelo histórico Git. Fazer commits pequenos com testes. Não registrar segredos, dados pessoais ou detalhes operacionais de segurança no repositório público. Sem cobranças, testes destrutivos ou mudanças em produção sem validação.
- Base: node scripts/validate-inline-js.mjs e node scripts/validate-social-entry.mjs passaram. O último deploy de produção ainda não foi verificado. Nenhuma migração aplicada nesta missão.

## Matriz das 31 seções
1–5. Missão e negócio internacional, arquitetura, checkpoints/economia e prevenção de regressões: em curso. Conferir versão publicada e recuperação.
6–9. Design premium, marca original, recursos sociais e edição de perfil: revisar editor, foto, @ e textos PT/EN/ES. Validar feed, stories, moderação, chat e notificações.
10–12. Marketplace: categorias, espaço e modalidade, prazos por produto, titularidade, calendário, gestão e filtros por destino/intenção. Separar ofertas do catálogo.
13–14. Catálogo mundial: linha de base 611 registros, 603 marcados como catálogo, 558 sem capa. Verificar duplicidades, fotos/licenças e links. Expandir com fontes verificáveis. Sem simular preços ou disponibilidade.
15. Clubs: integrar grupos públicos à listagem, preservar privacidade e Meus Grupos, validar com duas contas.
16–17. Luma/CRM e Central do viajante: privacidade, uso móvel, parceiros, acessibilidade, preferências.
18–20. Segurança, exclusão definitiva, consentimento, LGPD/GDPR: análise inicial de políticas e permissões. Pendentes testes de isolamento, retenção e revisão jurídica.
21–22. Internacionalização (idiomas, moeda, localização, documentos), reputação, prevenção de fraudes e confiança: pendentes.
23–24. Desempenho, PWA, push, SEO e descoberta: medir e validar.
25–26. Autonomia e custos: preservar regras comerciais e planos atuais.
27–31. Testes, ordem de execução, aceite, entrega e visão global: pendentes. Bloquear produção enquanto houver risco alto ou fluxo essencial não validado. Documentar testes reais, pendências e link somente após confirmação.

## Próxima ação
Validar permissões mínimas e corrigir a listagem de grupos no diretório principal. Seguir com perfil, catálogo e marketplace. Registrar evidências no próximo checkpoint.

## Checkpoint 2 — grupos, perfil e inicialização
- Anterior 58069c5. Recuperados todos os 296 arquivos da base, conferidos por hash Git. HTML público idêntico à base no início da execução. Esse backup cobre código, não dados.
- app.js, secondary-screens.js, CSS e dicionários: grupos públicos paginados no diretório, busca, atualização com tela visível, filtro de privacidade e Meus Grupos. Editor com prévia, verificação de @, localização opcional, contador e ações fixas. Textos sociais próprios e resposta da Luma revisados.
- index.html, assets/vendor, _headers e sw.js: SDK original 2.121.0 MIT local com integridade SHA-384, política de objetos e enquadramento, cache v74. Nada publicado em produção.
- Testes locais: 32 cenários de navegador existentes com fixtures (falha do SDK agora simula também o arquivo local), mais 2 de grupos e perfil, em Chromium. 11 verificações de scripts, push, fluxo social, geografia, identidade, recuperação, troca e atualização do SW passaram. tests/global/groups.mjs com PGlite 0.3.14 passou usando a migração inicial de grupos, dois usuários fictícios e visitante. Não equivale a testar sessões reais.
- Inventário: 76 tabelas públicas com RLS habilitada. Bucket de verificação privado. Conferência de logs e restauração do banco ainda pendentes. Sem alteração remota de dados ou de schema. Próximo: catálogo, modalidades e fluxo de exclusão. Repetir suíte após alterações.

## Checkpoint 3 — hospedagens
- Anterior f699c9e. Proposta de migração 20261230041204_global_stay_offers.sql, ainda não aplicada. Nenhuma alteração em períodos, reservas e trocas de cotistas. Não alterar a projeção do banco antes de atualizar os clientes que ainda pedem endereço e coordenadas.
- stays.js, auth-screens, secondary-screens, CSS e traduções: 51 categorias administráveis PT/EN/ES, 5 tipos de espaço, aluguel, troca e ambos. Preço por noite, 8 moedas sem conversão automática, calendário, hóspedes, filtros, foto, declaração de autorização, edição e pausa. Oferta direta usa contato com anfitrião, sem simular reserva ou cobrança. Frontend mantém categorias anteriores na ausência da migração.
- tests/global/stays.mjs: migração local, isolamento da localização precisa, preços, filtros e mínimo de noites passaram. Chromium com dados simulados: criação de apartamento por uma noite em ambas as modalidades, editor, busca de grupos e fallback passaram. Sem negociação de pagamento, prova de titularidade ou sessão real verificada.
- Próximo: ativos reais licenciados, correções de catálogo, exclusão e testes de integração. Validar regras de identidade para anfitriões estrangeiros antes de liberar.

## Checkpoint 4 — catálogo e integridade de imagens
- Anterior 3fbf485. O arquivo inicial de produção conferiu byte a byte com o index da base. Checkout completo, 296 arquivos verificados pelo hash da árvore. O código de produção não foi atualizado por esta missão.
- Amostra completa dos 603 registros marcados como catálogo, 553 sem capa. De 310 URLs de imagens distintas, 291 decodificadas. De 146 páginas, 141 retornaram sucesso HTTP. Falhas persistentes após repetição não provam indisponibilidade definitiva. Pendente confirmar as licenças do acervo antigo e pesquisar os demais destinos.
- 20261230042016_verified_catalog_assets.sql testada duas vezes em cópia local dos campos públicos, sem duplicatas. Dez inclusões com atribuições em creditos.html, quatro capas recuperadas da própria galeria e limpeza pontual de links. Sem preço, ranking ou disponibilidade inventados. Conferir licenças em novas edições e validar compatibilidade das URLs relativas em todos os clientes.
- 36 cenários Chromium com dados simulados aprovados. Renderização progressiva de 24 cartões, imagem ilustrativa sinalizada na falta de foto. A arte evita cartões vazios, mas não atende à meta de fotografia real em todo o catálogo. O teste externo do proxy de imagens não obteve resolução DNS no navegador local.
- Próximo passo na branch de trabalho: fluxo de exclusão, testes de privacidade, revisão PWA e verificação das outras jornadas. Nenhuma operação de escrita no ambiente de produção.

## Checkpoint 5 — exclusão e isolamento
- Anterior eb2f515. Proposta 20261230041206_account_erasure_guard.sql, função erase-account e confirmação em Configurações nos três idiomas. Sem ativação no ambiente público. Exige e-mail confirmado, senha recente, sessão válida e confirmação expressa. Grupos sob gestão, pendências, credenciais sem senha e MFA exigem tratamento adicional.
- A migração altera chaves estrangeiras, mantém a conversa compartilhada, exige perfil ativo para upload e registra a fila de arquivos na mesma transação de remoção. A API só trabalha com o titular autenticado. Remoção posterior pelo Storage valida proprietário, pasta e bucket. Respostas parciais não indicam remoção concluída.
- tests/global/erasure.mjs passou em tabelas sintéticas no PGlite e com serviços simulados, incluindo revogação, tentativa de escolher outro alvo, retenção, falha de transação, conversa, isolamento de arquivos e upload depois da remoção. Dois testes Chromium de configurações passaram com dados fictícios.
- Próximo: ensaiar restauração e migrações em homologação descartável. Testar duas contas descartáveis de ponta a ponta, fluxos de moderação e retenção, objetos antigos, reprocessamento da fila, expiração de credenciais, cookies e caches. Não liberar antes de validar com o schema e os gatilhos completos. Avaliar procedimento de suporte, revisão jurídica e canais alternativos para casos bloqueados.
