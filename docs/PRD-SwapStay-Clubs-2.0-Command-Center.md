# SwapStay Clubs 2.0 — PRD, arquitetura e plano de execução
**Data:** 26/12/2026  
**Status:** especificação aprovada para implementação incremental; primeira camada visual entregue em branch de correção.  
**Princípio:** comunidade gratuita, aberta e útil todos os dias; marketplace e conversão entram como consequência natural da participação, nunca como bloqueio.

---

## 1. Visão de produto

Os SwapStay Clubs deixam de ser uma coleção de cards que leva a um feed e passam a ser a camada viva da comunidade: um lugar para descobrir pessoas, destinos, conhecimento prático e oportunidades reais de hospedagem.

A experiência deve responder, em poucos segundos:
1. O que está acontecendo na comunidade agora?
2. Quais destinos estão despertando interesse?
3. Quais oportunidades reais posso aproveitar?
4. Quem está compartilhando conteúdo útil?
5. Como posso participar hoje, mesmo sem uma viagem marcada?

**North Star:** interações úteis que geram conexões qualificadas e oportunidades de estadia, não volume bruto de curtidas.

### Regras inegociáveis
- A participação essencial continua gratuita.
- Nenhum anúncio pago, impulso ou verificação pode bloquear descoberta, publicação, conversa ou participação básica.
- Não criar escassez falsa, contagem artificial, disponibilidade inventada ou urgência manipulativa.
- Um resort no catálogo não significa que exista semana disponível.
- Só anúncios com status `active` podem aparecer como oportunidade.
- Não mostrar dados privados de cotistas, reservas, documentos, conversas ou CRM no mapa, feed ou cartões.
- Não rastrear a localização física em tempo real de membros. O mapa trabalha com destinos que a pessoa escolheu compartilhar e agregações públicas.
- Gamificação reconhece contribuição útil; não compra prioridade nem promete vantagem comercial automática.

---

## 2. Experiência principal — Clubs Command Center

### 2.1 Abertura de alto impacto
A primeira dobra deve funcionar como um painel editorial premium, não como uma cópia da Home.

**Cabeçalho:** “O mundo está se encontrando.”  
Subtexto: “Conversas, oportunidades e viajantes em movimento — em um só lugar.”

Indicadores:
- Clubs ativos.
- Participações em Clubs.
- Histórias/conversas públicas recentes.
- Ofertas ativas visíveis para o usuário autenticado.

Cada indicador deve vir de uma consulta real, ter estado de carregamento e estado vazio. Nunca exibir números de exemplo como se fossem métricas reais.

### 2.2 Radar / mapa global de destinos
Objetivo: mostrar destinos que a comunidade está planejando, comentando ou disponibilizando para troca.

**Camadas do mapa:**
- Interesse: destinos mencionados em publicações públicas e preferências compartilhadas com consentimento.
- Oportunidade: anúncios ativos e públicos associados a um destino.
- Experiência: relatos e dicas de viagens concluídas, quando publicados voluntariamente.
- Filtro por praia, serra, cidade, família, casal, aventura, temporada e período.

**Geolocalização correta:**
- Usar coordenadas do destino/resort, não do membro.
- Geocodificar cidade/resort no cadastro ou em job assíncrono, armazenando latitude/longitude e fonte de geocodificação.
- Exibir clusters agregados quando houver poucos pontos; não revelar endereço de imóvel particular.
- Nunca inferir que alguém está fisicamente em um local.
- Se não houver coordenadas verificadas, mostrar a cidade em lista/cartão, sem inventar posição no mapa.

**Interação:**
- Selecionar um pin abre painel lateral com publicações, Clubs relevantes e ofertas ativas daquele destino.
- Filtro muda os resultados sem recarregar a página.
- CTA “Ver oportunidades” abre o marketplace com destino pré-selecionado.
- O mapa deve ter alternativa acessível em lista para teclado, leitor de tela e dispositivos com pouca largura.

