# SwapStay — Roadmap de Produto e Backlog de Execução
**Versão:** 1.0 | **Data:** 26/12/2026  
**Status:** plano de execução. Itens não marcados como implementados são backlog.

## 1. Direção do produto

SwapStay é uma comunidade gratuita de viagens com marketplace de semanas, aluguel e troca. O ciclo principal é:

**Descobrir → participar de Clubes → publicar ou encontrar oportunidade → gerar match → conversar → negociar → concluir estadia → avaliar → voltar à comunidade.**

Princípios:
- Feed, Clubes, publicação, busca, match e conversas essenciais permanecem gratuitos.
- Verificação reduz incerteza, mas não garante risco zero, titularidade de cota ou cumprimento contratual.
- Avaliações só podem nascer de estadias elegíveis e concluídas.
- Push, e-mail e mensagens respeitam consentimento, preferências por canal, Clube, horário silencioso e limites.
- Chamados críticos precisam de trilha de auditoria, responsável, prazo e escalonamento humano.
- Métricas medem comportamento real sem coletar conteúdo privado desnecessário.

## 2. Estado atual confirmado na auditoria

### Já existe no banco/backend
- Marketplace: resorts, ownerships, weeks, listings, exchange_requests e rental_bookings.
- saved_searches e base de alertas de match.
- Clubes em swapstay_clubs e swapstay_club_members, incluindo notification_opt_in.
- Preferências gerais em notification_preferences: push, in-app, match, digest, e-mail, quiet hours, timezone e limite diário.
- Web Push com push_subscriptions, VAPID, push_delivery_attempts, PGMQ, Cron e push-dispatch.
- Verificação em verification_requests, com campos de consentimento, método, provedor e estado.
- Estruturas privadas para sessões de verificação e eventos de webhook.
- Avaliações cruzadas em user_reviews, respostas e políticas que restringem criação a participantes elegíveis de aluguel/troca concluídos.
- Confirmação bilateral de conclusão de aluguel/troca e prompts de avaliação.
- luma_support_cases e painel interno de atendimento Luma/CRM.
- user_events e luma_analytics_events, que ainda não equivalem a um modelo completo de Product Analytics.

### Implementado nesta frente de Push
- Criada public.push_delivery_events com RLS restritivo, índices e acesso de serviço.
- Trigger registra queued quando uma notificação é criada.
- Edge Function push-register v3: valida sessão, valida subscription Web Push e persiste via backend privilegiado.
- Edge Function push-track v3: valida sessão, confirma que a notificação pertence ao usuário e registra abertura.
- Frontend atualizado para registrar subscription via push-register.
- sw.js envia evento de abertura para a página ativa.
- push-dispatch v13 registra processing, provider_accepted, invalid_token e retry_scheduled.
- Código versionado no GitHub e Edge Functions implantadas no Supabase.

### Ainda não comprovado ou pendente
- Teste E2E autenticado de registro, push real e abertura em navegador inscrito.
- FCM Android e APNs/iOS não configurados; transporte atual segue Web Push/VAPID.
- E-mail depende de provedor, autenticação de domínio e política de bounce/descadastro.
- Didit depende de credenciais, workflow e revisão jurídica de biometria/privacidade.
- Deploy do frontend no Cloudflare Pages precisa ser confirmado separadamente do commit no GitHub.
- DAU/MAU, conversão de match e tempo de fechamento precisam de eventos e definições consistentes.
- Dashboard do usuário precisa consolidar jornadas e estados num único lugar.
- SAC e disputas precisam de fluxo operacional completo, SLA, escalonamento e resolução.

## 3. Roadmap por sprints

Estimativa: sprints de 1–2 semanas, conforme tamanho da equipe.

| Sprint | Objetivo | Entregáveis | MoSCoW |
|---|---|---|---|
| S0 | Estabilizar fundação | E2E Web Push, segurança RLS, deploy frontend | Must |
| S1 | Fechar confiança | Etapas de identidade, estados, revisão jurídica e fallback manual | Must |
| S2 | Reputação pós-estadia | Convites bilaterais, prazo, resposta e moderação | Must |
| S3 | Dashboard do membro | Visitas, propostas, aluguéis, trocas, viagens e pendências | Must |
| S4 | Preferências por Clube e canais | Opt-in por Clube, push/e-mail/in-app, pausa e digest | Must |
| S5 | SAC e disputas | Chamados, evidências, SLA, escalonamento e resolução | Must |
| S6 | Product Analytics | Eventos, funis, DAU/MAU, conversão e tempo de fechamento | Must |
| S7 | Multicanal nativo | FCM Android, iOS/APNs, renovação e monitoramento | Should |
| S8 | Otimização | Experimentos, ranking e reengajamento | Could |

