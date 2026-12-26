# PRD Funcional e Técnico — SwapStay Central do Usuário
**Versão:** 1.0 · **Data:** 26/12/2026 · **Status:** Especificação para implementação  
**Produto:** painel unificado de cotistas, anfitriões e viajantes.

## 1. Visão

Criar um único hub pessoal que mostre o que o membro possui, anunciou, negociou, reservou e viveu. A interface adapta módulos à função e aos dados disponíveis, sem criar três produtos separados nem obrigar o usuário a preencher cadastros que ainda não são necessários.

Princípios:
- Uma identidade e um painel; permissões e módulos por capacidade.
- Estados operacionais claros e atualizados a partir do backend.
- Ações frequentes em um clique, com confirmação apenas para ações irreversíveis.
- Transparência entre semana anunciada, disponibilidade verificada, proposta e estadia confirmada.
- Mobile-first, acessível e rápido; experiência social/Clubes permanece conectada ao painel.

## 2. Arquitetura de informação

Navegação principal do painel:
1. **Visão geral** — resumo, tarefas pendentes e próximas estadias.
2. **Minhas semanas** — cotas/ativos e inventário de semanas.
3. **Anúncios** — semanas publicadas para troca ou aluguel.
4. **Propostas** — recebidas, enviadas, contrapropostas e expiradas.
5. **Reservas e estadias** — confirmadas, próximas, em andamento e concluídas.
6. **Mensagens** — conversas vinculadas a anúncio/proposta/transação.
7. **Histórico** — trocas, aluguéis, cancelamentos, avaliações e documentos.
8. **Preferências** — Clubes, destinos, alertas e privacidade.

A navegação pode exibir abas contextuais no mobile, mas deve manter nomes consistentes e acesso por URL/deep link.

## 3. Dashboard inicial — hierarquia

### Cabeçalho
- Saudação e avatar.
- Indicador de verificação (não verificado / em andamento / verificado / ação necessária).
- CTA contextual: completar cadastro, anunciar semana, responder proposta ou ver próxima estadia.
- Notificações com contador e preferência de canal.

### Cards de resumo
- Semanas ativas (quantidade).
- Anúncios ativos.
- Propostas aguardando ação.
- Próximas estadias.
- Trocas/alugueis concluídos.
- Receita líquida estimada somente para aluguel concluído e reconciliado; nunca somar propostas ou pagamentos pendentes como rendimento.

### Bloco “Precisa da sua atenção”
Ordenação por urgência: proposta com prazo, documento pendente, disponibilidade aguardando confirmação, pagamento pendente, check-in próximo, chamado atualizado.

### Próxima estadia
Resort, destino, datas, participantes conforme permissão, estado de confirmação, documentos e botão de suporte.

## 4. Gestão de ativos e inventário

### Minhas semanas
Cada ativo apresenta:
- Empreendimento, destino, período, tipo de unidade/ocupação se confirmado.
- Origem e evidência de direito de uso (documento/administradora), com acesso restrito.
- Estado de elegibilidade: não revisado, aguardando documentos, elegível, restrito, expirado.
- Estado operacional: disponível, anunciado, reservado, bloqueado, utilizado, cancelado.

Ações:
- **Anunciar**: abre wizard pré-preenchido.
- **Pausar anúncio**: remove do marketplace após confirmação e impede novas propostas; não cancela transações já aceitas/confirmadas.
- **Reativar**: revalida datas e restrições antes de publicar.
- **Editar**: só campos não congelados em proposta/transação; mudança crítica gera nova versão.
- **Ver matches**: disponível para troca quando preferências recíprocas foram informadas.

### Rendimento e trocas
Separar:
- Valor anunciado (não é rendimento).
- Propostas recebidas (não é receita).
- Pagamento autorizado (não é receita liquidada).
- Receita bruta, taxas e valor líquido após estadia concluída e reconciliação.
- Valor/benefício de troca concluída, exibido separadamente de receita monetária.

## 5. Propostas e negociações

Listas com filtros: recebidas/enviadas, troca/aluguel, estado, resort e período.

Cartão de proposta:
- Foto e resort.
- Tipo de negócio.
- Semana oferecida e semana desejada.
- Valor/taxa, se aplicável.
- Estado e prazo.
- Última atividade.
- CTA permitido: aceitar, recusar, contrapropor, retirar, continuar checkout.

