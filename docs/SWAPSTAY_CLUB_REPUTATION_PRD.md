# PRD — Reputação Orgânica por Mérito nos SwapStay Clubs

**Status:** proposta pronta para validação de Produto e Engenharia  
**Princípio:** reconhecimento social baseado em utilidade real, sem dinheiro, créditos, compra de destaque ou custo de serviço externo.

## 1. Problema e objetivo

Os Clubs precisam reconhecer membros que compartilham dicas realmente úteis, sem transformar a comunidade em competição de curtidas. O sistema deve premiar utilidade percebida por outros membros, não volume de publicações.

Objetivos:
- Incentivar roteiros, avaliações práticas e dicas que ajudem outras pessoas a viajar melhor.
- Dar contexto de confiança ao nome do autor.
- Melhorar organicamente a ordem do feed.
- Reconhecer contribuições semanais sem prêmios financeiros.

Fora de escopo: pontos resgatáveis, cashback, saldo, comissão, compra de reputação, impulsionamento pago, ranking público global ou punição automática sem revisão.

## 2. Sinais elegíveis e pontuação

Somente ações de outro membro contam. Ações do autor no próprio conteúdo são sempre excluídas.

| Sinal | Pontos-base | Regra |
|---|---:|---|
| Salvamento de publicação/roteiro | 5 | Um por membro e por post; maior sinal de utilidade |
| Marcação “Foi útil” | 3 | Uma por membro e por post |
| Curtida | 1 | Uma por membro e por post |
| Comentário | 0 | Não pontua diretamente; pode ser considerado apenas após moderação/curadoria |

Os sinais são eventos independentes e deduplicados. Uma mesma pessoa pode salvar e marcar útil o mesmo conteúdo, mas não repetir cada ação. A equipe pode ajustar pesos por configuração no banco, sem alterar o frontend.

### Pontuação efetiva

- Pontos são atribuídos ao autor do conteúdo que recebeu a interação.
- A pontuação de reputação é agregada por membro e, opcionalmente, por Club.
- Para reduzir manipulação, o sistema aplica limites por membro de origem e por dia; recomenda-se limitar a contribuição de um mesmo membro a 10 pontos por autor/dia e limitar a 50 pontos/dia por autor em cada Club.
- Eventos suspeitos ficam pendentes ou são excluídos do cálculo até revisão; não geram punição automática.

## 3. Níveis e badges

Os níveis são exibidos de forma discreta ao lado do nome em posts, comentários e perfil. Não devem ocupar mais espaço que o nome nem competir com o conteúdo.

| Nível | Critérios iniciais sugeridos |
|---|---|
| Membro Ativo | 10 pontos válidos e participação em pelo menos 2 dias distintos |
| Especialista Local | 75 pontos no Club, 5 salvamentos por pelo menos 3 membros diferentes e 3 contribuições úteis |
| Embaixador do Clube | 250 pontos no Club, 15 salvamentos por pelo menos 8 membros diferentes e sem sanção comunitária ativa |

Critérios são configuráveis. O badge deve identificar o contexto: “Especialista Local · Gramado”, por exemplo. O nível não equivale a certificação profissional nem garante a veracidade de toda publicação.

Regras:
- Badge não é comprado nem transferido.
- Reputação pode diminuir quando eventos são removidos por fraude, exclusão de conta ou moderação.
- Recalcular níveis diariamente; atualizar a interface sem exigir reload completo.
- Evitar ranking de pessoas por padrão. Mostrar o próprio progresso e badges públicos.

## 4. “Dica de Ouro da Semana”

Uma publicação por Club recebe o destaque semanal:
- Janela: segunda-feira 00:00 até domingo 23:59, timezone configurado do produto (padrão America/Sao_Paulo).
- Métrica principal: salvamentos únicos por membros elegíveis.
- Desempate: marcações “Foi útil” únicas; depois taxa de utilidade por alcance; por fim publicação mais antiga.
- Elegibilidade mínima: 3 salvamentos de membros distintos, autor não pode salvar o próprio conteúdo, post precisa continuar visível e não estar em moderação.
- Uma publicação não pode vencer semanas consecutivas; se não houver elegíveis, não há destaque naquela semana.
- Exibir selo “Dica de Ouro da Semana”, autor e Club; sem bônus de pontos ou créditos.

## 5. Feed por relevância

Adicionar opção “Para você / Relevância” ao feed do Club, preservando “Mais recentes”.

Fórmula inicial sugerida:

`score = (saves_unicos × 5) + (helpful_unicos × 3) + (likes_unicos × 1)`