### Sprint 0 — Estabilização técnica
- Executar teste real com conta autenticada e navegador inscrito.
- Testar permissão granted/denied, subscription ausente, endpoint 410, timeout e retry.
- Confirmar que push-register não aceita identidade enviada pelo cliente.
- Confirmar que push-track rejeita notificação de outro usuário.
- Verificar logs, DLQ e ausência de tokens/segredos.
- Confirmar deploy Cloudflare e comparar SHA implantado com main.

Saída: checklist E2E aprovado e relatório de lacunas.

### Sprint 1 — Confiança e identidade
Estados propostos: not_started → consent_pending → pending_provider → processing → verified. Saídas: action_required, rejected, expired, cancelled e manual_review.

1. Perfil básico e contato confirmado.
2. Consentimento específico para verificação e, se necessário, biometria.
3. Sessão com provedor externo; documento/selfie nunca passam pela Luma.
4. Webhook autenticado, idempotente e associado à sessão correta.
5. Resultado explicado; reenvio ou revisão manual quando permitido.

Critério: mostrar exatamente o que foi verificado, por quem e quando. Não usar profiles.is_verified como selo genérico se a verificação estiver incompleta.

### Sprint 2 — Avaliações cruzadas
- Após confirmação bilateral, criar prompt para ambos.
- Avaliar comunicação, pontualidade, clareza das condições e experiência como anfitrião/hóspede.
- Permitir resposta pública sem dados pessoais.
- Moderar abuso, ameaça, conteúdo privado ou retaliação.
- Limitar lembretes e prazo de submissão.
- Distinguir avaliação de pessoa, resort e transação.

Já existe fundação de elegibilidade e prompts; foco em validar interface, prazo, moderação e fluxo completo com duas contas.

### Sprint 3 — Dashboard do membro
Centro de comando pessoal:
- **Visibilidade:** visitas ao perfil e anúncios, período e origem agregada; não revelar identidade de visitantes sem consentimento.
- **Minhas propostas:** recebidas/enviadas, status, contraparte, próxima ação e histórico.
- **Aluguéis:** pedidos, confirmação, pagamento apenas se houver integração, estadia, cancelamento e conclusão.
- **Trocas:** propostas, semanas oferecidas, contrapropostas, aceite, conclusão e avaliação.
- **Minhas semanas/anúncios:** ativo, pausado, reservado, expirado e pendências.
- **Viagens:** histórico e próximas estadias.
- **Confiança:** status de verificação e avaliações.
- **Notificações:** preferências globais e por Clube/canal.

Cada cartão aponta para uma ação concreta. Não exibir zero quando o dado não é coletado; usar “Ainda não disponível”.

### Sprint 4 — Preferências por Clube e multicanal
- Manter swapstay_club_members.notification_opt_in como preferência por Clube.
- UI de cada Clube com toggle independente.
- Centro geral com push, e-mail, in-app, match e resumo comunitário.
- Pausar tudo por período; respeitar quiet hours, timezone e teto diário.
- E-mail só após provedor e consentimento configurados.
- Web Push permanece; FCM/APNs entram como expansão.

Ser membro de um Clube não significa consentir automaticamente com push.

### Sprint 5 — SAC e resolução de disputas
Categorias: acesso/cadastro/verificação; anúncio/disponibilidade; troca/aluguel; pagamento/reembolso (quando aplicável); comportamento/fraude; privacidade/conta.

Estados: open → triage → in_progress → waiting_user → escalated → resolved → closed.  
Prioridades: low, normal, high, critical.

- luma_support_cases permanece como entidade de atendimento.
- Abertura explícita pelo membro ou por regra de risco/consentimento.
- requires_human=true para fraude, ameaça, segurança, disputa financeira, privacidade ou falha de identidade.
- Linha do tempo, responsável, SLA e resolução.
- Anexos em bucket privado com acesso por caso.
- Usuário acompanha status e responde sem ver notas internas.
- CRM mostra fila, prioridade, idade do caso e escalonamento.
- Não prometer mediação, reembolso ou garantia sem política e operação definidas.

### Sprint 6 — Product Analytics
Eventos mínimos:
signup_completed, profile_completed, club_joined, club_post_created, listing_created, listing_published, search_saved, match_created, match_alert_opened, listing_viewed, exchange_requested, rental_requested, proposal_accepted, stay_started, stay_completed, review_submitted, support_case_opened, push_provider_accepted e push_opened.

