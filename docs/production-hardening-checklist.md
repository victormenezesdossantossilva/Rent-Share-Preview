# SwapStay — hardening pré-produção

Este guia descreve as defesas recomendadas para a arquitetura atual (JavaScript modular, Supabase Auth/Postgres/Realtime e Cloudflare Pages). Os exemplos são padrões de implementação: adaptar aos nomes finais de RPCs, estados e políticas existentes antes de aplicar migrations.

## 1. Sessão, expiração de token e cadastro duplicado

### Não confundir falha de rede com logout
O SDK do Supabase renova tokens automaticamente quando possível. A aplicação deve:
- tratar `SIGNED_OUT` como logout real;
- tratar `TOKEN_REFRESHED` como atualização silenciosa da sessão;
- não limpar o usuário nem redirecionar para login por timeout, erro de rede ou indisponibilidade temporária;
- em ação protegida, tentar `getUser()`/refresh uma vez; se a sessão for inválida, preservar rascunhos e pedir autenticação sem loop;
- não chamar `boot()` recursivamente em cada evento de auth. Serializar inicialização e ignorar eventos duplicados.

Padrão defensivo:
```js
let authRecoveryInFlight = null;
async function requireFreshSession() {
  if (authRecoveryInFlight) return authRecoveryInFlight;
  authRecoveryInFlight = (async () => {
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;                 // rede/servidor: não fazer logout
    if (data.session?.access_token) {
      const { data: verified, error: userError } = await sb.auth.getUser();
      if (!userError && verified.user) return data.session;
      if (userError && !/jwt|token.*expired|session.*missing/i.test(userError.message || '')) {
        throw userError;                     // falha transitória: preservar estado
      }
    }
    const { data: refreshed, error: refreshError } = await sb.auth.refreshSession();
    if (refreshError || !refreshed.session) {
      const e = new Error('Sua sessão expirou. Entre novamente para continuar.');
      e.code = 'AUTH_REQUIRED';
      throw e;
    }
    return refreshed.session;
  })().finally(() => { authRecoveryInFlight = null; });
  return authRecoveryInFlight;
}
```

Em formulários, manter os campos não secretos em memória/rascunho local até confirmação de sucesso. Nunca persistir senha, token, OTP, CPF completo ou dados de pagamento no snapshot. Para cadastro, normalizar e-mail com trim/lowercase e username antes do envio. A checagem prévia de CPF/e-mail é apenas UX; **índices/constraints únicos no servidor são a autoridade final**. Tratar SQLSTATE `23505`, `email_exists` e conflito de identidade com mensagem neutra: “Já existe uma conta com esses dados. Entre na conta existente ou recupere o acesso.” Não confirmar a terceiros que um CPF/e-mail pertence a alguém.

Não inserir perfil com permissões elevadas usando `user_metadata`; metadados editáveis pelo usuário não podem autorizar RLS. A autorização deve vir de `auth.uid()`, `app_metadata` confiável ou tabela privada protegida.

## 2. Busca resiliente e empty states

A busca deve ter estados explícitos: `idle`, `loading`, `success`, `empty`, `error`, `offline`. Sempre encerrar loading em `finally`, cancelar requisições antigas e impedir resposta atrasada de substituir a busca mais recente.

```js
let searchSeq = 0;
async function runSearch(filters) {
  const seq = ++searchSeq;
  setSearchState({ status: 'loading', items: [] });
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    if (filters.startDate && new Date(filters.startDate + 'T00:00:00') < today) {
      setSearchState({ status: 'empty', items: [], reason: 'past-date' });
      return;
    }
    const { data, error } = await sb.rpc('search_swapstay_listings', {
      p_destination: filters.destination || null,
      p_start_date: filters.startDate || null,
      p_end_date: filters.endDate || null
    });
    if (error) throw error;
    if (seq !== searchSeq) return;
    setSearchState({ status: data?.length ? 'success' : 'empty', items: data || [] });
  } catch (error) {
    if (seq !== searchSeq) return;
    setSearchState({ status: navigator.onLine ? 'error' : 'offline', items: [], error });
  } finally {
    if (seq === searchSeq && getSearchState().status === 'loading') {
      setSearchState(s => ({ ...s, status: 'error' }));
    }
  }
}
```

Empty state útil: explicar que não há resultados para os filtros atuais e oferecer ações reais: remover datas, ampliar período/flexibilidade, trocar destino, limpar filtros e salvar busca/receber alerta (com consentimento). Para data passada, não executar query: indicar a data inválida e abrir o seletor na primeira data permitida. Erro de rede deve oferecer “Tentar novamente” e preservar filtros. Nunca apresentar “nenhum resultado” quando a consulta falhou.

## 3. Double-click protection e idempotência no banco

Desabilitar botão e usar trava local evita duplo clique na mesma aba, mas não protege contra duas abas, retry de rede ou requisições concorrentes. Para ações críticas:
1. gerar um UUID de idempotência por intenção do usuário;
2. enviar esse UUID à RPC/Edge Function;
3. persistir chave com constraint UNIQUE no banco;
4. executar validação + mudança de status + gravação de resultado na mesma transação;
5. devolver o mesmo resultado para retries da mesma chave.

Padrão de interface:
```js
const inFlight = new Set();
async function runCriticalAction(button, actionKey, payload) {
  if (inFlight.has(actionKey)) return;
  inFlight.add(actionKey);
  button.disabled = true;
  try {
    const { data, error } = await sb.rpc('confirm_swap_idempotent', {
      p_request_id: payload.requestId,
      p_idempotency_key: actionKey
    });
    if (error) throw error;
    return data;
  } finally {
    inFlight.delete(actionKey);
    button.disabled = false;
  }
}
```