**Implementação iniciada:** `resorts` agora possui latitude/longitude, precisão, fonte e data da geocodificação. A Edge Function `swapstay-geocode-destinations` preenche em lotes pequenos coordenadas de centro de cidade via Open-Meteo/GeoNames, exigindo correspondência exata de cidade, país e estado; não atribui coordenadas de resort nem de membros. O mapa Leaflet/OpenStreetMap agrega resorts por cidade e exibe contagens públicas de ofertas e publicações. Quando ainda não há coordenadas, a interface mantém o radar em lista. A geocodificação é progressiva, com até seis cidades por carregamento.

### 2.3 Flash Swaps — oportunidades em destaque
Faixa visual de anúncios ativos, com destaque proporcional à relevância e à proximidade do período.

Cartão mínimo:
- Foto real do anúncio; se ausente, placeholder neutro sem foto inventada.
- Nome do resort/empreendimento e cidade.
- Tipo: troca ou aluguel.
- Datas publicadas; se ausentes, “Período a confirmar no anúncio”.
- Preço somente para aluguel quando houver preço publicado.
- Selo “Oportunidade ativa” apenas se `listings.status = active`.
- CTA “Ver oportunidade” abre a página real do anúncio.

**Ordenação recomendada:** compatibilidade com destino/período, atualidade, completude do anúncio e, por último, impulso opcional claramente identificado. Nunca colocar anúncio expirado como Flash Swap.

### 2.4 Reputação por utilidade
Ranking semanal e histórico pessoal com pontos explicáveis:
- Dica marcada como útil: peso alto.
- Resposta aceita pelo autor da pergunta: peso alto.
- Comentário com reação útil: peso médio.
- Publicação com localização e contexto: bônus pequeno.
- Curtida simples: peso baixo.
- Spam, conteúdo removido ou manipulação: pontos anulados.

Selos propostos:
- **Destination Expert:** conteúdo útil recorrente sobre um destino.
- **Super Anfitrião:** histórico consistente de anúncios completos, respostas e estadias concluídas; não conceder apenas por volume de anúncios.
- **Top Contributor:** contribuição útil em diferentes conversas.
- **Troca de Confiança:** participação concluída e avaliações bilaterais elegíveis.

Os critérios devem ser publicados na interface. Não inferir qualidade ou segurança apenas pelo número de curtidas. Não transformar selo em certificação oficial.

### 2.5 Desafios dinâmicos
Desafios diários e semanais com ações úteis:
- “Compartilhe uma dica que gostaria de ter recebido.”
- “Conte como foi sua experiência em um resort.”
- “Ajude alguém a escolher entre praia e serra.”
- “Publique uma foto com localização aproximada do destino.”
- “Responda a uma dúvida de um viajante.”

Recompensas:
- Pontos de reputação e selos de contribuição.
- Destaque editorial temporário e transparente.
- Progresso pessoal e sequência de participação.
- No futuro, benefícios opcionais podem ser estudados, mas não devem alterar justiça do matchmaking nem prometer prioridade em reservas/trocas.

### 2.6 Conversão Clube → Marketplace
Em uma publicação sobre resort/região:
- Detectar `resort_id` ou destino estruturado.
- Consultar apenas anúncios ativos e públicos relacionados.
- Inserir um carrossel discreto “Oportunidades neste destino”.
- Mostrar no máximo 3–4 opções por contexto.
- Se não houver anúncio ativo, oferecer “Avise-me quando aparecer uma oportunidade” somente após consentimento e com preferência controlável.
- O CTA abre o anúncio e pré-preenche a intenção (troca/aluguel), mas não envia proposta sem confirmação do usuário.

---

## 3. Motor de Match de semanas

### 3.1 Publicação de semana pelo cotista
Fluxo em etapas:
1. Selecionar resort existente no catálogo; permitir solicitar inclusão se ainda não existir.
2. Informar vínculo com a semana/unidade e declarar legitimidade dos dados.
3. Selecionar semana/período e capacidade.
4. Escolher intenção: troca, aluguel ou ambas.
5. Informar preço apenas para aluguel; não exigir preço para troca.
6. Adicionar fotos reais e descrição.
7. Definir destino desejado, datas flexíveis e preferências de troca.
8. Pré-visualizar anúncio e confirmar publicação.

Estados do anúncio: rascunho → publicado/ativo → pausado → reservado/em negociação → concluído → expirado/removido. Transições devem ser auditadas.

