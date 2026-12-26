# SwapStay — Registro de implementação
**Data:** 26/12/2026  
**Escopo:** Central de preferências, Luma proativa, cadastro de cotista e confiança/reputação.

## Implementado nesta rodada

### 1. Central de preferências
- Criada `public.notification_preferences` com RLS, acesso somente ao próprio membro e privilégios explícitos.
- Preferências: in-app, alertas de match, resumo da comunidade, push, e-mail, horário silencioso, janela de silêncio, fuso horário e limite diário.
- Consentimentos de e-mail e push registrados separadamente.
- Adicionada interface em Meu Perfil.
- Lista de buscas salvas permite pausar/reativar sem apagar.
- Teste SQL transacional com usuário autenticado: inserção, leitura e atualização permitidas no próprio registro; transação revertida ao final.
- Verificado: RLS ativo; anon sem SELECT/INSERT; authenticated com SELECT; policies de SELECT/INSERT/UPDATE por `auth.uid() = user_id`.

### 2. Push
- Adicionada coluna `notifications.push_skipped_at` e índice parcial para notificações push ainda não processadas.
- `push-dispatch` atualizada e ativa na versão 11.
- Trigger de match em `listings` respeita `match_alerts_enabled` (default compatível com membros antigos: true quando não há registro).
- Trigger de posts em Clubs respeita `in_app_enabled` e o opt-in do próprio Club.
- Se o membro tiver registro de preferências e push estiver desligado, a função marca o push como ignorado sem enviá-lo.
- Limite configurado é aplicado como teto móvel de 24 horas.
- Push de `listing_match` também respeita o opt-out específico de alertas de match.
- Contas sem registro de preferências preservam o comportamento anterior.
- Horário silencioso é aplicado no worker usando o fuso horário salvo; a mensagem permanece na fila e é reagendada para o fim da janela silenciosa.
- Criada `public.push_delivery_attempts` para registrar status/tentativas por notificação e dispositivo; RLS habilitado, sem grants para `anon`/`authenticated`, acesso `service_role`.
- Worker v11 grava tentativas por dispositivo, ignora dispositivos já aceitos pelo provedor e remove subscriptions com respostas 404/410.
- `pgmq` habilitado; filas `swapstay_push_dispatch` e `swapstay_push_dlq` criadas. Trigger de `notifications` agora enfileira o ID da notificação, sem chamada HTTP síncrona.
- Cron `swapstay-push-dispatch` ativo a cada minuto; usa segredos do Vault para invocar a Edge Function. `push-dispatch` processa lotes, faz retry exponencial (30s a 8h), respeita horário silencioso e envia falhas operacionais repetidas para DLQ após 8 leituras.
- Teste transacional confirmou que inserir uma notificação aciona a fila. Teste integrado com usuário sem subscription confirmou processamento automático e estado de ausência de dispositivo, sem disparar push real. Teste isolado confirmou envio e leitura da DLQ. Invocação do worker v11 retornou HTTP 200.
- Não foi possível testar entrega real em dispositivo inscrito; abertura (opened) ainda não é instrumentada.
- Preferência in-app é aplicada ao disparo de posts dos Clubs; notificações transacionais continuam disponíveis.

### 3. Luma proativa
- Home já recomendava resorts usando preferências de viagem autorizadas.
- Ampliado o motor da home para recomendar também Clubs ativos compatíveis com os sinais autorizados do perfil de viagem.
- Sugestões excluem Clubs dos quais o membro já participa.
- Participação permanece opcional; recomendação não inscreve o membro nem altera preferências.

### 4. Cotista
- Mantido o cadastro express existente (empreendimento, cota/unidade e período).
- Acrescentada declaração explícita de legitimidade/veracidade antes de cadastrar.
- Validação exige data final posterior à inicial.
- Texto esclarece que cadastro declarado não equivale a verificação documental nem validação das regras do resort.