Campos comuns: event_id, event_name, user_id pseudonimizado na camada analítica, session_id, occurred_at, source, entity_type, entity_id e properties allowlisted. Não incluir chat, CPF, documento, tokens ou dados sensíveis.

KPIs:
- **DAU:** usuários distintos com evento de valor qualificado por dia; excluir bots, health checks e mera abertura automática.
- **MAU:** usuários distintos com evento qualificado em janela móvel de 30 dias.
- **DAU/MAU:** stickiness mensal.
- **Match-to-view:** matches visualizados / matches criados.
- **Match-to-request:** solicitações válidas / matches criados.
- **Request-to-accept:** propostas aceitas / solicitações válidas.
- **Tempo de fechamento:** mediana entre solicitação e aceite final; separar aluguel e troca.
- **Completion rate:** estadias concluídas / solicitações aceitas elegíveis.
- **Review rate:** estadias com avaliação / estadias elegíveis.

Preferir mediana e percentis p75/p90 para tempo de fechamento, não apenas média.

### Sprint 7 — FCM/APNs
- Registrar dispositivo e plataforma sem misturar com Web Push.
- Renovar tokens em callbacks nativos e sincronizar após login.
- Adaptadores por provedor, erros tipados, backoff e circuit breaker.
- Payload versionado e deep links internos.
- Testes foreground/background em Android e iOS.
- Só declarar delivered com confirmação confiável do cliente; resposta positiva do gateway significa provider_accepted.

### Sprint 8 — Otimização
- Feed com diversidade e relevância.
- Recomendações de Clubes baseadas em preferências consentidas.
- Digest comunitário opcional.
- Experimentos A/B com guardrails: denúncias, opt-out, bloqueios e qualidade do match.
- Reengajamento contextual e frequência controlada.

## 4. Backlog priorizado — User Stories e critérios de aceite

### EPIC A — Confiança e reputação

**US-TRUST-01 — Verificação em etapas**  
Como membro, quero saber quais etapas faltam para verificar meu perfil.

Aceite:
- Estado e próxima ação visíveis no perfil.
- Consentimentos têm versão, data e finalidade.
- Sessão do provedor associada ao usuário autenticado no backend.
- Webhooks autenticados e idempotentes.
- Falha do provedor não marca o usuário como verificado.
- Documentos e biometria não são enviados à Luma nem a analytics.

MoSCoW: **Must**. Dependência: credenciais/workflow do provedor e revisão jurídica.

**US-TRUST-02 — Revisão manual**  
Como membro com verificação pendente, quero solicitar revisão ou corrigir dados.

Aceite:
- action_required informa instrução sem expor detalhes internos do provedor.
- Caso manual vai a operador autorizado.
- Alterações de status geram auditoria.
- Só operador autorizado conclui/rejeita.

MoSCoW: **Should**.

**US-REV-01 — Avaliação bilateral pós-estadia**  
Como participante de estadia concluída, quero avaliar a outra parte.

Aceite:
- Apenas participantes elegíveis podem avaliar.
- Fluxo abre após conclusão conforme regra bilateral existente.
- Uma avaliação por autor e transação.
- O outro participante recebe convite equivalente.
- Resposta/moderação não alteram vínculo original.
- Status pendente, enviada ou encerrada é visível.

MoSCoW: **Must**.

### EPIC B — Dashboard do usuário

**US-DASH-01 — Resumo da conta**  
Como membro, quero ver viagens, propostas, anúncios e pendências em um painel.

Aceite:
- Dados limitados ao usuário autenticado por RLS.
- Estados vazios claros.
- Atualizações de proposta refletem sem duplicação.
- Datas, modalidade e status consistentes com tabelas transacionais.

MoSCoW: **Must**.

**US-DASH-02 — Visitas e desempenho**  
Como anunciante, quero entender a visibilidade dos meus anúncios e perfil.

Aceite:
- Registrar visualizações com deduplicação por sessão/janela.
- Exibir totais agregados por período.
- Não revelar visitante individual sem consentimento.
- Diferenciar visualização de perfil e anúncio.

MoSCoW: **Should**. Dependência: instrumentação e política de privacidade.

**US-DASH-03 — Gestão de propostas**  
Como membro, quero acompanhar propostas de troca/aluguel e saber qual ação falta.