Regras:
- Aceite nunca significa estadia confirmada até disponibilidade, pagamento e documento (quando aplicável) serem confirmados.
- Contraproposta cria versão nova e mantém histórico.
- Anúncio pausado não recebe propostas novas, mas propostas existentes são tratadas conforme regras da transação.
- Ações críticas atualizam backend e timeline; optimistic UI só pode ser usada com rollback explícito.

## 6. Central de mensagens

- Inbox unificada, com filtro por proposta, transação, suporte e comunidade.
- Toda conversa comercial possui `conversation_id` e referência a anúncio/proposta/transação.
- Contexto fixo no topo: resort, datas, estado e CTA da próxima ação.
- Mensagens de sistema são visualmente diferenciadas e não podem ser editadas.
- Anexos privados com validação de tipo/tamanho, antivírus e URL assinada.
- Bloqueio/denúncia e trilha de moderação.
- Mensagem não substitui aceite formal, assinatura ou confirmação de pagamento.

## 7. Notificações e preferências

Canais:
- In-App: fonte canônica e sempre consultável no painel.
- Web Push: consentimento por dispositivo e permissão do navegador.
- E-mail: opt-in, descadastro e preferências por categoria.
- SMS/WhatsApp: somente após fornecedor, consentimento, templates e custos definidos.

Categorias configuráveis:
- Propostas e contrapropostas.
- Disponibilidade e confirmação.
- Pagamentos, documentos e assinatura.
- Check-in, estadia e suporte.
- Atividade dos Clubes e recomendações da Luma.

Regras:
- Notificações transacionais críticas não podem ser desligadas por completo quando necessárias à execução do contrato; permitir escolher canal, mas manter inbox in-app.
- Preferências por canal/categoria; quiet hours para alertas não críticos.
- Deduplicação, retry e registro de entrega/abertura quando tecnicamente disponível.
- Nunca exibir dados financeiros ou documentos sensíveis no push lock-screen.

## 8. Clubes e preferências de viagem

- Clubes seguidos e recomendações por destino/interesse.
- Preferências: praia/frio, natureza/cidade, destinos desejados, períodos e flexibilidade.
- Preferências da Luma são opcionais, editáveis e explicadas.
- O painel deve permitir pausar personalização e apagar preferências não necessárias, respeitando retenção legal.
- Recomendações não alteram automaticamente anúncios, propostas ou reservas.

## 9. Estados e badges

### Anúncio
`draft → pending_review → active → paused → reserved → completed`; saídas excepcionais: `rejected`, `expired`, `cancelled`.

### Proposta
`sent → viewed → countered | accepted_pending_availability | rejected | withdrawn | expired`.

### Transação
`accepted_pending_availability → availability_confirmed → payment_pending → terms_pending → confirmed → stay_in_progress → completed`; exceções: `cancel_requested`, `cancelled`, `payment_failed`, `disputed`, `refunded`.

### Estadia
`upcoming → check_in_open → in_progress → check_out_pending → completed`; exceções: `cancelled`, `no_show`, `disputed`.

Os estados do painel são projeções dos estados canônicos no backend; não inventar status no frontend. Mostrar texto simples, data/hora da última atualização e próxima ação.

## 10. Wireframes textuais

### A. Visão geral
```
Olá, [Nome]                              [Notificações]
[Complete seu perfil / ação recomendada]

[3 Semanas] [2 Anúncios] [1 Proposta] [Próxima estadia]
[Precisa da sua atenção]
• Proposta recebida — responder até ...
• Documento pendente — semana ...
• Disponibilidade em validação — ...

[Próxima estadia]
Resort | Destino | Datas | Estado
[Ver detalhes] [Abrir suporte]

[Atalhos]
[Anunciar semana] [Explorar oportunidades] [Ver Clubes]
```

### B. Minhas semanas
```
Minhas semanas                    [+ Cadastrar semana]
Filtros: [Todas] [Disponíveis] [Anunciadas] [Reservadas]
[Resort / destino / datas]
Estado de elegibilidade | Estado do inventário
[Anunciar] [Pausar anúncio] [Editar] [Ver matches]
```

### C. Propostas
```
Propostas [Recebidas] [Enviadas] [Todas]
[Pessoa / Resort / Datas]
[Resumo da proposta] [Status + prazo]
[Ver negociação] [Aceitar] [Contrapropor] [Recusar]
```