### 5. Confiança e reputação
- Reutilizadas estruturas existentes: avaliações vinculadas a estadias concluídas, verificação em etapas e perfil público.
- Políticas existentes de INSERT em `user_reviews` restringem avaliação a participantes de aluguel/troca concluídos e ao papel correspondente.
- A identidade verificada permanece distinta das avaliações; nenhuma promessa de segurança absoluta foi adicionada.
- Integração Didit continua dependente de credenciais/workflow e validação jurídica já documentadas anteriormente.

## Arquivos e implantação
- Frontend `index.html` atualizado em commits:
  - `1b36df8fffb5c6e97d91c8f07141b939a8775f29` — Central de preferências.
  - `fcdacb1e93e6347b5c83ed9b414221a1ac43aabc` — declaração de cotista.
  - `d40a3375c43f7aede6f3c5fdbff5d041aa7d9356` — recomendações Luma para Clubs.
- Supabase: preferências, ledger de entrega, PGMQ, Cron e worker `push-dispatch` v11 ACTIVE.
- SHA atual do `index.html` no GitHub: `2a680145a45937cb1dd43a8a8c4c8e5bf0205aed`.
- **Cloudflare Pages ainda não foi confirmado como atualizado.** O código no GitHub e o deploy público são estados separados.
- Não foi realizado teste E2E autenticado em navegador nesta rodada.

## Pendências para fechar o ciclo
1. Configurar provedor de e-mail, autenticação do domínio, bounce/complaint e descadastro antes de ativar envio.
2. Testar entrega real, expiração de subscription e abertura em navegador/dispositivo inscrito.
3. Implementar tracking de abertura no Service Worker e validar fluxo em primeiro plano/segundo plano.
4. Fazer deploy do frontend no Cloudflare e executar E2E com duas contas de teste.
5. Auditar o cadastro completo de cotista e publicar fluxo progressivo de complementação documental/condições.
6. Revisar a tela de reputação e testar avaliações nos dois lados de uma estadia real de teste.
7. Concluir fornecedor de identidade e análise legal antes de ativar verificação biométrica.

## Alerta de segurança encontrado
O Supabase Security Advisor sinaliza RLS desativado em `app_private.api_rate_limits` e `app_private.swapstay_admin_emails`. A correção não foi aplicada automaticamente porque habilitar RLS sem políticas pode bloquear funcionalidades. SQL sugerido pelo Advisor:
```sql
ALTER TABLE app_private.api_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.swapstay_admin_emails ENABLE ROW LEVEL SECURITY;
```
Antes de executar, definir e testar políticas/grants de acordo com os acessos internos reais.

Também há alertas informativos de tabelas com RLS sem policies e aviso de proteção contra senhas vazadas desabilitada. Requer revisão de grants e acessos; não foram alterados nesta rodada.


## Especificação complementar — 26/12/2026
- Criado `docs/PRD-SwapStay-Community-Marketplace-Push-Architecture.md` com PRD de publicação de semanas, Clubes, feed unificado, matchmaking, Match-to-Conversion e arquitetura de notificações Web Push/FCM/APNs.
- A especificação separa claramente o que está implantado do que depende de implementação futura. A tabela `push_delivery_attempts` é o único novo componente de auditoria já criado nesta etapa; worker, fila durável, retries, FCM/APNs e Cloudflare deploy seguem pendentes.
- Verificado que `push_subscriptions` tem índice único em `endpoint` e policy RLS de ownership (`auth.uid() = user_id`).


## Correção de entrega Push — 26/12/2026
- `pgmq` habilitado e filas duráveis `swapstay_push_dispatch` e `swapstay_push_dlq` criadas.
- O trigger `notifications_push_dispatch` foi alterado: agora grava job na fila Postgres, não faz chamada HTTP diretamente durante o INSERT.
- Cron `swapstay-push-dispatch` executa a cada minuto e invoca `push-dispatch` com segredo guardado no Vault.
- Edge Function `push-dispatch` v11 ACTIVE: processamento em lote, ledger por subscription, tratamento 404/410, retry exponencial com limite, horário silencioso e dead-letter para falhas operacionais repetidas.
- Código-fonte versionado em `supabase/functions/push-dispatch/index.ts`.
- Testes realizados: enqueue por trigger dentro de transação (rollback), fluxo de notificação sintética sem subscription, chamada do worker HTTP 200 e fluxo de DLQ dentro de transação (rollback). Nenhum push real foi enviado durante os testes.
- Sem teste real de entrega/abertura em dispositivo inscrito; FCM/APNs nativos e e-mail continuam fora do escopo implementado.


