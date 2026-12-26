# SwapStay — PRD de evolução do produto e arquitetura de notificações
**Versão:** 1.0  
**Data:** 26/12/2026  
**Status:** especificação de referência; itens marcados como "proposto" não devem ser considerados implantados.

## 1. Visão do produto

O SwapStay é uma comunidade de viagens gratuita, com marketplace de semanas e imóveis integrado à vida social. A pessoa pode entrar para descobrir destinos, participar de Clubes, compartilhar dicas e histórias; quando surgir uma oportunidade compatível, o produto aproxima inspiração e conversão sem transformar o feed em catálogo de anúncios.

Princípios:
- descoberta, comunidade, publicação, conversa e match permanecem gratuitos;
- monetização futura é opcional, contextual e não pode bloquear funcionalidades essenciais;
- nenhum selo de verificação promete risco zero ou substitui análise documental/contratual;
- notificações respeitam consentimento, preferências, horário silencioso e limites;
- não enviar CPF, documentos, tokens de autenticação ou dados sensíveis em payloads de push.

## 2. Objetivos e métricas

### Objetivos
1. Publicar semanas em poucos passos, com validação clara e sem prometer validação jurídica que não ocorreu.
2. Aumentar a participação recorrente em Clubes e no feed de inspiração.
3. Encontrar compatibilidades de troca/aluguel em background e avisar membros interessados.
4. Transformar alertas em visualização, conversa e solicitação, mantendo consentimento e rastreabilidade.
5. Fazer o sistema de push tolerante a falhas, idempotente, observável e recuperável.

### Métricas
- taxa de conclusão da publicação; tempo mediano de cadastro; anúncios rejeitados por inconsistência;
- matches qualificados por anúncio; taxa de alerta por match; taxa de abertura; conversão em solicitação;
- membros ativos em Clubes; posts/participante; retorno semanal;
- push por estado (queued, sent-to-provider, provider-accepted, opened, invalid, retry, failed);
- taxa de tokens inválidos, falhas transitórias, idade da fila p95, tentativas por entrega e opt-out.

Não confundir "provider accepted" com "delivered to device": Web Push/FCM/APNs nem sempre expõem confirmação confiável de exibição no aparelho.

## 3. Publicação e gestão de semanas

### 3.1 Fluxo de tela — Anunciar Semana
1. Membro autenticado abre **Anunciar Semana**.
2. Seleciona o empreendimento do catálogo integrado; pesquisa por nome, cidade ou região.
3. Seleciona tipo: semana de multipropriedade ou imóvel.
4. Informa início e fim exatos, modalidade **Trocar**, **Alugar** ou ambas se permitido pelo inventário.
5. Informa unidade/cota ou referência do imóvel, ocupação/capacidade e condições essenciais.
6. Confirma declaração de legitimidade e veracidade.
7. O sistema valida e mostra resumo; membro confirma publicação.
8. Oferta entra como ativa somente se as validações bloqueantes passarem.

### 3.2 Regras de negócio
- Data final deve ser posterior à inicial.
- Para semana de multipropriedade, exigir no mínimo 7 dias consecutivos conforme regra de produto definida para esta versão; a interpretação legal e exceções contratuais devem ser validadas por jurídico antes de serem anunciadas como regra legal universal.
- Bloquear datas passadas e conflitos com outra oferta ativa do mesmo inventário.
- Verificar se empreendimento existe e está ativo no catálogo.
- Verificar consistência entre tipo de anúncio, modalidade e campos obrigatórios.
- Cadastro declarado pelo usuário não significa validação do contrato, titularidade, disponibilidade do resort ou regras de intercâmbio.
- Não publicar dados de documentos; armazenar apenas referências/status de validação quando houver processo específico e consentido.
- Alterações relevantes em datas, modalidade ou inventário devem reexecutar validação e gerar evento de atualização.
- Cancelar/pausar anúncio deve retirar a oferta do matching futuro; solicitações já abertas seguem suas próprias regras.

### 3.3 Estados
`draft → validating → active → paused → expired`  
Saídas adicionais: `rejected`, `cancelled`, `under_review`.

