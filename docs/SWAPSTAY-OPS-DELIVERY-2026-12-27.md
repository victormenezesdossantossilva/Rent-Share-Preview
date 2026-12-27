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
- Quando o resort não existe no catálogo, a Luma deve pesquisar fontes oficiais e agências confiáveis, apresentar links úteis e deixar claro que disponibilidade/preço só são confirmados no fornecedor.

### Catálogo RCI / Interval
- Importadas as 12 páginas do diretório brasileiro de intercâmbio da Mahindra, identificado pela própria página como diretório externo powered by RCI: 300 códigos/listagens.
- Após consolidação de registros duplicados, o catálogo brasileiro ficou com **337 resorts**.
- Estado final da base: **349 vínculos RCI / 309 códigos distintos / 333 resorts distintos**; **79 vínculos Interval / 79 códigos / 77 resorts distintos**.
- A consolidação removeu duplicações por nome e localidade normalizados; a auditoria encontrou zero referências de conteúdo de usuário apontando para os IDs duplicados.
- Sincronização mensal RCI agendada para o dia 1 às 07:15 UTC, com autenticação pelo token interno do scheduler.
- Diretórios de afiliação não representam inventário, datas livres, tarifas, elegibilidade ou disponibilidade confirmada.

## Serviços implantados no Supabase
- `swapstay-ai` v61
- `swapstay-luma-visitor` v20
- `luma-crm-dashboard` v18
- `rci-directory-sync` v4
- Cron CRM: `*/5 * * * *`
- Cron RCI: `15 7 1 * *`

## Validação e publicação
- A migração de classificação automática foi aplicada e a primeira execução processou os 7 perfis existentes.
- A reconciliação RCI buscou 12/12 páginas e importou 300 entradas.
- A base final foi verificada sem grupos duplicados no catálogo brasileiro.
- A publicação em Cloudflare Pages só deve ser considerada confirmada quando o workflow detectar o marcador `2026.12.27-swapstay-ops-v1` no site de produção e o smoke test passar.

### Convites automáticos da Luma
- Nova rotina `app_private.swapstay_luma_invite_batch`, agendada diariamente às 12:15 UTC (09:15 em Fortaleza).
- Convites são notificações internas do app, com texto adaptado ao segmento do CRM e botão para abrir a conversa com a Luma.
- Exige consentimento explícito: `marketing_opt_in=true`, canal `in_app` permitido, `do_not_contact=false` e alertas internos ativos.
- Respeita horário silencioso, limite diário de notificações e intervalo mínimo de 14 dias por pessoa.
- A Central de Preferências do perfil permite autorizar ou revogar convites. Não há disparo por e-mail ou WhatsApp nesta rotina.
- O teste transacional confirmou a criação de uma notificação quando as condições são atendidas e fez rollback; nenhum convite de teste ficou gravado. Os usuários atuais que autorizaram apenas e-mail não recebem convites no app até habilitarem esse canal.
