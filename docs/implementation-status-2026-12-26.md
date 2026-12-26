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
- `push-dispatch` permanece ativa na versão 9 (inspecionada nesta rodada).
- Trigger de match em `listings` respeita `match_alerts_enabled` (default compatível com membros antigos: true quando não há registro).
- Trigger de posts em Clubs respeita `in_app_enabled` e o opt-in do próprio Club.
- Se o membro tiver registro de preferências e push estiver desligado, a função marca o push como ignorado sem enviá-lo.
- Limite configurado é aplicado como teto móvel de 24 horas.
- Push de `listing_match` também respeita o opt-out específico de alertas de match.
- Contas sem registro de preferências preservam o comportamento anterior.
- Horário silencioso ainda está salvo na central, mas não é aplicado no worker. Requer mecanismo de reprogramação/retry para não descartar alertas durante o silêncio.
- Criada `public.push_delivery_attempts` para registrar status/tentativas por notificação e dispositivo; RLS habilitado, sem grants para `anon`/`authenticated`, acesso `service_role`.
- A tabela ainda não está conectada ao worker v9; não há retry automático nem telemetria de abertura implementados.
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
- Supabase: tabela e coluna implantadas; `push-dispatch` v9 ACTIVE.
- SHA atual do `index.html` no GitHub: `2a680145a45937cb1dd43a8a8c4c8e5bf0205aed`.
- **Cloudflare Pages ainda não foi confirmado como atualizado.** O código no GitHub e o deploy público são estados separados.
- Não foi realizado teste E2E autenticado em navegador nesta rodada.

## Pendências para fechar o ciclo
1. Configurar provedor de e-mail, autenticação do domínio, bounce/complaint e descadastro antes de ativar envio.
2. Implementar fila/reagendamento para respeitar horário silencioso sem perder alertas.
3. Conectar o worker push a preferências por tipo de notificação e garantir teste com dispositivo inscrito.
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