### 3.4 Wireframe textual
```
[Anunciar Semana]
Empreendimento     [Buscar no catálogo       v]
Tipo               (Multipropriedade) (Imóvel)
Cota/unidade       [_________________________]
Disponibilidade    [dd/mm/aaaa] até [dd/mm/aaaa]
Modalidade         [x] Trocar  [ ] Alugar
Capacidade         [__] pessoas
Condições          [texto curto]
[x] Declaro que tenho legitimidade para anunciar...
[Validar disponibilidade]  [Salvar rascunho]
Resumo validado → [Publicar oferta]
```

## 4. Clubes de afinidade e feed unificado

### 4.1 Clubes
Clubes são comunidades temáticas: destinos de praia, frio/montanha, multipropriedade, viagens em família, aventura, gastronomia, entre outras.
- descoberta pública de Clubes ativos;
- entrada/saída explícita; regras e descrição visíveis;
- posts, comentários, reações e desafios semanais;
- opt-in de notificações por Clube;
- moderação, denúncia, bloqueio e rate limits;
- recomendação baseada em preferências declaradas, sem inscrição automática.

### 4.2 Desafios semanais
Entidade de desafio contém título, instrução, período, Clube, critérios de participação e status. Exemplos: melhor dica local, roteiro de 1 dia, foto favorita da viagem (com direito de uso confirmado pelo autor). Não criar competição com premiação financeira sem regulamento separado.

### 4.3 Feed unificado
O feed combina:
- posts orgânicos de membros e Clubes;
- dicas editoriais e desafios;
- cards de ofertas ativas relacionadas à região/empreendimento do conteúdo.

Regras:
- oferta patrocinada ou impulsionada, se existir futuramente, deve ser identificada;
- cards não devem interromper a leitura nem dominar o feed;
- só mostrar ofertas ativas e elegíveis; remover/atualizar cards quando oferta expirar, pausar ou for cancelada;
- respeitar privacidade, bloqueios, preferências e visibilidade do post;
- ranking deve priorizar relevância/recência/diversidade, não apenas conversão.

### 4.4 Wireframe textual
```
[Feed] [Seguindo] [Clubes]
[Stories / destaques de viagem]
[Escreva uma dica ou conte sua viagem...]

POST: "Fim de semana em..."
Autor · Clube Praia Nordeste
Foto / relato / comentários
[Curtir] [Comentar] [Salvar]

Oportunidade na região
[Foto do resort] Datas · Troca/Aluguel · Ver oferta
(identificado como oferta do marketplace)

[Desafio da semana] Compartilhe sua dica...
```

## 5. Motor de matchmaking

### 5.1 Evento de publicação
Ao ativar ou alterar oferta, persistir evento transacional/outbox:
`listing.published` ou `listing.updated`.
O evento inclui IDs e atributos normalizados, nunca tokens de dispositivo.

### 5.2 Matching em camadas
1. Elegibilidade: anúncio ativo, datas futuras, modalidade válida, sem conflito.
2. Filtros duros: modalidade compatível, região/destino ou empreendimento, datas/período, capacidade e restrições explícitas.
3. Preferências suaves: destino alternativo, faixa de datas flexível, estilo de viagem e afinidade de Clube.
4. Pontuação explicável: destino/empreendimento, sobreposição de datas, modalidade e preferências declaradas.
5. Deduplicação: um alerta por usuário/anúncio/versão de anúncio e janela configurada.
6. Persistência: criar notificação in-app e jobs por canal permitido.
7. Não alertar o proprietário da oferta, usuários bloqueados, quem já recusou ou quem desativou aquele tipo de alerta.

Clube é sinal de afinidade, não filtro obrigatório. Pertencer a um Clube não significa consentir com push/e-mail.

### 5.3 Idempotência
Chave recomendada: `(user_id, listing_id, listing_version, channel)`.
Eventos repetidos não criam duplicatas. Atualização material da oferta pode gerar novo match se a versão mudou e a preferência permitir.

## 6. Jornada Match to Conversion

1. Usuário recebe alerta com destino, datas e tipo de oportunidade; conteúdo mínimo, sem dados pessoais do anunciante.
2. Clique abre deep link interno e verifica autenticação/visibilidade atual.
3. Tela da oferta apresenta fotos, resort, datas, modalidade, condições, taxas conhecidas, restrições e status de disponibilidade.
4. CTA: **Solicitar troca** ou **Solicitar aluguel**, conforme modalidade ativa.
5. Antes de enviar, usuário revisa período, condições e mensagem; confirma intenção.
6. Backend revalida disponibilidade e estado do anúncio no momento da solicitação.
7. Cria solicitação idempotente, notifica anunciante e abre conversa/fluxo de negociação.
8. Alterações de status geram in-app e push/e-mail conforme preferências.
9. Fechamento exige aceite e condições explícitas; não presumir reserva ou pagamento apenas por abrir o alerta.

