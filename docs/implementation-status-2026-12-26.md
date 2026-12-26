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
- Edge Function push-register v1 ACTIVE: valida JWT internamente, valida subscription Web Push e faz upsert pelo endpoint com service_role.
- Edge Function push-track v1 ACTIVE: valida JWT, verifica ownership da notificação e registra opened.
- Frontend passou a chamar push-register em vez de escrever diretamente em push_subscriptions.
- Service Worker envia evento de abertura à página ativa; frontend chama push-track.
- Worker push-dispatch v12 ACTIVE registra processing, provider_accepted, invalid_token e retry_scheduled.
- Código versionado no GitHub. Ainda não foi realizado E2E autenticado nem teste de entrega/abertura real em dispositivo. FCM/APNs não configurados.
- O tracking de clique depende de uma página SwapStay ativa/focada no momento do clique; abertura de nova janela precisa de validação E2E.
- Migration e Edge Functions aplicadas/deployadas no Supabase. Frontend commitado no GitHub; deploy Cloudflare ainda precisa ser confirmado.

## Roadmap do produto
- Criado docs/ROADMAP-SwapStay-Product-Execution.md com sprints S0–S8, backlog MoSCoW, User Stories, critérios de aceite, KPIs, dependências e Definition of Done.

- Evolução adicional: public.push_device_states e push_subscriptions.device_id registram estado por instalação. push-register v3 persiste permissão negada/default e falha de registro; push-dispatch v13 marca instalação como unregistered em endpoint expirado 404/410.