### D. Mensagens
```
Conversas | Busca | Filtros
[Conversa] [Conversa] [Conversa]
------------------------------------------------
Resort + datas + estado da negociação
Mensagens e eventos de sistema
[Escreva uma mensagem...] [Enviar]
[Ver proposta] [Continuar checkout]
```

### E. Preferências
```
Notificações
In-App [sempre disponível]
Push [por dispositivo]   E-mail [opt-in]
Categorias [Propostas] [Estadias] [Clubes]
Horário silencioso [...]
Clubes que acompanho [...]
Preferências de viagem [...]
[Salvar]
```

## 11. Modelo de dados e APIs (proposta)

Entidades:
- `member_profiles`, `member_capabilities`.
- `ownership_assets`, `ownership_documents`, `owner_verification_cases`.
- `listings`, `listing_versions`, `inventory_holds`.
- `proposals`, `proposal_versions`, `transactions`, `transaction_events`.
- `conversations`, `conversation_members`, `messages`, `message_attachments`.
- `stays`, `stay_participants`, `reviews`.
- `notification_preferences`, `notification_deliveries`, `club_memberships`.

APIs/RPCs indicativas:
- `dashboard_get_summary()`
- `dashboard_list_assets(filters)`
- `dashboard_set_listing_status(listing_id, status, idempotency_key)`
- `proposal_list_for_member(filters)`
- `proposal_decide(proposal_id, decision, version, idempotency_key)`
- `conversation_list()`, `message_send(conversation_id, body, attachments)`
- `notification_preferences_get()`, `notification_preferences_update(payload)`

Todas as mutações validam ownership, role/capability, estado atual, idempotência e RLS no servidor. Não confiar em filtros/IDs do cliente. Evitar consultas N+1; preferir RPC agregado e paginação cursor-based.

## 12. Segurança e privacidade

- RLS por membership/ownership em cada entidade; conversas acessíveis somente a participantes e suporte autorizado.
- Documentos de titularidade, contratos e comprovantes em buckets privados.
- URLs assinadas de curta duração; não guardar CPF/documento em localStorage.
- Auditoria de mudanças de ativo, anúncio, proposta, transação e preferência.
- Minimização LGPD e consentimento granular de personalização.
- Limitar campos de perfil exibidos antes do aceite; não expor e-mail/telefone no marketplace público.

## 13. Acessibilidade, responsividade e performance

- Desktop: sidebar de painel + conteúdo principal + coluna contextual opcional.
- Mobile: navegação inferior/abas, cards em uma coluna, ações primárias fixas sem cobrir conteúdo.
- WCAG AA: contraste, foco visível, labels, teclado, leitores de tela, alvos de toque.
- Skeletons e estados vazios com CTA útil; erro de API nunca resulta em tela vazia.
- Carregamento progressivo; resumo crítico primeiro; listas paginadas.
- Realtime apenas para conversas/propostas/estados críticos com debounce e reconciliação por refetch.

## 14. Métricas e critérios de aceite

- Tempo para encontrar próxima ação.
- Percentual de anúncios pausados/reativados sem suporte.
- Tempo de resposta a propostas.
- Conversão proposta→transação→estadia concluída.
- Mensagens respondidas e notificações entregues.
- Retenção e uso de Clubes.

Aceite:
1. Usuário com diferentes papéis usa um único painel sem duplicar identidade.
2. Cada card mostra estado real e timestamp.
3. Pausar anúncio impede novas propostas e preserva transações em curso.
4. Propostas recebidas/enviadas têm histórico de versões e prazo.
5. Mensagens comerciais são ligadas a contexto e não substituem aceite formal.
6. Preferências de notificação são por canal/categoria e persistem por usuário/dispositivo.
7. Dados privados não aparecem em respostas públicas ou em usuários sem permissão.
8. Falha parcial de um módulo não derruba o dashboard inteiro; exibir retry e manter o restante.
9. Mobile e desktop passam testes de navegação, acessibilidade básica e carregamento.
10. A receita exibida é reconciliada, nunca estimada a partir de propostas.

## 15. Plano de entrega

- **S1:** dashboard summary + minhas semanas/anúncios + estados e ações básicas.
- **S2:** propostas, contrapropostas, inbox e contexto de negociação.
- **S3:** reservas/estadias, documentos e timeline.
- **S4:** preferências, notificações por categoria e Clubes.
- **S5:** relatórios de rendimento/trocas e suporte pós-estadia.
- Cada sprint fecha com testes de RLS, mobile, estados de erro/vazio e regressão de tela em branco.