Wireframe:
```
[Oportunidade encontrada para você]
[Imagem] Resort · Cidade/UF
Datas: dd/mm → dd/mm | 7 noites
Modalidade: Troca / Aluguel
Condições e custos conhecidos
Disponibilidade atualizada em ...
[Solicitar troca] [Solicitar aluguel]
[Salvar] [Compartilhar]
```

## 7. Arquitetura de notificações — diagnóstico e correção

### 7.1 Estado observado no projeto em 26/12/2026
- Edge Function `push-dispatch` ativa na versão 11.
- Transporte atual: Web Push com VAPID e `web-push`; isso não é FCM/APNs nativo.
- Tabela `push_subscriptions` guarda endpoint, p256dh e auth.
- Preferências já existem em `notification_preferences`.
- Worker v11 usa claim de notificação e ledger por dispositivo em `push_delivery_attempts`, para tratar sucesso parcial sem reenviar aos dispositivos já aceitos.
- `pgmq` mantém a fila durável `swapstay_push_dispatch`; Cron chama o consumidor a cada minuto. Falhas operacionais repetidas vão para `swapstay_push_dlq` após oito leituras.
- Tentativas Web Push ficam registradas por subscription; endpoints 404/410 são removidos, erros transitórios recebem backoff, e quiet hours reagendam o job.
- Não há evidência de aplicativo nativo configurado com FCM/APNs. Não afirmar que o projeto já entrega push nativo.

### 7.2 Arquitetura alvo
```
listing.published
      |
      v
transactional outbox / pgmq (durável)
      |
      v
match worker → notifications (in-app)
      |
      +--> push jobs → channel adapter
      |                   +--> Web Push (VAPID)
      |                   +--> FCM (Android/Web nativo quando adotado)
      |                   +--> APNs (iOS nativo)
      |
      +--> email jobs → provedor de e-mail
      |
      v
delivery_attempts + logs + métricas
      |
      v
retry com backoff / DLQ / replay administrativo
```

Usar Supabase Queues (pgmq) para trabalho durável e Cron para acordar consumidores; `EdgeRuntime.waitUntil` é apropriado para tarefas curtas auxiliares, não deve ser a única fila de trabalho crítica. Mensagens da fila só são arquivadas/removidas após processamento bem-sucedido. Configurar visibility timeout acima do tempo normal de processamento e idempotência no consumidor.

### 7.3 Estados de entrega
`queued → processing → provider_accepted → opened`  
Alternativas: `retry_scheduled`, `invalid_token`, `permission_denied`, `permanent_failure`, `dead_letter`.

"Provider accepted" significa aceito pelo gateway; "opened" exige telemetria de clique. "Delivered" só pode ser afirmado se o provedor/plataforma oferecer callback confiável.

### 7.4 Matriz de falhas
| Falha | Detecção | Ação |
|---|---|---|
| Token expirado / endpoint 404 ou 410 | resposta do gateway Web Push | remover subscription; marcar invalid_token; pedir nova inscrição quando o membro voltar |
| FCM UNREGISTERED / APNs 410 | resposta do provedor | desativar token; não repetir |
| Permissão negada | Notification.permission = denied | não tentar subscribe; orientar ativação nas configurações do navegador/SO; manter in-app |
| Token não registrado no backend | resposta do upsert | registrar falha de registro sem armazenar segredo; permitir novo registro |
| Erro 429 / 5xx / timeout | resposta gateway | retry exponencial com jitter e limite de tentativas |
| 400 payload inválido | resposta gateway | falha permanente, alertar engenharia e não repetir |
| VAPID/FCM/APNs credentials inválidas | 401/403/config | abrir alerta operacional, pausar lote e não descartar jobs |
| usuário opt-out | preferências | suprimir canal, preservar in-app se permitido |
| horário silencioso | preferência timezone-aware | reagendar, não marcar como skipped permanente |

### 7.5 Backoff
Sugestão: tentativas 1–6 com atraso exponencial limitado (30s, 2m, 10m, 30m, 2h, 8h) + jitter. Não repetir 4xx permanentes, exceto rate limit documentado. Após máximo, mover para DLQ e permitir replay com auditoria.

