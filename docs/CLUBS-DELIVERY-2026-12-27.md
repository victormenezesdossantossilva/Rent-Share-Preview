# SwapStay Clubs — entrega incremental de 27/12/2026

## Entregue

- Os seis Clubs ativos agora cobrem todas as 20 categorias de viagem do catálogo; foram adicionadas 15 relações de categoria sem alterar IDs de Clubs, membros ou posts.
- Salas internas filtram publicações públicas e oferecem ações de salvar dica e marcar como útil. As ações são limitadas a membros, não contam a própria publicação e não recarregam a página.
- Pontuação orgânica calculada a partir das interações existentes: salvamento de outro viajante = 5 pontos; marcação útil = 3; curtida = 1. Interações do próprio autor são excluídas.
- Badges por critérios de utilidade: Membro Ativo, Especialista Local e Embaixador do Clube. O cálculo é dinâmico, sem cron e sem duplicar eventos.
- Dica de Ouro semanal: exige pelo menos três salvamentos de viajantes diferentes; desempate considera marcações úteis e taxa de utilidade. Sem elegibilidade, não há vencedor artificial.
- Desafios de sala identificados por versão (club-room-v1-*) e registrados na tabela diária existente; um viajante só conclui um desafio por dia.
- O motor de match bilateral agora abre uma proposta editável com contexto pré-preenchido. O usuário ainda revisa e confirma o envio; match não é garantia de troca.
- O clique em oportunidade dentro da sala abre o detalhe da oferta.
- O botão de entrada no Club muda apenas o próprio estado visual; sem reload, navegação, contadores ou toast.
- Catálogo Interval International ampliado com 78 resorts únicos / 79 códigos de afiliação, em 14 UFs, a partir do diretório oficial e páginas individuais.
- Catálogo RCI ampliado com quatro registros atuais verificados, totalizando 49 vínculos RCI.
- Mantida a indicação explícita de que a listagem de afiliados não confirma disponibilidade, elegibilidade, taxas ou inventário de hospedagem.

## Segurança e dados

- Criada public.club_helpful_marks com RLS: cada membro só lê/remove suas próprias marcações; a inserção exige membership no Club e proíbe autoavaliação.
- Agregações públicas de reputação retornam apenas contagens, pontuação e badge; a leitura privilegiada fica em funções auxiliares app_private, chamadas por wrappers SECURITY INVOKER.
- Nenhuma política existente de posts, membros ou autenticação foi ampliada.
- As novas entradas de resorts ficam com status operacional Não verificado, salvo Mercosul Palace, cuja página oficial indica construção/reforma. Afiliação não foi confundida com disponibilidade.

## Cobertura ainda pendente

- O diretório RCI oficial exibe 258 resorts no Brasil; o catálogo SwapStay tem 49 vínculos RCI no momento. A importação RCI ainda não é exaustiva e deve continuar por lotes com verificação de código e resort.
- A cobertura Interval foi capturada das áreas estaduais listadas no diretório oficial consultado em 27/12/2026; mudanças posteriores no diretório exigem reconciliação.
- Geocodificação, imagens e dados operacionais detalhados dos novos resorts ainda precisam de validação individual.
- Teste E2E autenticado de duas contas para confirmar o ciclo bilateral de troca ainda não foi executado.
- A publicação efetiva no Cloudflare Pages ainda precisa ser confirmada após os commits.

## Contagens verificadas no banco em 27/12/2026

- 317 resorts no catálogo.
- 49 vínculos / resorts RCI.
- 79 códigos Interval International, ligados a 78 resorts.
- 10 programas de férias ativos.
- 6 Clubs e 20 categorias ativas mapeadas.

## Testes

- Validação frontend GitHub Actions: aprovada nos commits de código da entrega.
- Smoke browser público: atualizado para mockar Supabase e evitar dependência de rede externa; resultado da nova execução deve ser consultado no GitHub Actions.