Aceite:
- Separar recebidas e enviadas.
- Mostrar pendente, aceita, recusada, cancelada e concluída.
- Exibir próxima ação e última atualização.
- Mutação de estado somente por RPC/fluxo validado.

MoSCoW: **Must**.

**US-DASH-04 — Histórico de viagens**  
Como membro, quero consultar estadias passadas e futuras.

Aceite:
- Incluir trocas e aluguéis vinculados à conta.
- Distinguir confirmada, em andamento, concluída e cancelada.
- Conclusão usa confirmação bilateral quando exigida.
- Estadia concluída dá acesso à avaliação elegível.

MoSCoW: **Must**.

### EPIC C — Clubes e alertas

**US-CLUB-01 — Preferência por Clube**  
Como membro, quero ativar/silenciar alertas daquele tema sem sair do Clube.

Aceite:
- Toggle usa swapstay_club_members.notification_opt_in.
- Preferência individual persistida.
- Desativar alertas não remove associação.
- Push respeita preferência do Clube e preferência global.
- Feed e alertas in-app seguem regra de produto documentada.

MoSCoW: **Must**.

**US-PUSH-01 — Ciclo de vida auditável**  
Como operador, quero rastrear fila, aceitação e abertura.

Aceite:
- Cada notificação registra queued e eventos posteriores disponíveis.
- provider_accepted não é apresentado como delivered.
- Token inválido é isolado por dispositivo.
- Retry e DLQ são rastreáveis.
- push-track só aceita notificação do usuário autenticado.

MoSCoW: **Must**. Backend implementado; E2E pendente.

### EPIC D — SAC e disputas

**US-SAC-01 — Abrir chamado**  
Como membro, quero abrir chamado e receber protocolo.

Aceite:
- Categoria, assunto e descrição curta.
- Chamado associado à conta autenticada.
- ID, status e confirmação apresentados.
- Dados sensíveis desencorajados/sinalizados.
- Retry/duplo clique não cria duplicata.

MoSCoW: **Must**.

**US-SAC-02 — Acompanhar atendimento**  
Como membro, quero acompanhar status e responder.

Aceite:
- Usuário vê apenas próprios chamados.
- Status e mensagens públicas têm linha do tempo.
- Notas internas não são expostas.
- Atualizações geram notificação conforme preferências.

MoSCoW: **Must**.

**US-SAC-03 — Escalonamento crítico**  
Como operador, quero identificar casos críticos e encaminhá-los a uma pessoa.

Aceite:
- Fraude, ameaça, privacidade e disputa financeira podem exigir humano.
- requires_human é aplicado por regra de backend.
- Prioridade, responsável, SLA e motivo são auditados.
- Caso crítico não é encerrado automaticamente pela Luma.

MoSCoW: **Must**.

**US-SAC-04 — Evidências privadas**  
Como membro, quero anexar evidências ao chamado sem expô-las publicamente.

Aceite:
- Bucket privado e URLs temporárias.
- Acesso validado por participante/operador.
- Tipo e tamanho limitados.
- Retenção e exclusão documentadas.

MoSCoW: **Should**.

### EPIC E — Product Analytics

**US-AN-01 — Eventos padronizados**  
Como equipe de produto, quero eventos consistentes para medir o funil.

Aceite:
- Schema versionado e nomes padronizados.
- Eventos críticos emitidos no backend.
- Idempotência por event_id.
- Campos sensíveis bloqueados por allowlist.
- Retenção e acesso documentados.

MoSCoW: **Must**.

**US-AN-02 — Retenção DAU/MAU**  
Como responsável pelo produto, quero acompanhar usuários ativos.

Aceite:
- Definição de ativo usa evento de valor qualificado.
- DAU, MAU e DAU/MAU têm timezone/janela definidos.
- Bots e usuários internos de teste excluídos.
- Dashboard mostra tendência e coortes.

MoSCoW: **Must**.

**US-AN-03 — Conversão do Match**  
Como equipe de marketplace, quero saber quantos matches viram solicitações e negócios aceitos.

Aceite:
- Funil match → visualização → solicitação → aceite → conclusão.
- Separar aluguel e troca.
- Deduplicar eventos e identificar versão da oferta.
- Relatar por destino, Clube e modalidade sem expor identidade.

MoSCoW: **Must**.

**US-AN-04 — Tempo de fechamento**  
Como responsável de produto, quero medir tempo entre solicitação e aceite.

Aceite:
- Usar timestamps transacionais.
- Exibir mediana, p75 e p90.
- Excluir cancelamentos da métrica de fechamento e reportá-los separadamente.
- Separar troca e aluguel.