## 8. Esquema de dados e eventos

### 8.1 Entidades
- `listings`: anúncio e estado de publicação.
- `saved_searches`: filtros e flexibilidade de busca.
- `swapstay_clubs`, `swapstay_club_members`: comunidades e opt-in.
- `notifications`: caixa in-app e referência ao anúncio.
- `notification_preferences`: canais, limites, quiet hours, timezone.
- `push_subscriptions`: uma linha por dispositivo/navegador Web Push.
- `push_delivery_attempts`: tentativa por notificação/dispositivo/provedor, resposta e datas.
- `notification_outbox` / PGMQ: trabalho durável de match e dispatch (proposto).
- `device_tokens`: tokens FCM/APNs separados de Web Push (proposto).

### 8.2 Tabela de tentativas já criada
`public.push_delivery_attempts`:
- `notification_id`, `user_id`, `subscription_id`, `provider`, `endpoint_fingerprint`;
- `status`, `attempt_count`, `next_attempt_at`, `last_attempt_at`;
- `response_status`, `error_code`, `error_message`;
- `sent_at`, `delivered_at`, `opened_at`, `created_at`, `updated_at`.
RLS habilitado; acesso de cliente revogado; service_role usado somente no backend.

### 8.3 Eventos canônicos
- `listing.published`, `listing.updated`, `listing.paused`, `listing.expired`;
- `match.created`;
- `notification.created`;
- `push.queued`, `push.provider_accepted`, `push.retry_scheduled`, `push.invalid_token`, `push.opened`;
- `club.post_created`, `club.challenge_started`.

## 9. Código de referência

### 9.1 Registro Web Push no navegador
Executar somente após ação explícita do usuário e permissão granted. O navegador deve enviar a subscription via sessão autenticada para endpoint backend com RLS/ownership; nunca aceitar user_id arbitrário do body.

```ts
async function enableWebPush(supabase, vapidPublicKey: string) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Este navegador não oferece suporte a Web Push.');
  }
  if (Notification.permission === 'denied') {
    throw new Error('Permissão bloqueada nas configurações do navegador.');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Permissão não concedida.');

  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const key = Uint8Array.from(atob(vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key
    });
  }
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Entre na sua conta para ativar notificações.');
  const json = subscription.toJSON();
  const { error } = await supabase.from('push_subscriptions').upsert({
    user_id: user.id,
    endpoint: json.endpoint,
    p256dh: json.keys?.p256dh,
    auth: json.keys?.auth,
    user_agent: navigator.userAgent,
    updated_at: new Date().toISOString()
  }, { onConflict: 'endpoint' });
  if (error) throw error;
  return subscription;
}
```

Ajustar o índice/constraint de unicidade do endpoint e a política RLS para garantir que o usuário só grave/gerencie subscriptions próprias. Não usar upsert se a constraint não existir; tratar erro de persistência e permitir retry de registro.

### 9.2 Service worker — foreground/background e clique
```js
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const title = payload.title || 'SwapStay';
  const url = new URL(payload.url || '/', self.location.origin);
  if (url.origin !== self.location.origin) url.href = '/';
  event.waitUntil(self.registration.showNotification(title, {
    body: payload.body || 'Você tem uma nova atualização.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag: payload.notificationId || undefined,
    data: { url: url.pathname + url.search, notificationId: payload.notificationId || null }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const clientsList = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url.startsWith(self.location.origin)) {
        await client.focus();
        client.postMessage({ type: 'SWAPSTAY_NOTIFICATION_OPEN', notificationId: event.notification.data?.notificationId });
        return;
      }
    }
    await clients.openWindow(target);
  })());
});
```

No foreground, a aplicação deve decidir se mostra toast/in-app ou deixa o service worker exibir notificação persistente; evitar duplicação entre SDK e service worker.

### 9.3 Retry e classificação de erros (pseudocódigo backend)
```ts
function classifyPushError(status?: number) {
  if (status === 404 || status === 410) return 'invalid_token';
  if (status === 429 || (status && status >= 500)) return 'retry';
  if (status && status >= 400) return 'permanent_failure';
  return 'retry';
}
function nextRetry(attempt: number) {
  const base = Math.min(8 * 60 * 60, 30 * 2 ** Math.max(0, attempt - 1));
  return new Date(Date.now() + base * 1000 * (0.8 + Math.random() * 0.4));
}
```