### 3.2 Compatibilidade
Pontuação inicial explicável (0–100), ajustável após dados reais:
- Destino/resort compatível: 30.
- Interseção de datas e flexibilidade: 25.
- Tipo de operação compatível (troca/aluguel): 15.
- Capacidade de hóspedes: 10.
- Preferências e estilo de viagem consentidos: 10.
- Completude, atualidade e confiabilidade do anúncio: 10.

**Hard filters antes do score:** anúncio ativo, datas válidas, capacidade, tipo permitido e regras do anúncio. Um score alto nunca deve superar um hard filter.

Para troca bilateral, calcular compatibilidade A→B e B→A; só apresentar “match recíproco” quando ambas as direções forem compatíveis. Não afirmar que uma troca está garantida.

### 3.3 Proposta com um clique, sem ação irreversível
- Um clique abre a proposta pré-preenchida.
- O usuário revisa datas, condições e mensagem.
- Envio exige confirmação explícita.
- O sistema registra origem do match, versão do anúncio e consentimento.
- Aceite, recusa, contraproposta e expiração ficam auditáveis.
- Nenhum pagamento, reserva ou compromisso é criado silenciosamente.

---

## 4. Arquitetura técnica compatível com o produto atual

### 4.1 Estado atual
- Frontend principal: `index.html` com JavaScript e event delegation.
- Backend: Supabase (Postgres, Auth, Storage, Edge Functions e Realtime).
- Publicação: GitHub → Cloudflare Pages.
- Não há React/Vite no frontend principal atual. Componentes React abaixo são referência de organização para uma migração futura, não instrução para reescrever agora.

### 4.2 Eventos em tempo real
Usar Supabase Realtime/Postgres Changes para:
- Novas publicações e comentários.
- Criação, atualização, pausa e expiração de anúncios.
- Entrada/saída de membros de Clubs.
- Atualização de contadores e desafios.

Regras:
- Debounce/agregação no cliente.
- Não recarregar toda a página por cada evento.
- Revalidar os dados necessários por módulo.
- Reconectar com backoff e mostrar estado “reconectando”.
- Para grandes volumes, migrar para Broadcast/filas e projeções materializadas.
- SSE é alternativa para streams somente de servidor; WebSocket/Realtime é a escolha natural para presença e interações bidirecionais.

### 4.3 Entidades e dados sugeridos
Reutilizar primeiro:
- `swapstay_clubs`
- `swapstay_club_members`
- `posts`
- `post_likes`
- `comments`
- `stories`
- `listings`
- `weeks`
- `resorts`
- `user_events`
- `swapstay_daily_challenge_completions`

Extensões futuras, somente após revisão de schema/RLS:
- `destination_places`: destino canônico, coordenadas, fonte e confiança da geocodificação.
- `club_activity_events`: eventos públicos derivados, sem dados pessoais desnecessários.
- `club_reputation_events`: origem, regra, pontos, reversão e data.
- `club_badges` / `user_club_badges`: catálogo e concessões auditáveis.
- `listing_match_candidates`: candidatos e score explicável; recalcular quando anúncio/período mudar.
- `listing_match_preferences`: destino, datas flexíveis, capacidade e modalidade.
- `club_challenge_definitions`: desafios versionados.
- `club_challenge_completions`: conclusão validada e recompensa.

### 4.4 Segurança e RLS
- Catálogo de Clubs ativos pode ser público; membership continua restrito ao próprio usuário.
- Conteúdo do mapa deve ser agregado e explicitamente público.
- Dados privados de anúncios, reservas e propostas nunca entram no payload público.
- Edge Functions que usam service role filtram campos e validam autorização no servidor.
- Nunca confiar em `user_metadata` para autorização.
- Toda nova tabela exposta deve ter RLS habilitado e policies específicas.
- Reputação e badges são calculados no servidor ou por funções controladas; cliente não pode editar pontos.
- Rate limit, anti-spam e auditoria para publicação, proposta e desafio.