## Correção complementar de ciclo de vida Push — 26/12/2026
- Criada migration push_delivery_lifecycle_audit: public.push_delivery_events, RLS restritivo, grants service_role, índices e trigger queued após INSERT de notificação.
- Edge Function push-register v3 ACTIVE: valida JWT internamente, valida subscription Web Push e faz upsert pelo endpoint com service_role.
- Edge Function push-track v3 ACTIVE: valida JWT, verifica ownership da notificação e registra opened.
- Frontend passou a chamar push-register em vez de escrever diretamente em push_subscriptions.
- Service Worker envia evento de abertura à página ativa; frontend chama push-track.
- Worker push-dispatch v13 ACTIVE registra processing, provider_accepted, invalid_token e retry_scheduled.
- Código versionado no GitHub. Ainda não foi realizado E2E autenticado nem teste de entrega/abertura real em dispositivo. FCM/APNs não configurados.
- O tracking de clique depende de uma página SwapStay ativa/focada no momento do clique; abertura de nova janela precisa de validação E2E.
- Migration e Edge Functions aplicadas/deployadas no Supabase. Frontend commitado no GitHub; deploy Cloudflare ainda precisa ser confirmado.

## Roadmap do produto
- Criado docs/ROADMAP-SwapStay-Product-Execution.md com sprints S0–S8, backlog MoSCoW, User Stories, critérios de aceite, KPIs, dependências e Definition of Done.

- Evolução adicional: public.push_device_states e push_subscriptions.device_id registram estado por instalação. push-register v3 persiste permissão negada/default e falha de registro; push-dispatch v13 marca instalação como unregistered em endpoint expirado 404/410.


## Correção da Central de Push e navegação Club — 26/12/2026
- Diagnóstico do fluxo: o formulário de preferências podia salvar `push_enabled=true` após a permissão do navegador sem criar/confirmar a inscrição Web Push real. Agora o salvamento chama o fluxo completo de registro do dispositivo.
- `index.html`: botão **Configurar notificações** na central de notificações; painel de recuperação abre de forma síncrona por listener delegado na fase de captura; apresenta estado `default/granted/denied/unsupported` e instruções para Chrome/Edge.
- `Notification.requestPermission()`, Service Worker, leitura/criação de subscription e registro no backend têm timeouts e mensagens de fallback. A página não tenta forçar navegação para páginas internas do navegador, algo que Web APIs não permitem.
- A aplicação atual é HTML/JavaScript estático com event delegation; não há React no frontend principal.
- Club foi adicionado como quarto item do menu lateral e também da navegação móvel. O destino abre a página inicial e rola até a seção de Clubs.
- Commits frontend: `aaa64193eeedf12bb99808ae5a5bce460e992404`, `18e00ee5f4025a166e225adbf48df7d31ee5dfa1`, `512a0043566e455aabc89348251238e49aef15c2`.
- Validação Push no banco: no momento da checagem, `push_subscriptions`, `push_device_states` e `notification_preferences` estavam vazias. Portanto, não foi possível enviar um teste real ao navegador/conta; a entrega física e abertura continuam pendentes de inscrição e E2E autenticado.
- O commit GitHub foi confirmado; o deploy público Cloudflare e o teste visual autenticado ainda não foram confirmados.