A chave deve permanecer a mesma durante retries da mesma intenção e ser renovada apenas quando o usuário inicia uma nova ação. Não usar apenas um `disabled` no HTML como segurança.

O índice existente `exchange_requests_one_pending_per_listing_user` protege uma solicitação pendente por oferta/solicitante, mas não substitui idempotência da confirmação. Para `rental_bookings`, a tabela atualmente não expõe chave de idempotência. Adicionar coluna/índice e RPC exige migration planejada, análise de duplicatas existentes e transação de negócio; não aplicar um índice genérico sem definir a semântica (uma reserva pode ter tentativas históricas legítimas).

Exemplo de desenho de armazenamento:
```sql
-- Modelo ilustrativo; aplicar somente após confirmar o contrato da RPC.
create table if not exists app_private.action_idempotency (
  user_id uuid not null references auth.users(id),
  action_key uuid not null,
  action_type text not null,
  result jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, action_key)
);
```
A tabela deve ficar em schema não exposto; RPC valida `auth.uid()`, participação/ownership e transição de estado. Não criar `SECURITY DEFINER` em schema público sem necessidade e revisão de permissões.

## 4. My SwapStay e solicitações em tempo real

Carregar snapshot inicial e depois assinar apenas as tabelas necessárias, filtradas pelo usuário/listing. Realtime é otimização de atualização; manter reconciliação periódica leve e refetch ao voltar para a aba. Limpar canais ao sair da tela, trocar usuário ou fazer logout.

```js
let mySwapChannel = null;
async function watchMySwapStay(userId, refresh) {
  if (mySwapChannel) await sb.removeChannel(mySwapChannel);
  mySwapChannel = sb.channel('my-swapstay-' + userId)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'exchange_requests',
      filter: 'requester_id=eq.' + userId
    }, refresh)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'rental_bookings',
      filter: 'renter_id=eq.' + userId
    }, refresh)
    .subscribe();
  const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
  document.addEventListener('visibilitychange', onVisible);
  return async () => {
    document.removeEventListener('visibilitychange', onVisible);
    if (mySwapChannel) await sb.removeChannel(mySwapChannel);
    mySwapChannel = null;
  };
}
```

Atenção: o anfitrião precisa receber eventos das solicitações associadas aos anúncios dele, não apenas filtrar por `requester_id`. A política RLS deve permitir somente os participantes autorizados. Após evento, refazer a consulta paginada do painel em vez de confiar cegamente no payload Realtime. Tratar `SUBSCRIBED`, `CHANNEL_ERROR`, `TIMED_OUT` e reconectar com backoff limitado. Manter fallback de atualização periódica quando Realtime estiver indisponível.

## 5. QA obrigatório antes de produção

- Login: token expirado, refresh com rede lenta, refresh falhando, offline, logout explícito, duas abas.
- Cadastro: e-mail já usado, CPF já usado, username concorrente, duplo submit, confirmação por e-mail.
- Busca: zero resultados, filtros conflitantes, datas passadas, datas invertidas, offline, consulta lenta e erro 500.
- Troca/aluguel: duplo clique, duas abas, retry após timeout, duas pessoas tentando confirmar a mesma oferta, estado já concluído/cancelado.
- Realtime: duas contas participantes, evento INSERT/UPDATE, canal desconectado, retorno do app do background, logout e troca de conta.
- Luma: viewport 360×800, 320×700, landscape 800×360, teclado virtual aberto, scroll longo, botões de voz/microfone/envio, toque rápido e leitor de tela.
- Segurança: RLS para cada tabela exposta, policies SELECT/UPDATE coerentes, nenhum service-role no cliente, nenhum dado pessoal em logs.

## 6. Implementações preparadas nesta rodada\n\n- O bootstrap agora diferencia falha ao validar sessão de ausência real de sessão; não abre o fluxo público/login por uma falha temporária de `getSession()`. A mensagem oferece nova tentativa e preserva os campos já digitados. O cliente da Edge Function também tenta renovar o token uma vez após 401 e distingue erro de rede de sessão realmente expirada.\n- Cadastro e recuperação passaram a validar mínimo de 8 caracteres no cliente; a configuração Auth do servidor ainda precisa ser conferida no painel.\n- A tela Explorar ignora anúncios com período encerrado, protege contra respostas de busca fora de ordem e exibe rotas de recuperação quando a consulta de ofertas ou hospedagens falha.\n- `My SwapStay` atualiza após eventos Realtime e ao retornar à aba; o canal é encerrado no logout. A tela de solicitações já possuía canal Realtime para trocas.\n- Ações de confirmação/resposta agora possuem trava contra reentrada na mesma sessão/aba. As funções SQL existentes fazem lock de semanas/linhas e validam estado; `create_rental_booking` já impede duas reservas pendentes/confirmadas para a mesma semana, e as confirmações de conclusão são repetíveis.\n- A migration para duplicidade de aluguel foi criada, mas permanece pendente de aplicação.\n\n## 7. Achado de configuração do projeto

O verificador Supabase reportou **Leaked Password Protection Disabled**. Habilitar a proteção contra senhas comprometidas no painel Auth antes da produção, validar o mínimo de 8 caracteres solicitado para o SwapStay e testar cadastro/alteração de senha. O cliente não substitui essa configuração do servidor.

## 8. Critério de liberação

Não marcar como “pronto para produção” até os testes acima passarem em ambiente de preview com duas contas reais de teste e os estados do banco serem verificados após cada ação. Não executar deploy/merge automático como parte desta auditoria.
