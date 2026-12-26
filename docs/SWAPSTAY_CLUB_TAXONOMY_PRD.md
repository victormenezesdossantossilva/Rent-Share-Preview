# PRD — Taxonomia Ampliada e Simples dos SwapStay Clubs

**Status:** proposta pronta para validação de Produto e Engenharia  
**Objetivo:** permitir que qualquer viajante encontre comunidades pelo tipo de viagem, companhia, orçamento ou interesse, sem exigir conhecimento prévio de multipropriedade.

## 1. Princípios de produto

- Linguagem simples, inclusiva e compreensível.
- Um Club pode ter uma categoria principal e várias tags secundárias.
- Categorias são conteúdo administrável no banco, não enums hardcoded no frontend.
- A taxonomia organiza a descoberta; não limita a entrada de membros.
- Preservar os Clubs existentes, seus IDs, membros, posts e histórico.

## 2. Taxonomia inicial

### Estilos de destino
1. Praia e Sol
2. Serra e Frio
3. Natureza e Aventura
4. Cultura e Cidades

### Companhia e momento
5. Família com Crianças
6. Viagem a Dois
7. Viajando Sozinho (Solo)
8. Turma de Amigos
9. Terceira Idade Ativa
10. Viagem com Pets

### Perfil de consumo e orçamento
11. Luxo e All-Inclusive
12. Luxo Acessível
13. Viagem Econômica
14. Trabalho Remoto (Nômades)

### Experiências e interesses
15. Boa Mesa e Vinhos
16. Viagens de Carro (Road Trips)
17. Esportes e Bem-Estar
18. Feriados e Curtas Temporadas

### Ecossistema SwapStay
19. Donos de Cotas e Multipropriedade
20. Troca de Experiências (Dúvidas e Ajuda)

Cada categoria terá slug estável, nome, descrição curta, emoji/ícone, ordem, estado ativo e família. O texto visível poderá ser alterado sem mudar o slug.

## 3. Experiência de descoberta

### Entrada nos Clubs
- Cabeçalho “Encontre sua comunidade”.
- Campo de busca por nome, destino ou interesse.
- Filtros horizontais por família em mobile e barra lateral em telas largas.
- Tags selecionáveis em chips; múltiplas categorias podem ser combinadas.
- Grade fluida de cards com nome, descrição curta, número de membros e botão “Entrar”.
- Aba “Meus Clubs” separada de “Descobrir”.
- Estados claros para carregamento, lista vazia e erro.
- Ordenação padrão: Clubs recomendados/ativos, com “A–Z” como alternativa; não ordenar apenas por tamanho.

### Responsividade
- Mobile: uma coluna em telas estreitas, duas em telas médias; chips horizontais com scroll.
- Desktop: 3–4 colunas conforme largura.
- Cards com altura consistente e sem truncar nomes longos.
- Acessibilidade: contraste, foco visível, navegação por teclado e labels.

## 4. Modelo de dados proposto

A tabela existente `swapstay_clubs` permanece como entidade principal e conserva IDs, posts e membros.

Adicionar:
- `swapstay_club_categories`: id, slug unique, family, name, description, icon, sort_order, is_active, created_at, updated_at.
- `swapstay_club_category_map`: club_id, category_id, is_primary, created_at; unique(club_id, category_id).
- Opcional `swapstay_club_category_aliases`: alias e categoria para busca por sinônimos.

Não substituir `swapstay_clubs` por uma nova tabela nem transformar a família em enum PostgreSQL. Usar texto validado por CHECK ou tabela de famílias configurável para permitir expansão.

### Famílias estáveis
- destination_style
- company_moment
- budget_profile
- experiences
- swapstay_ecosystem

## 5. Regras administrativas

- Admin pode criar, editar, ordenar, ativar/desativar categorias e associá-las a Clubs.
- Não permitir exclusão física de categoria já usada; usar `is_active=false` e migração de associações.
- Slug é imutável depois de publicado, salvo fluxo de redirect.
- Cada Club deve ter exatamente uma categoria principal e até cinco tags adicionais.
- Categoria inativa não aparece em descoberta, mas continua visível no histórico do Club.
- Nenhuma alteração exige novo deploy do frontend.

## 6. Busca e filtros

- Pesquisa por `name`, `description`, `slug` e aliases.
- Índices em slug, family, is_active, sort_order e nas FKs da tabela de associação.
- Paginação por cursor para listas grandes.
- Filtros combináveis com regra AND entre famílias e OR dentro da mesma família; validar UX em protótipo.
- Não expor contagem de membros de forma que revele grupos privados.

## 7. Migração e compatibilidade

1. Criar tabelas de categorias e associação.
2. Popular as 20 categorias iniciais.
3. Mapear os Clubs atuais às categorias com revisão humana.
4. Manter Clubs sem categoria em “Outros” temporariamente, sem perder visibilidade.
5. Atualizar leitura do frontend para carregar categorias ativas via API.
6. Migrar filtros e cards gradualmente.
7. Remover taxonomia antiga somente após validar que nenhum cliente antigo depende dela.

## 8. Métricas

- Tempo até encontrar e entrar em um Club.
- Uso de filtros e buscas sem resultado.
- Conversão visita → entrada no Club.
- Distribuição de membros por família.
- Percentual de Clubs corretamente categorizados.
- Abandono em mobile.

## 9. Critérios de aceite

1. As 20 categorias podem ser administradas sem alteração no código.
2. Um Club pode ter categoria principal e múltiplas tags.
3. Busca e filtros funcionam em mobile e desktop.
4. IDs, membros, posts e histórico dos Clubs existentes permanecem intactos.
5. Categorias inativas não aparecem como opção de descoberta.
6. Lista de Clubs é paginada e não depende de carregar todos os registros.
7. Leitores de tela e teclado conseguem navegar por categorias e cards.

## 10. Rollout

- Fase 1: schema aditivo e seed de categorias.
- Fase 2: painel administrativo simples para gerenciar taxonomia.
- Fase 3: nova descoberta mobile-first atrás de feature flag.
- Fase 4: migração e revisão de associações dos Clubs atuais.
- Fase 5: ativação geral e remoção gradual dos filtros antigos.