## Luma — pesquisa autônoma de conhecimento de baixo risco a cada 5 minutos
- Nova Edge Function `luma-autonomous-research` v4 ACTIVE, separada do Gemini e sem acesso a dados de membros.
- Cron `luma-autonomous-web-research`, jobid 6, ativo em `*/5 * * * *`.
- O ciclo alterna fontes públicas allowlisted: Ministério do Turismo, ADIT, Caio Calfat, Airbnb News e Wyndham Corporate News. Só captura título/descrição pública curta e URL; não copia artigos completos.
- Conteúdo fora do escopo de conhecimento de atendimento (preços, investimentos, contratos, litígios, regulação, fraude) é descartado. Conteúdo aceito é publicado automaticamente como conhecimento de referência com fonte, autoridade e revisão futura.
- A ingestão usa `luma_knowledge_documents`; o teste de recuperação por `luma_search_knowledge` retornou documentos recém-publicados de Caio Calfat, Airbnb e Wyndham. Nenhuma informação pessoal foi usada.
- A autonomia pode incorporar conhecimento público de baixo risco; alterações de código, políticas, permissões, dados privados, mensagens, reservas, pagamentos ou ações em nome de membros continuam fora do escopo automático e exigem autorização.
- O scheduler de avaliação comportamental baseado em Gemini permanece separado no intervalo anterior; este novo ciclo de pesquisa web roda independentemente dele.


## Visibilidade global dos SwapStay Clubs — atualização
- Commit frontend: `b3f0a5ded13df21f54d2e65e1e426220c838b0da`.
- Atalho permanente **Clubs** inserido no cabeçalho global, visível em todas as rotas do shell autenticado, com adaptação responsiva.
- Home/Feed exibe boas-vindas aos Clubs para visitante e para usuário autenticado que ainda não participa de nenhum clube.
- A verificação de participação consulta apenas `swapstay_club_members`; falha de consulta mantém o destaque visível (fail-open), nunca oculta Clubs por erro.
- Rota `clubs` agora abre diretamente a experiência de comunidades em `community()`; corrige o destino anterior que tentava rolar até um painel inexistente na Home.
- A tela de comunidade consulta o catálogo `swapstay_clubs` ativo sem depender de consentimento de personalização da Luma nem de flags de perfil. Personalização continua opcional e separada da descoberta pública.
- Testes estáticos de código confirmaram atalho global, banner, comportamento fail-open, rota e consulta do catálogo. Não foi executado teste visual/browser autenticado nem confirmado deploy Cloudflare.


## Continuidade — tela em branco, Luma visitante e Clubs 2.0 (26/12/2026)
- Criada branch isolada `fix/blank-screen-luma-clubs-2026-12-26`; nenhuma alteração foi sobrescrita diretamente em `main`.
- **Causa raiz confirmada da tela em branco:** erro de sintaxe `SyntaxError: Unexpected token 'else'` no encadeamento da rota `clubs` em `go(p)`. A chamada `await community()` não estava delimitada corretamente antes do próximo `else if`; o script principal inteiro falhava ao compilar. Corrigido com bloco explícito.
- Corrigida também a permissão de navegação para visitante na rota `clubs` e a restauração da rota após reload.
- Criado Command Center dos Clubs: indicadores reais, radar de destinos com base em publicações/ofertas, destaques de contribuição calculados por curtidas/comentários, Flash Swaps com anúncios ativos disponíveis ao membro e ofertas contextuais abaixo de publicações compatíveis.
- Realtime dos Clubs agora atualiza para novas publicações, stories, comentários, anúncios e memberships; callbacks usam debounce e consideram as rotas `clubs` e `community`.
- O radar atual é uma lista/chips, não um mapa geográfico. O schema atual tem `posts.location` como texto e não tem coordenadas em `resorts`; o mapa real exige geocodificação de destinos verificados e agregação sem rastrear a localização física dos membros.
- A Luma visitante foi atualizada para consultar apenas anúncios públicos com `status=active`, devolver fotos/links/datas que existirem e exibir cartões de oferta no chat. O backend não fornece dados de proprietários, reservas privadas, CRM ou mensagens.
- Edge Function `swapstay-luma-visitor` está ACTIVE v13; código-fonte versionado em `supabase/functions/swapstay-luma-visitor/index.ts`. A consulta de marketplace é filtrada pelo destino mais recentemente mencionado no histórico; quando não há correspondência, não inventa ofertas.
- Estado real do marketplace consultado durante a implementação: 1 anúncio ativo, Porto Alto Resort / Porto de Galinhas–PE, sem datas publicadas e sem fotos cadastradas. A Luma deve apresentar o anúncio sem inventar datas ou imagem; disponibilidade final precisa ser confirmada na página do anúncio.
- Adicionado `scripts/validate-inline-js.mjs` e workflow `.github/workflows/validate-swapstay.yml` para impedir commits com erro de sintaxe nos scripts inline.
- Validação manual desta branch: os 7 scripts inline foram parseados com sucesso; marcadores da rota pública, restauração, Command Center, ofertas contextuais e realtime foram encontrados.
- PRD completo criado em `docs/PRD-SwapStay-Clubs-2.0-Command-Center.md`, incluindo mapa geográfico, Flash Swaps, reputação, desafios, match engine, publicação de semanas, segurança, performance, métricas e prompt mestre.
- **Não foi feito teste E2E visual em navegador nem deploy Cloudflare nesta rodada.** A branch precisa passar o workflow e o smoke test antes de ser incorporada/publicada. Supabase Edge Function foi deployada separadamente.

