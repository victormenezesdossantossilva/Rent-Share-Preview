# SwapStay — Documento Mestre de Produto e Execução
**Versão:** 1.0 | **Data:** 26/12/2026  
**Status:** Documento vivo. Distingue funcionalidades verificadas, limites e próximos passos.

## 1. Visão
O SwapStay é uma comunidade gratuita para descobrir, compartilhar, trocar e alugar estadias, incluindo multipropriedade. Deve ter valor durante todo o ano, mesmo quando o membro não está procurando hospedagem.

**Promessa:** inspirar, aproximar pessoas, encontrar oportunidades compatíveis e apoiar a jornada antes, durante e depois da estadia.

### Princípios
- Feed, comunidade, Clubs, busca e conversas essenciais permanecem gratuitos.
- Monetização futura opcional e transparente; nunca bloquear o núcleo gratuito.
- Consentimento específico para personalização, push e e-mail.
- Sem escassez artificial, avaliações compradas ou pressão para publicar.
- Verificação reduz riscos, mas nunca garante segurança absoluta.
- Regras de multipropriedade devem ser específicas e verificáveis; não inventar taxas, direitos, disponibilidade ou elegibilidade.
- Documentos, CPF, contatos e dados de reservas não devem aparecer em posts públicos nem ser enviados à Luma sem necessidade e autorização.

## 2. Jornada do membro
1. **Inspiração:** feed, stories, fotos, relatos e dicas reais.
2. **Descoberta:** preferências de destino, praia/montanha, descanso/aventura, companhia, capacidade e período.
3. **Comunidade:** Clubs, conversas e desafios voluntários.
4. **Oferta:** anúncio de imóvel ou semana com empreendimento, datas, capacidade, modalidade e condições.
5. **Match:** busca salva comparada com novas ofertas ativas.
6. **Negociação:** conversa direta e esclarecimento de condições.
7. **Confiança:** verificação opcional e avaliações vinculadas a experiências elegíveis.
8. **Pós-estadia:** confirmação bilateral, avaliação e compartilhamento opcional.
9. **Retenção:** Luma recomenda destinos, Clubs e conversas com base em interesses autorizados, sem bombardear o membro.

## 3. Pilares e estado real

### A. Feed e comunidade viva
**Já implementado no código/banco**
- Feed social, publicações, mídia e stories.
- Seis Clubs: Alma Praiana; Frio & Montanha; Viajar em Família; Universo da Multipropriedade; Viajar Bem Gastando Menos; Sabores do Mundo.
- Adesão voluntária, posts associados a Clubs e notificações in-app conforme preferência.
- Pergunta/desafio diário e registro de conclusão; sequência sem punição.
- Luma membro consulta Clubs e conversas recentes relevantes.
- CRM acompanha indicadores agregados de atividade dos Clubs.

**Próximas melhorias**
- Calendário editorial por Club, moderação, denúncia, bloqueio e administradores.
- Recomendações baseadas em preferências autorizadas.
- Digest opcional para reduzir excesso de notificações.

### B. Cotistas e anfitriões
**Já existe**
- Estruturas de semanas, empreendimentos, anúncios e modalidades de aluguel/troca.
- Publicação e consulta de ofertas.
- Cadastro express foi desenvolvido em commits anteriores, mas ainda exige teste ponta a ponta na interface publicada.

**Próximas melhorias**
- Formulário progressivo: empreendimento, unidade/cota, semana/período, capacidade, modalidade e condições.
- Validação por empreendimento; distinguir regras confirmadas das declarações do anunciante.
- Checklist de documentos, histórico de alterações e transparência de taxas, restrições, prazos e elegibilidade.
- Não apresentar orientação automatizada como parecer jurídico.

### C. Match e alertas
**Já implementado/verificado**
- `saved_searches` armazena critérios e status ativo.
- Trigger compara novos anúncios ativos com buscas salvas.
- Notificação in-app de match.
- `notifications.listing_id` e `saved_search_id` identificam oferta e busca e permitem deduplicação.
- Central de notificações tem ação direta para abrir o anúncio.
- Infraestrutura Web Push: inscrição explícita por dispositivo, VAPID e função `push-dispatch`.
- Push de match agora abre diretamente a oferta.

**Limites**
- Match atual usa texto, modalidade e mês; não é ranking semântico avançado.
- Push depende de permissão do navegador e dispositivo inscrito.
- E-mail de match ainda não tem provedor configurado; não prometer envio.
- Tela única de preferências por canal/frequência e testes de opt-out ainda são necessários.
- Alteração/reativação de anúncio e mudança de critérios precisam de testes próprios.

**Próximas melhorias**
- Pontuação explicável por destino, datas, modalidade, capacidade, estilo e orçamento quando informado.
- Preferências separadas para in-app, push e e-mail; frequência, horários silenciosos e pausa.
- E-mail somente após escolha/configuração do provedor, domínio validado, templates, descadastro e logs.

### D. Confiança e reputação
**Já implementado**
- Estrutura de verificação em etapas e consentimentos para identidade/biometria.
- Avaliações de usuários e respostas.
- Solicitação de avaliação pós-estadia após confirmação bilateral de conclusão de aluguel/troca.
- Teste dos triggers realizado; não equivale a teste E2E completo em navegador.