MoSCoW: **Must**.

## 5. Definições de KPI e guardrails

| KPI | Fórmula/definição | Frequência |
|---|---|---|
| DAU | Usuários distintos com evento qualificado no dia | Diário |
| MAU | Usuários distintos com evento qualificado em 30 dias | Diário |
| DAU/MAU | DAU médio do período / MAU | Semanal/mensal |
| Match view rate | Matches visualizados / matches criados | Semanal |
| Match request rate | Solicitações válidas / matches criados | Semanal |
| Request acceptance | Solicitações aceitas / solicitações válidas | Semanal |
| Time to close | Mediana de accepted_at - requested_at | Semanal |
| Completion rate | Estadias concluídas / estadias aceitas elegíveis | Mensal |
| Review coverage | Estadias com avaliação / estadias elegíveis | Mensal |
| Support SLA | Casos respondidos dentro do SLA / casos elegíveis | Diário |
| Push acceptance | Push aceitos pelo provedor / tentativas válidas | Diário |
| Push open rate | Aberturas / push aceitos | Semanal |

Guardrails: opt-out e permissão negada; denúncias/bloqueios/disputas por 100 transações; anúncios inconsistentes; falhas e tempo de verificação; idade p95 da fila e tamanho da DLQ; chamados críticos fora do SLA.

## 6. Dependências e riscos

1. Verificação: fornecedor e credenciais ainda não configurados; não ativar biometria até revisão jurídica.
2. Pagamentos: não assumir captura, reembolso ou custódia sem integração e política próprias.
3. Push nativo: requer projetos Firebase/APNs, credenciais e testes físicos.
4. Analytics: não usar eventos de Luma como fonte única de métricas do produto.
5. Dashboard: evitar consultas N+1; criar views/RPCs agregadas e índices após medir.
6. Suporte: definir equipe, horários, SLAs, política de disputa e autoridade de resolução.
7. Privacidade: visitas agregadas; logs sem CPF, biometria, conteúdo de chat ou tokens.

## 7. Definition of Done

Uma história só é concluída quando:
- Migração revisada e aplicada.
- RLS, grants e funções privilegiadas testados.
- Frontend integrado com estados vazios e erros.
- Teste com duas contas quando houver interação entre membros.
- Eventos analíticos e logs necessários presentes.
- Acessibilidade e mobile verificados.
- Documentação e status atualizados.
- Deploy Cloudflare/Supabase confirmado separadamente.
- Itens dependentes de credencial ou política não são apresentados como ativos.

## 8. Ordem recomendada

1. S0: E2E Push e segurança.
2. S1 + S2: confiança e reputação.
3. S3: Dashboard unificado.
4. S4: preferências por Clube e canais.
5. S5: SAC e disputas.
6. S6: Product Analytics e funis.
7. S7: FCM/APNs.
8. S8: otimização e crescimento.

**Resultado esperado:** uma oportunidade publicada encontra a pessoa certa, gera negociação rastreável, termina em estadia confirmada, produz reputação legítima e alimenta a próxima experiência da comunidade.


### Atualização de diagnóstico por dispositivo — 26/12/2026
- Criada public.push_device_states com estados permission_state (granted/denied/default/unknown) e registration_state (pending/active/blocked/failed/unregistered).
- push_subscriptions recebeu device_id para vincular a inscrição à instalação do navegador.
- push-register v3 persiste permissão negada/default, valida o identificador de instalação, registra falhas de persistência e substitui endpoint antigo somente após salvar o novo.
- Frontend cria/usa um device_id local e envia estado de permissão ao backend.
- push-dispatch v13 marca dispositivo como unregistered ao receber endpoint inválido 404/410.
- Ainda é necessário validar estes estados com navegador real e conta autenticada.


### Atualização — Push UX e autonomia de conhecimento da Luma (26/12/2026)
- S0: corrigido o vínculo entre a preferência Push e a inscrição real do dispositivo; painel de recuperação e timeouts Web API adicionados. Falta E2E em navegador autenticado e confirmação de deploy Cloudflare.
- Navegação: Club passou a ocupar a quarta posição no menu lateral e na navegação móvel.
- Luma: ciclo autônomo de pesquisa pública a cada cinco minutos, independente do Gemini, com allowlist de fontes, filtro de risco, deduplicação por URL e publicação somente de conhecimento de atendimento. Alterações operacionais e de sistema seguem com aprovação humana.
