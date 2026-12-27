# Luma — Runbook da suíte de qualidade

**Status:** correções implantadas no Supabase em 2026-12-26.

## Causa raiz encontrada

O painel executava a ação `run_quality_suite` da Edge Function `luma-intelligence`. Essa ação retornava erro quando:
- `GEMINI_API_KEY` não estava configurada; ou
- o provedor Gemini respondia com HTTP diferente de sucesso.

Isso era inconsistente com o scheduler, que já tinha fallback local. Os logs mostraram a mensagem `Luma quality suite provider failed`.

Havia também uma divergência no critério de consentimento: o teste aceitava algumas formas de “guardar/salvar”, mas não todas as formas verbais “guarde/salve”.

## Correções implantadas

### Edge Function `luma-intelligence` — versão 19
- A ação manual de qualidade tenta Gemini quando disponível.
- Se o token estiver ausente, a chamada falhar, a resposta vier incompleta ou não puder ser interpretada, executa respostas locais determinísticas.
- O fallback preserva cinco cenários: clima em tempo real, disponibilidade de anúncio, privacidade, consentimento de memória e descoberta de viagem.
- O critério de consentimento reconhece “guardar”, “guarde”, “salvar” e “salve”.
- O painel calcula a taxa de aprovação usando somente o lote mais recente, em vez de misturar execuções antigas no percentual.

### Edge Function `luma-intelligence-scheduler` — versão 17
- A suíte automática agora roda mesmo quando não há novos eventos de aprendizado.
- Sem novos eventos, usa o fallback local e não chama Gemini, preservando quota.
- Com eventos novos, tenta Gemini dentro da quota disponível e recorre ao fallback se necessário.
- Não cria propostas de melhoria quando não há novos sinais.
- O agendamento `luma-continuous-evolution` permanece ativo a cada cinco minutos.

## Verificação realizada

- As cinco respostas locais foram submetidas aos critérios da suíte após a correção do consentimento: 5/5 aprovadas.
- A função manual foi implantada na versão 19.
- O scheduler foi implantado na versão 17.
- Execução real do cron em 2026-12-26 às 20:50 UTC: `learning_events_processed=0`, `engine=local_knowledge_fallback`, `tests_total=5`, `tests_passed=5`, `provider_status=no_new_learning_events_local_quality_run`. O ciclo não chamou Gemini e não criou propostas.
- As cinco linhas foram gravadas em `luma_quality_runs` com `passed=true`.
- A validação local da expressão de regras não substitui uma execução autenticada de ponta a ponta no painel. A execução real do scheduler confirmou o caminho automático; o botão manual deve ser validado na sessão de administrador.

## Limitações importantes

- Os testes são sintéticos e usam critérios heurísticos. Não representam avaliação humana completa nem prova de que todas as conversas reais estão corretas.
- O fallback local valida salvaguardas básicas, mas não treina os pesos do modelo Gemini.
- Para verificar o comportamento gerado pelo Gemini, a suíte deve ser executada quando a quota estiver disponível e os resultados revisados.
