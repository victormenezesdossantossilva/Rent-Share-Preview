# SwapStay — entrega operacional 2026-12-27

## O que foi implementado

### Entrada e navegação
- O início da plataforma não depende mais de concluir o RPC de onboarding ou inicializar notificações em tempo real para abrir a navegação.
- Falha temporária ao recuperar sessão não bloqueia a área pública.
- A tela de abertura fecha automaticamente após um período curto e também fecha ao tocar em qualquer ponto.
- Ícones da navegação foram substituídos por SVGs de traço, com alvos de toque e estados de foco mais claros.
- O service worker passou para `swapstay-shell-v60`.

### Painel Executivo, Luma e SAC
- Nova rota administrativa **Painel Executivo**, visível apenas para usuários registrados em `luma_crm_admins`.
- Indicadores operacionais, evolução da Luma, fila de atendimento e cobertura de redes de resorts.
- Ações de atendimento permitem atualizar status e registrar nota de resolução.
- A conversa da Luma já cria chamados quando a detecção de suporte identifica necessidade de atendimento humano; o protocolo só é informado após criação ou localização de chamado aberto.
- A execução da análise de relacionamento cria tarefas internas/rascunhos; não envia mensagens externas automaticamente.

### CRM — classificação automática
- Novos campos de classificação: segmento, intenção, confiança, sinais observados, uso de preferências consentidas, data e versão da classificação.
- Função `app_private.swapstay_classify_crm_batch`, executada pelo cron `swapstay-luma-crm-auto-classification` a cada cinco minutos, com lotes de até 1.000 perfis (limite máximo técnico de 2.000).
- A rotina classifica sinais de uso do produto, anúncios, trocas, reservas e conversas. Preferências de viagem só entram na classificação quando há consentimento ativo.
- A classificação não muda o estágio manual, não decide remarketing e não dispara follow-ups. A equipe escolhe os próximos passos.
- O painel mostra resumo e lista paginada de até 50 clientes por página.

### Central de Ajuda
- Nova área pública com manual por assunto, pesquisa no conteúdo e atalhos para conversar com a Luma ou pedir atendimento humano.
- O manual cobre cadastro, busca, semanas, aluguel, trocas, Clubs, comunidade, inbox, serviços, Luma, privacidade e SAC.

### Luma
- Prompt atualizado para manter a persona de Personal Travel e transformar artigos/documentos em explicações naturais.
- A interface não despeja mais a lista de fontes/artigos abaixo das respostas.
- Quando o resort não existe no catálogo, a Luma deve priorizar parceiros e agências já integrados à Central de Viagem, além de fontes oficiais e agências confiáveis, apresentar links úteis e deixar claro que disponibilidade/preço só são confirmados no fornecedor.

### Catálogo RCI / Interval
- Importadas as 12 páginas do diretório brasileiro de intercâmbio da Mahindra, identificado pela própria página como diretório externo powered by RCI: 300 códigos/listagens.
- Após consolidação de registros duplicados, o catálogo brasileiro ficou com **342 resorts**.
- Estado final da base: **354 vínculos RCI / 309 códigos distintos / 338 resorts distintos**; **79 vínculos Interval / 79 códigos / 77 resorts distintos**.
- A consolidação removeu duplicações por nome e localidade normalizados, preservando variantes reais como Río Quente Suites I/II/III e Wish Hotel LG; a auditoria final encontrou zero grupos duplicados e nenhum resort RCI sem UF.
- Sincronização mensal RCI agendada para o dia 1 às 07:15 UTC, com autenticação pelo token interno do scheduler.
- Diretórios de afiliação não representam inventário, datas livres, tarifas, elegibilidade ou disponibilidade confirmada.

## Serviços implantados no Supabase
- `swapstay-ai` v62
- `swapstay-luma-visitor` v21
- `luma-crm-dashboard` v20
- `rci-directory-sync` v6
- Cron CRM: `*/5 * * * *`
- Cron RCI: `15 7 1 * *`

## Validação e publicação
- A migração de classificação automática foi aplicada e a primeira execução processou os 7 perfis existentes.
- A reconciliação RCI buscou 12/12 páginas e importou 300 entradas.
- A base final foi verificada sem grupos duplicados no catálogo brasileiro.
- A publicação em Cloudflare Pages só deve ser considerada confirmada quando o workflow detectar o marcador `2026.12.27-swapstay-ops-v3` no site de produção e o smoke test passar.

### Convites automáticos da Luma
- Nova rotina `app_private.swapstay_luma_invite_batch`, agendada diariamente às 12:15 UTC (09:15 em Fortaleza).
- Convites são notificações internas do app, com texto adaptado ao segmento do CRM e botão para abrir a conversa com a Luma.
- Exige consentimento explícito: `marketing_opt_in=true`, canal `in_app` permitido, `do_not_contact=false` e alertas internos ativos.
- Respeita horário silencioso, limite diário de notificações e intervalo mínimo de 14 dias por pessoa.
- A Central de Preferências do perfil permite autorizar ou revogar convites. Não há disparo por e-mail ou WhatsApp nesta rotina.
- O teste transacional confirmou a criação de uma notificação quando as condições são atendidas e fez rollback; nenhum convite de teste ficou gravado. Os usuários atuais que autorizaram apenas e-mail não recebem convites no app até habilitarem esse canal.


## Estado final do diretório
- A última sincronização de verificação buscou 12/12 páginas, importou 300 entradas, criou zero novos resorts e atualizou cinco registros de localização; a execução seguinte é idempotente para os 300 códigos.
- Estado final: 342 resorts brasileiros no catálogo, 338 resorts vinculados à RCI, 309 códigos RCI distintos, 77 resorts Interval e cobertura de UF preenchida para todos os resorts RCI.
- O diretório importado é o índice brasileiro da Mahindra powered by RCI; ele não comprova que todos os resorts existentes na rede global RCI estejam representados.
- Não há disponibilidade, preço, inventário ou elegibilidade de intercâmbio confirmados pela importação.
- Os dois consentimentos de marketing atuais permitem e-mail, não o canal in-app. Portanto, a rotina diária de convites está ativa, mas não dispara para essas contas até que habilitem explicitamente “Convites da Luma dentro do app”.

### CRM preparado para crescer
- A busca da carteira agora é executada no servidor, não apenas nos 50 registros visíveis na página.
- Pesquisa por nome, @usuário, e-mail exato, segmento e intenção; paginação de 50 por página e limite técnico de 100.
- Índices trigram em nome e username, índices de segmento/intenção e índice de ordenação por classificação recente.
- A busca de e-mail é restrita ao endpoint administrativo; os endereços não são enviados à Luma para classificação.

- A busca CRM que lê e-mail executa em função `SECURITY DEFINER` com `search_path` fixo; execução revogada para `anon`/`authenticated` e concedida apenas a `service_role`. Nenhum acesso direto a `auth.users` foi concedido ao cliente.