### 9.4 FCM e APNs
Criar adaptadores separados, não misturar credenciais ou tokens com Web Push:
- FCM HTTP v1: service account no backend, OAuth2 access token curto, token FCM por instalação, tratar `UNREGISTERED`, `INVALID_ARGUMENT`, `QUOTA_EXCEEDED`, `UNAVAILABLE`.
- APNs: token-based auth (.p8) no backend, bundle ID/topic correto, ambiente sandbox/production coerente, tratar 410/BadDeviceToken/TooManyRequests.
- Android: canais de notificação definidos no app; mensagem data/notification conforme necessidade e prioridade.
- iOS: capability Push Notifications, APNs entitlement, registro de device token e permissões; tratar foreground via delegate e background conforme capabilities.
- Tokens são rotativos: app envia token atual ao backend em cada inicialização/refresh; upsert por installation_id + provider; invalidar token anterior sem apagar outras instalações.
- Nenhuma credencial privada vai para frontend, bundle mobile ou repositório.

### 9.5 Payload mínimo
```json
{
  "notificationId": "uuid",
  "type": "listing_match",
  "title": "Encontramos uma semana para você",
  "body": "Uma oportunidade combina com suas preferências.",
  "url": "/?openListing=uuid",
  "schemaVersion": 1
}
```
O backend revalida acesso e estado do anúncio ao abrir. Não incluir CPF, telefone, e-mail, nome completo, dados de reserva ou conteúdo privado.

## 10. Segurança, privacidade e abuso
- Endpoint Web Push é capability URL: proteger em trânsito, restringir leitura por proprietário e nunca expor endpoint em logs.
- Fingerprint deve ser hash, não endpoint em claro.
- Service role somente em Edge Functions; nunca no cliente.
- RLS em tabelas expostas; delivery log sem acesso direto do cliente.
- Validar origem/CSRF em rotas de registro e hook secreto com rotação; preferir JWT de usuário para registrar dispositivo.
- Rate limit para registro, envio e replays; impedir abuso de notificações.
- Respeitar consentimento revogável, opt-out por canal, quiet hours, timezone e limites.
- Retenção mínima necessária; política de privacidade deve explicar finalidade, eventos de abertura e retenção.
- Telemetria não deve capturar conteúdo privado do payload.

## 11. Observabilidade e operação
Dashboard operacional:
- fila pendente e idade p50/p95;
- tentativas por canal/provedor;
- provider accepted, opened, retry, invalid token, permanent failure;
- taxa de tokens inválidos por versão de app/navegador;
- falhas por código/status, latência de provedor e quota;
- jobs em DLQ e replay;
- opt-in/opt-out e distribuição de quiet hours.

Cada tentativa registra correlation_id, notification_id, user_id interno, subscription_id, provider, attempt_count, response_status, error_code, timestamps e duração. Não registrar endpoint nem token integral.

Alertas sugeridos:
- fila mais antiga > 5 min;
- erro 5xx/429 acima do limite;
- token inválido acima de 10% em janela;
- ausência de envio após publicação/match;
- credenciais rejeitadas 401/403;
- aumento abrupto de opt-out ou reclamação.

## 12. Plano de implementação e aceite

### Fase A — publicada nesta evolução
- [x] Inspecionado worker anterior e modelo de subscriptions; worker atualizado para v11.
- [x] Confirmado que o transporte atual é Web Push/VAPID, não FCM/APNs nativo.
- [x] Criada tabela de auditoria por tentativa/dispositivo `push_delivery_attempts`, com RLS e acesso exclusivo ao backend.
- [x] Adaptar worker para gravar tentativas por dispositivo e tratar sucesso parcial.
- [x] Implementar fila durável PGMQ, Cron, retry exponencial e DLQ para falhas operacionais repetidas.
- [x] Aplicar quiet hours por timezone com reagendamento da mensagem.

### Fase B — Web Push
- [ ] Revisar unique constraint e RLS de `push_subscriptions`.
- [x] Atualizar worker para usar `push_delivery_attempts`.
- [ ] Corrigir/validar Service Worker e registro/renovação de subscription em navegadores reais.
- [ ] Implementar tracking de abertura por endpoint autenticado/assinado.
- [ ] Testar entrega real em Chrome desktop, Android Chrome e Safari/iOS instalado, conforme suporte.