**Limites**
- Didit não está operacional: credenciais, workflow e segredo de webhook não configurados.
- Não anunciar biometria ativa nem garantia de segurança.
- Políticas legais de dados biométricos, retenção, revogação e operador precisam estar prontas antes da ativação.
- Só chamar avaliação de verificada quando vinculada a transação concluída e elegível.

**Próximas melhorias**
- Perfil de reputação transparente: quantidade e média de avaliações, avaliações recentes e verificação em campos separados.
- Denúncia, contestação, moderação e prevenção de avaliações retaliatórias.
- Não criar score secreto ou opaco de confiabilidade.

## 4. Papel da Luma
- **Visitante:** apresenta a comunidade e convida a conhecer, sem dados privados.
- **Membro:** Personal Travel; planeja viagens, interpreta preferências, recomenda Clubs e ofertas e orienta suporte dentro das permissões.
- **Criador/admin:** CRM e ferramentas internas apenas para a conta autorizada.
- Luma pode sugerir e preparar textos; entrar em Club, publicar, negociar, ativar alertas e concluir reservas exigem ação explícita do membro.
- Preferências devem ser salvas/usadas segundo consentimento e controles do membro.

## 5. Dados e eventos
Entidades identificadas: `posts`, `stories`, `post_media`, `swapstay_clubs`, `swapstay_club_members`, `listings`, `weeks`, `resorts`, `saved_listings`, `saved_searches`, `notifications`, `push_subscriptions`, `user_preferences`, `luma_contact_preferences`, `verification_requests`, `user_reviews`, `user_review_replies`, confirmações privadas de conclusão, `luma_support_cases` e dados agregados do CRM.

Eventos a medir sem conteúdo privado: onboarding concluído, preferência salva, Club associado, publicação, desafio concluído, busca salva, anúncio publicado, match criado, alerta aberto, conversa iniciada, pedido de aluguel/troca, estadia concluída e avaliação enviada. Guardar IDs de referência e timestamps necessários; evitar cópias de conversas ou documentos em analytics.

## 6. Roadmap

### Curto prazo — fundação confiável
1. Publicar e validar a interface atual no Cloudflare Pages.
2. Testar em navegador autenticado: entrar em Club, publicar, receber alerta, abrir anúncio e concluir desafio.
3. Testar match com dois usuários: deduplicação, modalidade, mês, anúncio inativo e anúncio do próprio usuário.
4. Criar central de preferências: in-app, push por dispositivo, horários silenciosos e pausa de buscas.
5. Revisar RLS, permissões, índices e logs.
6. Documentar regras de anúncio e condições por empreendimento.

### Médio prazo — inteligência e relacionamento
1. Melhorar ranking de match e explicar por que uma oferta combina.
2. Luma recomenda Clubs e conversas usando preferências autorizadas.
3. Digest opcional e e-mail transacional após configuração de provedor.
4. Moderação, denúncias e gestão de comunidade.
5. Painel de reputação com avaliações elegíveis e verificação separada.
6. Completar onboarding progressivo de cotistas e validações por empreendimento.

### Longo prazo — ecossistema
1. Match semântico e multimodal.
2. Calendário colaborativo e eventos.
3. Indicação com prevenção a abuso e sem recompensa por avaliação positiva.
4. Proteção opcional de troca somente após desenho jurídico, operacional e financeiro.
5. Verificação externa após due diligence, contrato e políticas de dados.
6. PWA/app com push confiável, preferências sincronizadas e acessibilidade.

## 7. Métricas
- Ativação: perfil/preferências concluídos e entrada em Club.
- Retenção: WAU/MAU e retorno em 7/30 dias.
- Comunidade: publicações úteis, respostas, denúncias por mil posts e tempo de moderação.
- Marketplace: buscas salvas, anúncios elegíveis, matches úteis, abertura de alertas, conversas e estadias concluídas.
- Confiança: avaliações pós-estadia, disputas, cancelamentos e tempo de resolução.
- Notificações: entrega, abertura, opt-out, push inválido e reclamações.
- Não otimizar apenas volume de notificações, tempo de tela ou número bruto de posts.

## 8. Critérios de aceite
- Testar como visitante, membro comum e administrador quando aplicável.
- Testar RLS/autorização com dois usuários distintos.
- Consentimentos respeitados e opt-out funcional.
- Sem dados sensíveis em logs, analytics, prompts públicos ou notificações.
- Tratar estados vazios, erros, rede lenta e duplicidade.
- Verificar mobile, desktop e acessibilidade básica.
- Confirmar deploy antes de anunciar disponibilidade pública.
- Marcar itens sem provedor, credencial ou aprovação legal como pendentes.

## 9. Registro da entrega — 26/12/2026
- Match atualizado para associar notificação ao anúncio e à busca salva, evitar duplicidade e considerar anúncios ativos.
- Adicionadas colunas `listing_id` e `saved_search_id` em `notifications`.
- `push-dispatch` agora usa título específico de match e abre o anúncio.
- Central de Notificações ganhou ação “Ver oferta”.
- Interface ainda depende de confirmação de publicação no Cloudflare.
- E-mail de alertas permanece planejado, não ativo.


## Especificação funcional e técnica detalhada
Consulte também o PRD completo em [docs/PRD-SwapStay-Platform-Evolution.md](./PRD-SwapStay-Platform-Evolution.md), com arquitetura lógica, regras de negócio, fluxos, critérios de aceite, segurança, conformidade, dependências e roadmap.