- A implementação foi incorporada à branch `main` pelo PR #1 (merge commit `7988f35b7c98918a305b906cd04a59be4b5b67c6`). O workflow GitHub Actions de validação dos scripts inline concluiu com sucesso no PR.
- Após o merge, o HTML de `main` foi novamente baixado e os 7 scripts inline passaram pelo parser. O deploy Cloudflare Pages continua sem confirmação externa e não foi possível executar teste visual no navegador nesta sessão.

- Complemento Luma visitante: além das ofertas ativas, o backend retorna resorts encontrados no catálogo público com fotos reais, descrição e site oficial quando cadastrados. A interface exibe cartões com link interno `?openResort=<id>`; a rota de detalhes agora abre diretamente para visitantes e membros. Isso separa visualmente “resort no catálogo” de “semana disponível”.
- O frontend passou novamente pelo parser após a inclusão dos cartões do catálogo; 7 scripts inline sem erros. A Edge Function está ACTIVE v12 e seu código atualizado foi sincronizado ao GitHub.

- Luma visitante v13: quando não há semana ativa correspondente, ainda apresenta resorts do catálogo público com fotos reais e links para detalhes, deixando explícito que catálogo não é disponibilidade. Se o empreendimento exato não existe no catálogo, deve dizer isso e mostrar apenas alternativas retornadas na mesma região. Código sincronizado no GitHub.