Aplicar:
- Decaimento temporal para que dicas antigas não dominem indefinidamente.
- Normalização por membros únicos, não por quantidade bruta de eventos.
- Diversidade: limitar posts consecutivos do mesmo autor.
- Proteção contra posts recém-criados com poucas interações: manter uma faixa de conteúdo recente em exploração.
- Nunca incluir comentários, visualizações ou cliques como sinal de mérito sem validação de utilidade.

O feed deve explicar discretamente “Ordenado por utilidade da comunidade”. A ordenação não pode esconder posts recentes de membros novos.

## 6. Modelo de dados proposto

Reutilizar estruturas existentes:
- `posts` e `posts.club_id`
- `post_likes`
- `saved_posts`
- `swapstay_club_members`
- `comments`

Adicionar, após aprovação:
- `club_helpful_marks`: (club_id, post_id, actor_user_id, created_at), unique(actor_user_id, post_id).
- `club_reputation_events`: ledger append-only com actor, recipient, club, post, event_type, points, status, created_at, dedupe_key.
- `club_reputation_totals`: agregados por user_id e club_id.
- `club_reputation_rules`: pesos, limites e thresholds configuráveis.
- `club_weekly_highlights`: um registro por club_id e week_start.

Não duplicar curtidas ou salvamentos em tabelas paralelas. Eventos de reputação referenciam as ações originais e podem ser recalculados. A tabela de eventos deve ter chave única que impeça pontuar duas vezes a mesma ação.

## 7. Processamento sem custo operacional adicional

Não introduzir Redis, Kafka, serviços de analytics pagos ou chamadas de IA.
- PostgreSQL triggers registram eventos leves quando uma interação elegível é criada/removida.
- Processamento agregado via pg_cron em lotes, preferencialmente reutilizando a infraestrutura de filas existente.
- Índices em (club_id, created_at), (recipient_user_id, club_id), (post_id, actor_user_id).
- Cache somente para leitura pública se houver necessidade comprovada; invalidar por atualização do agregado.
- Não recalcular toda a reputação em cada renderização do feed.

## 8. Prevenção de abuso e privacidade

- Unique constraints para likes, saves e helpful marks.
- Bloquear auto-interação.
- Rate limits por ator e por janela.
- Detectar padrões concentrados: contas recém-criadas, ciclos recíprocos, repetição de dispositivos/IP apenas quando legalmente justificado e com retenção mínima.
- Não usar fingerprinting invasivo.
- Excluir ações de contas suspensas, conteúdo removido ou interação revertida.
- Manter trilha de auditoria; revisão humana para sanções.
- Usuários podem contestar correções de reputação.

## 9. Componentes e experiência

- `ReputationBadge`: ícone pequeno + label curto, com tooltip acessível.
- `ClubReputationProgress`: progresso privado para o próximo nível.
- `GoldenTipCard`: destaque semanal no topo do Club, com imagem do post original.
- `FeedSortControl`: “Relevância” e “Recentes”.
- `HelpfulAction`: botão “Foi útil” com estado selecionado e contagem discreta.
- Mobile: alvo touch mínimo de 44 px; badge nunca deve truncar o nome; leitores de tela recebem o nível por texto.

## 10. Métricas de sucesso

- Salvamentos por publicação e por membro ativo.
- Percentual de posts com pelo menos um salvamento.
- Retenção de leitores nos Clubs.
- Diversidade de autores reconhecidos.
- Taxa de remoção de eventos suspeitos.
- Distribuição dos níveis (evitar inflação de badges).
- Tempo de resposta do feed.

Não otimizar para curtidas totais ou número bruto de posts.

## 11. Critérios de aceite

1. Auto-interação nunca gera pontos.
2. Repetição da mesma ação não gera duplicidade.
3. Salvar, curtir e marcar útil geram os pesos definidos, após validação.
4. Reverter/remover interação retira a pontuação correspondente.
5. Um mesmo membro não consegue inflar a reputação com múltiplas contas/ações repetidas sem ser sinalizado.
6. “Dica de Ouro” exige o mínimo de membros distintos e respeita desempates.
7. Feed “Relevância” mantém diversidade e uma faixa de conteúdo recente.
8. Nenhuma funcionalidade exige pagamento, compra de badge ou serviço externo.

## 12. Plano de rollout

1. Instrumentação e migração aditiva em ambiente de teste.
2. Backfill de interações históricas com janela limitada e regras antiabuso.
3. Lançamento interno em um Club piloto.
4. Comparar “Recentes” e “Relevância” por 2 semanas.
5. Ajustar pesos/limites no banco.
6. Ativar para todos os Clubs com opção de ordenação por recentes preservada.