### Fase C — mobile nativo e multicanal
- [ ] Decidir stack mobile (Capacitor/React Native/nativo) antes de ativar FCM/APNs.
- [ ] Criar `device_tokens` por instalação e provider.
- [ ] Configurar Firebase projeto e credenciais de serviço; configurar APNs key e bundle.
- [ ] Implementar adapters, callbacks e token rotation.
- [ ] Integrar e-mail com domínio autenticado, bounce, complaint e unsubscribe.
- [ ] E2E em aparelhos reais e ambientes sandbox/production.

### Critérios de aceite
1. Reprocessamento ignora dispositivos já registrados como aceitos; como a entrega ao provedor e a gravação no banco são operações externas, uma queda exatamente entre ambas ainda pode gerar duplicidade rara (sem garantia matemática de exactly-once).
2. Falha de um dispositivo não impede envio aos demais.
3. 404/410 remove token inválido e gera evento auditável.
4. 429/5xx agenda retry; falha permanente não entra em loop.
5. Quiet hours reagenda em vez de descartar.
6. Permissão negada mantém in-app funcional e não chama subscribe.
7. Clique abre a oferta correta após revalidar autenticação e disponibilidade.
8. Logs permitem seguir publicação → match → notificação → tentativa → provider response → abertura.
9. Push desativado não impede notificações in-app permitidas.
10. Nenhum segredo/token sensível aparece em logs ou bundle frontend.

## 13. Riscos e decisões pendentes
- Web Push atual não entrega push nativo FCM/APNs; stack mobile precisa ser definida.
- Supabase Queues/pgmq e Cron precisam ser habilitados/configurados antes de prometer retry durável automático.
- A tabela de auditoria foi criada, mas o worker ainda não foi migrado para gravar nela.
- E-mail permanece dependente de provedor e autenticação do domínio.
- O deploy do frontend Cloudflare e teste E2E autenticado devem ser verificados separadamente.
- O prazo mínimo de 7 dias deve ser validado juridicamente em relação ao produto e ao contrato de cada empreendimento.


## Estado de implementação — 26/12/2026 (atualização)
- `pgmq` habilitado; filas `swapstay_push_dispatch` e `swapstay_push_dlq` ativas.
- Trigger de notificação enfileira no Postgres; Cron executa o consumidor a cada minuto via Vault.
- `push-dispatch` v11 ACTIVE com ledger por dispositivo, retry exponencial, remoção de subscriptions 404/410, quiet hours e dead-letter após falhas operacionais repetidas.
- Testes de trigger/fila, caminho sem subscription, invocação HTTP do worker e DLQ foram realizados sem enviar push real.
- A semântica é at-least-once com deduplicação por tentativa registrada; não existe exactly-once absoluto entre gateway externo e banco.
- Entrega real, confirmação de abertura, FCM/APNs nativos e provedor de e-mail seguem pendentes.


## 12. Complemento de auditoria e tracking — 26/12/2026
- A versão ativa do worker foi evoluída para push-dispatch v12.
- A tabela public.push_delivery_events registra queued, processing, provider_accepted, invalid_token, retry_scheduled e opened.
- A Edge Function push-register valida a sessão e registra Web Push no backend, substituindo a escrita direta do frontend na tabela de subscriptions.
- A Edge Function push-track valida ownership da notificação antes de registrar opened.
- O Service Worker envia evento de abertura para uma página SwapStay ativa.
- A tabela de eventos tem RLS e acesso operacional restrito ao service_role.
- A implementação não declara delivered a partir da resposta positiva do gateway: provider_accepted continua sendo o estado correto.
- Abertura em nova janela, E2E autenticado, entrega real em dispositivo e FCM/APNs permanecem pendentes de teste/configuração.


## 13. Estados de dispositivo — 26/12/2026
- public.push_device_states registra estado de permissão e de registro por instalação, sem expor a tabela ao cliente.
- push_subscriptions.device_id associa a assinatura ao navegador específico.
- push-register v3 salva granted, denied e default; registra erros de backend e atualiza subscription.
- push-dispatch v13 marca o dispositivo como unregistered quando o endpoint retorna 404/410.
- A camada cobre o diagnóstico de permissão negada, inscrição inválida e falha de persistência para Web Push. FCM/APNs continuam pendentes.

- push-track v3 também atualiza opened_at e o status do ledger por notificação/usuário após validar o vínculo da notificação.