### 4.5 Performance
Metas de produto:
- Primeiro conteúdo útil em até 2 s em conexão móvel razoável (p75).
- LCP até 2,5 s (p75).
- Interação principal até 200 ms em dispositivos de referência.
- Carregar imagens sob demanda, usar dimensões e placeholders, limitar cards iniciais.
- Paginação/cursor no feed; não baixar 100 publicações, todos os comentários e todas as curtidas de uma só vez em escala.
- Cache curto para catálogo público; nunca armazenar sessão, mensagens ou dados privados no Service Worker.
- Atualizações realtime pequenas e localizadas.
- Lazy-load do mapa e dos módulos abaixo da primeira dobra.

---

## 5. Proteção contra tela em branco e regressões

A tela em branco é bloqueadora P0. Nenhuma funcionalidade nova pode ser publicada sem:
1. Parser JavaScript executado em todos os scripts inline e arquivos JS.
2. Teste de build/publicação em branch isolada.
3. Teste de rota inicial, rota Clubs, reload direto e navegação mobile.
4. Erros não críticos não podem apagar o conteúdo já renderizado.
5. Error boundary por módulo; fallback visível e botão de tentar novamente.
6. Boot guard com timeout e estado de recuperação; nunca deixar `#main` vazio.
7. Verificação de links, imagens e chamadas Supabase.
8. Smoke test pós-deploy na URL pública e confirmação do SHA publicado.
9. Rollback documentado para último deploy conhecido como bom.

**Causa raiz confirmada nesta rodada:** erro de sintaxe no encadeamento da rota `clubs` em `go(p)` — `await community()` ficou imediatamente seguido por outro `else`, gerando `SyntaxError: Unexpected token 'else'`. Como o script principal inteiro não era compilado, a inicialização podia falhar antes de montar a interface. Corrigido em branch isolada e todos os scripts inline passaram novamente pelo parser.

---

## 6. Métricas de sucesso

- Visitantes que descobrem um Club e membros que entram voluntariamente.
- Participantes ativos semanais por Club.
- Percentual de publicações com dica marcada como útil.
- Respostas úteis por pergunta.
- Ofertas ativas abertas a partir de contexto de Club.
- Propostas iniciadas e propostas recíprocas qualificadas.
- Conversão de publicação de semana para anúncio completo.
- Taxa de erro de boot, falha de navegação e tela vazia (meta: zero).
- Tempo de carregamento por rota e por módulo.

Não otimizar apenas para tempo de tela, curtidas ou quantidade de notificações.

---

## 7. Plano de execução

### Fase 0 — Estabilidade (P0)
- Corrigir erro de sintaxe da rota Clubs.
- Preservar navegação direta e restauração após reload.
- Validar scripts inline antes de cada commit.
- Smoke test no Cloudflare depois do deploy.

### Fase 1 — Impacto visual com dados existentes (P1)
- Command Center.
- Indicadores reais.
- Radar de destinos em lista/chips até geocodificação.
- Flash Swaps com anúncios reais ativos.
- [x] RPC público sanitizado de Flash Swaps para visitantes, sem proprietário/perfil ou dados de reserva.
- Destaques de contribuição com regra transparente.
- Realtime para posts, comentários, anúncios e membership.
- Estados vazios premium e responsivos.

### Fase 2 — Mapa geográfico (P1)
- [x] Colunas de coordenadas, precisão, fonte e data em `resorts`.
- [x] Edge Function de geocodificação progressiva com validação cidade/estado/país.
- [x] RPC pública agregada sem dados de membros ou reservas.
- [x] Mapa Leaflet/OpenStreetMap e lista acessível de destinos.
- [ ] Smoke test visual desktop/mobile e validação da geocodificação em produção.
- [ ] Painel lateral mais rico, filtros por temporada/modalidade e agrupamento avançado.

### Fase 3 — Conversão contextual (P1)
- Ofertas por resort/região sob publicações.
- Deep links para anúncio.
- Proposta pré-preenchida e confirmada pelo usuário.
- Acompanhamento de origem e conversão.

### Fase 4 — Reputação e desafios (P2)
- Eventos de reputação auditáveis.
- Badges automáticos.
- Desafios versionados e validação anti-fraude.
- Painel pessoal de progresso.