## Continuidade — mapa geográfico e match bilateral (26/12/2026)
- Preservada a implementação anterior de Clubs, Luma, Push e proteção de sintaxe.
- Banco atualizado com colunas `resorts.latitude/longitude/geo_precision/geo_source/geo_updated_at` e `listings.desired_resort_ids/desired_regions/date_flexibility_days`; índices para consulta geográfica e preferências de match.
- Criado RPC agregado `swapstay_public_destination_map`, com retorno público apenas de resort/cidade/coordenadas e contagens agregadas de anúncios ativos e publicações públicas. Não retorna IDs de membros, localização de pessoas, reservas ou propostas.
- Criada Edge Function `swapstay-geocode-destinations` ACTIVE v7. Ela consulta registros de resorts sem coordenadas/tentativa anterior (catálogo e operacionais), processa até seis cidades por chamada e grava centro da cidade/município apenas quando cidade, país e estado correspondem exatamente ao resultado Open-Meteo/GeoNames. Inclui aliases de município documentados (ex.: Porto de Galinhas → Ipojuca) com precisão `municipality_center`. Registra destinos sem correspondência para não bloquear os próximos lotes. Não representa a entrada exata do resort. A interface chama a função ao abrir Clubs; o primeiro lote foi executado e os demais registros foram processados em lotes controlados via pg_net.
- O mapa Leaflet/OpenStreetMap está integrado ao Command Center dos Clubs, com pins agregados por cidade, contagem de resorts/ofertas/publicações (incluindo localização textual voluntária em posts públicos), legenda e lista acessível de destinos. Se o mapa externo não carregar, a interface mantém o radar em lista.
- Estado dos dados após geocodificação controlada: 159 de 193 registros de resorts possuem coordenadas verificadas, distribuídas em 97 cidades; 34 registros foram marcados como sem correspondência exata e ficam fora do mapa. O RPC retorna 152 destinos/resorts visíveis (catálogo ou vinculados a oferta ativa). A oferta ativa Porto Alto Resort, em Porto de Galinhas, aparece no mapa com centro municipal de Ipojuca, precisão `municipality_center`.
- Publicação de semanas: o fluxo já existente foi preservado. A publicação de ofertas de troca agora coleta destinos desejados e flexibilidade de datas; aluguel continua sem exigir preferências de troca.
- Criado RPC `swapstay_find_exchange_matches` para match bilateral. Só retorna oportunidades quando ambas as partes desejam o destino uma da outra, as semanas estão disponíveis, os anúncios estão ativos e as datas respeitam a flexibilidade declarada. O resultado traz score e motivos explicáveis, sem expor dados privados do outro cotista.
- Em “Minhas semanas”, ofertas de troca ativas passam a exibir “Ver matches”. Resultados são apresentados em modal; não envia proposta automaticamente.
- Helpers privilegiados ficam em `app_private`; wrappers públicos são SECURITY INVOKER. Security Advisor deixou de reportar os dois novos RPCs como SECURITY DEFINER expostos. Os avisos anteriores do projeto continuam existentes e não foram alterados.
- Migration espelhada em `supabase/migrations/20261226193000_clubs_map_and_reciprocal_exchange_match.sql`; fonte da Edge Function versionada em `supabase/functions/swapstay-geocode-destinations/index.ts`.
- Parser dos 7 scripts inline passou após as alterações. Ainda falta teste E2E com duas contas e semanas de teste autorizadas, smoke test visual desktop/mobile e confirmação do deploy Cloudflare Pages.


## Complemento — Flash Swaps públicos para visitantes (26/12/2026)
- Criado RPC `swapstay_public_flash_swaps` com payload sanitizado: apenas dados de anúncio ativo e semana disponível (tipo, título, preço quando aluguel, resort, cidade, datas e capa). Não retorna proprietário, perfil, reserva ou proposta.
- A rota Clubs agora carrega esse RPC também para visitantes; membros continuam usando o RPC autenticado existente.
- Teste SQL do RPC público retornou o anúncio ativo Porto Alto Resort, em Porto de Galinhas–PE, de 24/02/2027 a 03/03/2027, com foto de capa cadastrada. O preço é nulo porque é uma oferta de troca.
- Migration espelhada em `supabase/migrations/20261226196000_public_sanitized_flash_swaps_for_visitor_clubs.sql`.
- Os três RPCs públicos novos/atualizados (mapa, Flash Swaps e wrapper de match autenticado) estão como SECURITY INVOKER; o Security Advisor não reporta novos avisos de SECURITY DEFINER exposto.

- Em “Minhas semanas”, anúncios de troca antigos sem preferências agora mostram “Definir destinos”; o cotista pode editar cidades/estados desejados e flexibilidade sem republicar a oferta. Só depois disso o botão “Ver matches” aparece.
- A geocodificação controlada terminou os lotes disponíveis: 159/193 registros com coordenadas verificadas, 97 cidades distintas; 34 registros sem correspondência exata ficam fora do mapa. O RPC de mapa retorna 152 registros visíveis (catálogo + resorts com oferta ativa).