### Fase 5 — Match engine (P1/P2)
- [x] Preferências de destino e flexibilidade de datas no cadastro da oferta de troca.
- [x] Edição das preferências em ofertas de troca já publicadas, sem precisar republicar a semana.
- [x] Função segura para match bilateral: os dois cotistas precisam desejar o destino um do outro.
- [x] Hard filters de status ativo, semana disponível, modalidade troca e flexibilidade temporal.
- [x] Score explicável e botão para consultar matches em Minhas Semanas.
- [ ] Teste E2E com duas contas e semanas de teste autorizadas.
- [ ] Proposta pré-preenchida a partir do match e alertas consentidos.

### Definition of Done
- Código revisado em branch, parser e testes estáticos aprovados.
- Testes RLS e autorização aprovados para qualquer alteração de dados.
- E2E desktop e mobile.
- Sem erros críticos no log.
- Deploy Cloudflare confirmado e smoke test realizado.
- Documentação de implementação atualizada.
- Nenhuma regressão nos Clubs, Luma, CRM, marketplace, login, cadastro ou notificações.

---

## 8. Prompt mestre para equipe de engenharia/design

> Atue como Principal Product Designer, Principal Engineer, Arquiteto de Software e CPO do SwapStay. Evolua os SwapStay Clubs de uma página de feed para um ecossistema comunitário de viagens com descoberta, reputação, desafios, oportunidades reais e conversão contextual para o marketplace.
>
> Antes de alterar qualquer arquivo, inspecione a arquitetura real, o branch atual, o schema, as policies RLS, os componentes e as integrações existentes. Preserve funcionalidades já implantadas. O frontend atual é HTML/JavaScript estático com event delegation e Supabase; não migre para React/Vite nem reescreva a aplicação sem uma etapa de migração aprovada.
>
> Entregue um Command Center visualmente premium, responsivo e rápido, com indicadores reais, Radar de Destinos, Flash Swaps, contribuições em destaque, desafio diário e integração Clube→Marketplace. O mapa deve usar coordenadas verificadas de destinos, nunca localização física de membros. Enquanto não houver coordenadas confiáveis, apresente uma lista/radar de destinos e não simule um mapa geográfico.
>
> Flash Swaps devem exibir somente anúncios públicos com status active. Mostre fotos apenas quando existirem, datas apenas quando publicadas, preço apenas quando informado e link direto para o anúncio. Um resort cadastrado no catálogo não é uma oferta. Se não houver oferta, mostre um estado vazio honesto.
>
> Implemente reputação por utilidade com critérios públicos e auditáveis, desafios que estimulem conhecimento e ajuda real, e badges que não se confundam com certificação. Não permita que curtidas isoladas, automações ou pagamentos manipulem a reputação.
>
> Integre publicações a ofertas ativas do mesmo resort/região com um carrossel discreto e contextual. O CTA pode abrir uma proposta pré-preenchida, mas o usuário deve revisar e confirmar antes do envio. Nunca crie reserva, pagamento ou compromisso sem confirmação.
>
> Implemente atualizações realtime por módulo, com debounce, reconexão, paginação e estados de carregamento/erro/vazio. Use Supabase Realtime/WebSockets para eventos bidirecionais e avalie SSE apenas para streams unidirecionais. Otimize imagens, consultas e carregamento progressivo.
>
> Proteja rigorosamente RLS, privacidade e autorização. Não exponha dados pessoais, mensagens, CRM, reservas, documentos ou localização privada. Não use service role no navegador. Toda nova tabela exposta deve ter RLS e policies específicas.
>
> Prioridade máxima: eliminar telas em branco. Antes de cada commit, faça parse de todos os scripts JavaScript; valide rotas, reload, inicialização, erros assíncronos, fallback por módulo, desktop e mobile. Não deixe exceções não críticas apagarem a tela atual. Faça deploy isolado, smoke test público e confirme o SHA publicado. Se qualquer teste crítico falhar, não publique e reverta a branch.
>
> Trabalhe em fases pequenas, com commits claros, relatórios de arquivos alterados, testes executados, limitações e itens pendentes. Não declare algo como concluído sem evidência observável. Preserve o princípio SwapStay: comunidade gratuita, aberta e acolhedora; monetização opcional, contextual e nunca coercitiva.
