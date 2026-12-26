# PRD + Especificação Técnica — SwapStay
**Versão:** 1.0 | **Data:** 26/12/2026 | **Status:** Especificação para implementação incremental

**Base técnica observada:** frontend estático index.html, Supabase (Postgres/Auth/Storage/Edge Functions), GitHub e Cloudflare Pages.

> Este PRD distingue o que já foi observado do que é proposto. Documento aprovado não significa funcionalidade publicada. Segurança absoluta não existe; o objetivo é reduzir riscos, informar o membro e oferecer prevenção e resposta.

## 1. Visão, problema e objetivos

O SwapStay será uma comunidade gratuita para descobrir, compartilhar, trocar e alugar estadias, incluindo oportunidades de multipropriedade. Deve ter valor durante todo o ano, inclusive quando o membro não procura hospedagem.

**Promessa:** inspirar, aproximar pessoas, encontrar oportunidades compatíveis e apoiar a jornada antes, durante e depois da estadia.

Problemas que resolve:
1. Viajantes não encontram facilmente pessoas com interesses semelhantes.
2. Cotistas têm dificuldade para organizar e divulgar semanas com informações claras.
3. Membros perdem oportunidades por não acompanhar o marketplace continuamente.
4. Condições de troca, aluguel e multipropriedade podem ser pouco transparentes.
5. Experiências pós-estadia não retornam à comunidade e reputação pode não refletir transações reais.

Objetivos: aumentar ativação e retorno voluntário; reduzir tempo e erros de publicação; aumentar relevância dos matches; melhorar transparência; elevar avaliações elegíveis e resolução de problemas; preservar o núcleo gratuito.

**Não objetivos do primeiro lançamento:** garantir juridicamente toda oferta, eliminar fraude, administrar condomínios, custodiar pagamentos sem desenho específico, automatizar parecer jurídico ou usar IA para decidir sozinha quem é confiável.

## 2. Princípios e regras transversais
1. Feed, Clubs, busca, publicação básica e conversas essenciais permanecem gratuitos.
2. Entrar em Club não significa consentir com e-mail, push ou enriquecimento de perfil. Solicitar autorização separada, reversível e clara para personalização.
3. Perfil público não expõe documentos, CPF, endereço residencial, unidade ou dados privados de reserva.
4. Diferenciar informação verificada, declarada, pendente e regra específica do empreendimento.
5. Sem escassez falsa, contadores inventados, recompensas por avaliação positiva ou notificações insistentes.
6. Verificação reduz riscos, mas nunca significa garantia absoluta.
7. Distinguir aluguel comum, hospedagem, cessão de uso, intercâmbio e fração de tempo de multipropriedade.
8. Ações externas ou irreversíveis exigem confirmação clara do membro.

## 3. Personas e permissões

| Persona | Necessidade | Permissões |
|---|---|---|
| Visitante | Entender e explorar conteúdo público | Áreas públicas e Luma visitante; sem dados privados |
| Viajante/membro | Inspirar-se, salvar buscas e viajar | Perfil próprio, feed, Clubs, marketplace e alertas autorizados |
| Cotista/anfitrião | Publicar e gerir disponibilidade | Gerenciar próprios anúncios e responder interessados |
| Interessado/hóspede | Comparar e negociar | Consultar oferta, conversar e acompanhar próprios pedidos |
| Moderador | Proteger a comunidade | Revisar denúncias e aplicar medidas autorizadas |
| SAC/operação | Resolver problemas | Acesso mínimo a casos atribuídos e trilha de auditoria |
| Administrador | Configurar e acompanhar | Allowlist, MFA, privilégios mínimos e auditoria |

Luma visitante não acessa marketplace privado, histórico, CRM ou casos de membros. Luma membro usa apenas dados próprios e autorizados. Recursos administrativos são autorizados no backend, não apenas escondidos na interface.

---

# 4. Módulo A — Clubs, Feed e Engajamento

## Objetivo
Transformar afinidades em comunidades vivas. Clubs geram conversas e conteúdo útil; o conteúdo inspira destinos e, quando houver correspondência real, leva ao marketplace sem transformar o feed em publicidade.

## Arquitetura lógica
- Catálogo de Clubs: nome, slug, descrição, imagem/emoji, estado, regras, moderadores.
- Associação membro–Club: estado, data, preferência de aviso e consentimento de personalização separados.
- Feed: posts gerais e vinculados a Club, stories, mídia, comentários, reações e denúncias.
- Tags estruturadas de destino: país, cidade, região e resort, vinculadas a entidades existentes quando possível.
- Calendário editorial e desafios: pautas semanais e perguntas com prazo e regras.
- Recomendação: afinidades declaradas e ações explícitas; não inferir atributos sensíveis.
- Luma: sugere Club, pauta ou conteúdo; nunca publica nem associa alguém sem ação explícita.

## Funcionalidades
1. Catálogo pesquisável de Clubs com descrição, regras e posts recentes.
2. Entrar/sair livremente; estado de associação visível.
3. Preferência de avisos individual por Club.
4. Ao entrar, pergunta opcional: “Quer usar esse interesse para personalizar recomendações e buscas?”.
5. Publicar texto, foto, roteiro e dica; marcar destino/resort com autocomplete.
6. Feed unificado com conteúdo geral e de Clubs, rotulado por origem.
7. Card de destino em post somente quando destino estiver identificado; botão consulta ofertas ativas reais.
8. Desafio semanal por Club e pergunta diária geral, sempre voluntários.
9. Destaque editorial por utilidade, atualidade e interação autêntica, não só likes.
10. Denunciar, bloquear usuário, silenciar Club e solicitar revisão.

## Regras de negócio
- Entrar em Club não ativa marketing, e-mail ou push.
- Conteúdo aparece no feed geral somente se for público e a visibilidade permitir.
- Post privado nunca é promovido fora do escopo.
- O autor escolhe a visibilidade; nada se torna público silenciosamente.
- Tags de destino referenciam entidade válida ou são marcadas como texto não verificado.
- Link para marketplace só aparece se houver ofertas ativas; caso contrário, informar que não há ofertas.
- Desafios não exigem dados sensíveis, localização em tempo real ou compra.
- Selos de especialista exigem critérios públicos, evidência e contestação; pagamento ou volume isolado não basta.
- Denúncias e moderação registram motivo, responsável, data e recurso.

## Fluxo
1. Membro abre Clubs & Afinidades e explora temas.
2. Entra em um Club e escolhe separadamente personalização e avisos.
3. Vê pauta/desafio e publica relato ou foto.
4. Associa destino opcionalmente.
5. Conteúdo aparece conforme visibilidade.
6. Leitor abre destino e consulta ofertas reais.
7. Luma pode sugerir salvar uma busca; membro confirma antes de gravar.

## Aceite
- Entrar/sair sem perder posts próprios.
- Preferência de aviso alterável por Club.
- Recusar personalização não impede participação.
- Post privado não aparece publicamente.
- Card não inventa oferta.
- Denúncia cria registro e protege identidade do denunciante.
- RLS impede alteração de associação/post de outro membro.

---

# 5. Módulo B — Publicação descomplicada para cotistas e anfitriões

## Objetivo
Publicar em poucos passos, mantendo dados suficientes para o interessado entender exatamente o que é oferecido e sob quais condições.

## Tipos de ativo
- Imóvel/hospedagem para aluguel.
- Semana/período para aluguel.
- Semana/período para intercâmbio/troca.
- Cessão/uso, somente quando juridicamente aplicável.
- Outros formatos após definição de produto e jurídico.

Não chamar toda semana de propriedade nem inferir titularidade a partir de declaração.

## Arquitetura lógica
- Anúncio: anunciante, modalidade, estado, descrição, fotos, localização aproximada e datas.
- Empreendimento/ativo: resort, unidade ou tipo, cidade, capacidade e amenidades.
- Disponibilidade: período, calendário, capacidade e estado.
- Evidência: tipo de vínculo declarado, documento/referência privada e status de revisão.
- Condições: preço, taxas, caução, despesas, restrições, prazo, hóspedes e cancelamento.
- Auditoria: histórico de edição, revisão, suspensão e republicação.
- Moderação: fila de casos sinalizados.

Reutilizar listings, weeks e resorts existentes após inspeção. Não criar tabelas paralelas sem necessidade.

## Fluxo progressivo
1. Escolher ativo e modalidade.
2. Identificar empreendimento existente ou solicitar cadastro.
3. Informar datas/semana e tipo de período.
4. Informar capacidade, quartos e acessibilidade quando conhecidos.
5. Declarar preço, moeda, taxas, caução, pontos, regras, prazos e cancelamento.
6. Adicionar fotos e descrição sem documentos ou dados de acesso.
7. Confirmar autorização para ofertar e veracidade das informações.
8. Validar campos, datas, conflitos, duplicidade e regras conhecidas.
9. Publicar ou encaminhar para revisão; estados: rascunho, pendente, ativa, pausada, reservada, concluída, rejeitada ou expirada.
10. Editar, pausar, renovar ou retirar.

## Regras
- Data inicial anterior à final; capacidade positiva.
- Evitar sobreposição incompatível para o mesmo ativo/período.
- Não exibir selo “verificado” sem evidência e processo concluído.
- Diferenciar declarado, documento recebido, em análise e validado.
- Exibir preço total e taxas conhecidas; ausência de valor deve ser explícita.
- Informar restrições, elegibilidade, antecedência, convidados e confirmação.
- Anúncio não é reserva até o fluxo transacional confirmar.
- Mudança material após solicitação gera histórico e aviso aos interessados afetados.
- Suspeita pode suspender oferta com motivo e canal de contestação.
- Documentos ficam em Storage privado, nunca no anúncio público.

## Multipropriedade e conformidade
A Lei 13.777/2018 inseriu o regime de multipropriedade no Código Civil. O art. 1.358-B prevê aplicação do capítulo e, de forma supletiva/subsidiária, das demais disposições do Código Civil, da Lei 4.591/1964 e do CDC. A lei trata de fração de tempo, instituição, convenção, direitos e obrigações. A LGPD rege tratamento de dados pessoais.

**Requisito:** manter matriz de regras por empreendimento e tipo de direito, validada por jurídico/operador. Não criar regra universal para todos os resorts. Distinguir multipropriedade formal registrada de programas de pontos, clubes de férias, direito de uso, pool hoteleiro e hospedagem. Legitimidade do anunciante, cessão, locação, restrições e documentos dependem do instrumento e do caso concreto. Sem regra confiável, encaminhar para revisão.

## Aceite
- Cotista cria rascunho e publica no celular.
- Resumo mostra modalidade, datas, capacidade e condições.
- Inconsistências são apontadas antes de publicar.
- Documentos não são públicos.
- Estados e histórico são auditáveis.
- Anunciante pausa/remove sua oferta.
- Sistema não inventa regras desconhecidas.

---

# 6. Módulo C — Matchmaking e alertas multicanal

## Objetivo
Encontrar ofertas relevantes em segundo plano e avisar no canal e momento autorizados, explicando por que houve compatibilidade.

## Entradas
Destino, cidade, região, resort, datas, mês, flexibilidade, duração, modalidade, tipo de ativo, capacidade, estilo de viagem, orçamento quando informado, afinidades de Clubs somente com consentimento e restrições declaradas.

## Arquitetura lógica
1. Perfil de preferências e consentimentos por finalidade.
2. Busca salva editável, pausável e removível.
3. Normalizador de localidade, modalidade, datas e capacidade.
4. Gerador de candidatos por filtros obrigatórios.
5. Pontuação de critérios flexíveis e explicação.
6. Registro de match com anúncio, busca, membro, score, motivos, versão do algoritmo e timestamp.
7. Orquestrador de notificações.
8. Log de entrega com tentativas, status, provider ID, retry e opt-out.

## Pontuação inicial ilustrativa
Aplicar filtros eliminatórios primeiro: anúncio ativo, modalidade, datas, capacidade e elegibilidade conhecida. Depois pontuar:
- Destino/resort/região: 35.
- Datas/flexibilidade: 25.
- Modalidade: 15.
- Tipo de ativo/capacidade: 10.
- Estilo/afinidade: 10.
- Orçamento: 5.

Pesos devem ser calibrados com dados reais. Score flexível nunca compensa filtro obrigatório incompatível. Mostrar razões como “mesmo destino” e “período compatível”, sem prometer adequação.

## Regras
- Busca pertence ao usuário autenticado e respeita RLS.
- Entrar em Club não cria busca automaticamente.
- Não notificar anunciante sobre a própria oferta.
- Chave idempotente impede repetição para a mesma combinação.
- Atualização só gera novo match se tornar oferta elegível ou materialmente mais compatível.
- Oferta pausada, expirada ou reservada não gera alerta novo.
- Pausar busca, silenciar Club e desligar canal não exige excluir conta.
- Push depende de permissão e inscrição ativa; e-mail depende de endereço confirmado e política de consentimento/serviço adequada.
- Notificações operacionais devem ser separadas de marketing.
- Respeitar horário silencioso, frequência máxima e digest opcional.
- Falha em um canal não bloqueia os demais.

## Canais
- In-App: histórico central.
- Web Push: inscrição por dispositivo, VAPID, revogação e limpeza de endpoint inválido.
- E-mail: provedor transacional, domínio autenticado SPF/DKIM/DMARC, templates, bounce, complaint, descadastro e logs.
- Digest: resumo configurável para evitar excesso.

## Fluxo
1. Membro salva busca ou aceita sugestão da Luma.
2. Revisa destino, datas, modalidade e critérios.
3. Define canais e frequência.
4. Novo anúncio passa por validações e filtros.
5. Motor cria match e explicação.
6. Orquestrador verifica preferências, horário e idempotência.
7. Envia in-app e tenta push/e-mail permitidos.
8. Membro abre, salva, descarta ou inicia conversa.
9. Métricas agregadas alimentam melhoria; preferências não mudam silenciosamente.

## Aceite
- Match incompatível é descartado.
- Uma notificação por combinação elegível.
- Opt-out respeitado no próximo disparo.
- Link abre anúncio correto.
- Texto explica compatibilidade.
- Retry não duplica entrega.
- Usuário edita, pausa e apaga buscas.

---

# 7. Módulo D — Confiança, verificação e reputação

## Objetivo
Reduzir risco e aumentar previsibilidade sem prometer segurança absoluta ou criar barreiras desnecessárias.

## Arquitetura em camadas
- Conta: e-mail confirmado, sessão e recuperação segura.
- Perfil: dados públicos mínimos.
- Identidade: fornecedor especializado opcional, quando configurado.
- Oferta: evidência de autorização e status de revisão.
- Transação: solicitações, confirmações, alterações e cancelamentos.
- Avaliação: feedback bilateral ligado a estadia elegível concluída.
- Moderação/SAC: denúncia, disputa, contestação e atendimento.

## Verificação progressiva
1. Explicar finalidade, dados, fornecedor, retenção e direitos.
2. Consentimentos específicos; separar identidade de biometria.
3. Redirecionar para fornecedor por fluxo seguro.
4. Receber webhook autenticado, idempotente e protegido contra replay.
5. Guardar somente status, referência do provedor e metadados mínimos; não enviar documentos/face à Luma.
6. Permitir consulta de status, contestação e atendimento.
7. Selo deve dizer “Identidade verificada em [data]”, nunca “pessoa segura” ou “transação garantida”.

A integração Didit existente ainda depende de credenciais, workflow e segredo e de revisão legal. Não está operacional.

## Avaliações cruzadas
- Somente após transação elegível concluída conforme confirmações bilaterais existentes.
- Uma avaliação por participante por transação.
- Dimensões objetivas: comunicação, precisão do anúncio, cumprimento dos combinados e condição do espaço.
- Proibido benefício condicionado a avaliação positiva.
- Definir janela e publicação simultânea/após prazo para reduzir retaliação.
- Resposta pública moderada, denúncia e contestação.
- Perfil mostra quantidade, média, distribuição e avaliações recentes, separado da verificação.
- Não criar score secreto de confiabilidade.

## Antifraude
- Rate limits para cadastro, anúncio, mensagens, avaliações e denúncias.
- Sinais de duplicidade/anomalia encaminham para revisão, não condenação automática.
- Orientação contra phishing e pagamentos fora de canais informados.
- Denúncia em perfil, post, anúncio e conversa.
- Fila com severidade, responsável, SLA, evidências e decisão.
- Suspensão reversível e recurso.
- Logs restritos e retenção definida.
- Segredos somente no backend.

## Aceite
- Selo só após confirmação do provedor.
- Webhook repetido não duplica estado.
- Documento/biometria nunca públicos nem enviados à IA.
- Avaliação somente por participante elegível.
- Avaliação vinculada a transação concluída.
- Denúncia e contestação auditáveis.
- Interface não promete risco zero.

---

# 8. Luma — orquestração da jornada

Luma é a Personal Travel, não substitui regras de negócio nem executa ações silenciosamente.

Capacidades: descobrir sonho de viagem, estilo, clima, companhia, período e orçamento sem interrogatório; recomendar Clubs e conteúdo; sugerir busca salva; explicar por que anúncio combina; orientar publicação; explicar status real de verificação, reserva e suporte; preparar texto sujeito à revisão.

Restrições: não inventar preço, disponibilidade, regra ou confirmação; não pedir senha, OTP, cartão ou documento no chat; não gravar preferências sem autorização; não contornar RLS; exigir confirmação para ações externas ou irreversíveis.

---

# 9. Arquitetura técnica recomendada

## Contexto atual observado
Frontend estático index.html, Supabase Auth/Postgres/Storage/Edge Functions e Cloudflare Pages. Código contém feed, Clubs, buscas salvas, notificações, push e estruturas de verificação/avaliação. Match atual é principalmente textual, modalidade e mês. E-mail de match não tem provedor configurado; verificação externa não está operacional.

## Arquitetura alvo
- Frontend: manter arquitetura atual no curto prazo; modularizar JS/CSS gradualmente, sem reescrita prematura.
- Auth: Supabase Auth, sessões seguras e MFA para administradores.
- Database: Postgres como fonte de verdade, constraints, índices e transações.
- RLS: em tabelas expostas; políticas por proprietário, participante e papel.
- Storage: buckets privados para documentos; imagens públicas apenas após validação.
- Edge Functions: lógica privilegiada, webhooks, push, e-mail, verificação e moderação.
- Outbox/event processing: evento persistido e processado por worker/cron, com retries idempotentes.
- Observabilidade: logs estruturados sem PII desnecessária, métricas e correlation ID.
- Deploy: GitHub versionado, Cloudflare Pages para frontend e Supabase Functions por domínio.

## Domínios de dados conceituais
Reutilizar tabelas existentes. Conceitos: community (Clubs, memberships, posts, tags de destino, challenges, reports, moderation); marketplace (listings, weeks, resorts, conditions, documents, audit); matching (preferences, saved searches, match events, notification outbox, deliveries); trust (verification, transaction confirmations, reviews, reports); operations (support cases, admin audit, product events).

Esses nomes são conceitos, não instrução para duplicar tabelas. Antes de migração, comparar esquema, RLS, grants, índices, triggers e dependências.

## Segurança
- Não confiar em esconder botões; validar autorização no banco/função.
- service_role somente em Edge Functions.
- Revogar EXECUTE de funções internas para public/anon/authenticated quando apropriado.
- Validar JWT e autorização de recurso em cada função.
- Testar RLS com dois membros, visitante e admin.
- Webhooks autenticados por assinatura, timestamp e proteção contra replay.
- Segredos em secret manager, com rotação.
- Backups e migrações reversíveis.

## Notificações confiáveis
Preferências por canal/finalidade, opt-out e histórico; outbox com chave idempotente e estados; worker com lock/lease; retry exponencial limitado e dead-letter; quiet hours e limite diário; e-mail com autenticação e descadastro; push com remoção de endpoint inválido; in-app como histórico central.

## Desempenho
Paginação por cursor; índices para anúncios ativos, período, resort, modalidade e buscas; evitar N+1; cache de catálogo público; thumbnails e mídia otimizada; jobs em lote quando volume crescer. Triggers devem executar somente tarefas curtas e determinísticas.

---

# 10. Eventos e métricas

Eventos: club_joined, club_left, club_interest_consent_changed, post_created, destination_tagged, challenge_completed, listing_draft_created, listing_published, listing_paused, listing_updated, saved_search_created, match_created, notification_delivered, notification_opened, notification_opted_out, conversation_started, booking_requested, exchange_requested, stay_completed e review_submitted.

Não registrar conteúdo de mensagem, documento, CPF ou biometria em analytics.

Métricas:
- Ativação: perfil/preferências, primeiro Club, primeira busca ou post.
- Retenção: WAU/MAU, D7/D30 e retorno voluntário.
- Comunidade: posts com respostas úteis, tempo até resposta, denúncias por mil posts e resolução.
- Publicação: conclusão, abandono por etapa e tempo até anúncio ativo.
- Match: relevância percebida, abertura, salvamento, conversa e estadia.
- Confiança: avaliações elegíveis, disputas, cancelamentos e tempo de resolução.
- Notificações: entrega, abertura, opt-out, falha e reclamações.
- Guardrails: spam, falsos positivos, bloqueios, exposição de dados e desigualdade de visibilidade.

Não otimizar apenas tempo de tela, volume de notificações ou número bruto de posts.

---

# 11. Roadmap de implementação

## Fase 0 — Auditoria e estabilização (1–2 semanas)
Mapear schema, policies, funções, triggers e rotas; comparar main com Cloudflare; criar ambiente de teste; validar Clubs, feed, busca, match, push e avaliação; corrigir divergências e autorização.
**Saída:** inventário confiável e baseline de métricas.

## Fase 1 — Comunidade conectada (2–4 semanas)
Consentimento para usar afinidades; tags estruturadas de destino; feed unificado com cards e ofertas reais; desafios semanais; denúncia, bloqueio, silenciar e moderação básica.
**Saída:** Clubs alimentam inspiração e descoberta sem consentimento automático.

## Fase 2 — Publicação de cotistas (2–4 semanas)
Wizard progressivo; condições por empreendimento; validações de datas, capacidade, duplicidade e conflito; documentos privados; estados e histórico.
**Saída:** cotista publica e administra oferta transparente.

## Fase 3 — Match e alertas (3–5 semanas)
Normalização e filtros; score explicável; registro idempotente; preferências por canal, quiet hours, frequência e digest; outbox/worker; provedor de e-mail; testes de opt-out, bounce, push inválido, retry e duplicidade.
**Saída:** alertas confiáveis em in-app, push e e-mail configurado.

## Fase 4 — Confiança e reputação (3–5 semanas)
Revisar fornecedor, consentimentos e contrato; webhook idempotente e sandbox E2E; status de identidade; avaliações ligadas à conclusão bilateral; denúncia e contestação.
**Saída:** reputação transparente e verificação aprovada.

## Fase 5 — Luma e otimização contínua
Recomendações consentidas; assistente de publicação; explicação de matches; curadoria; ranking calibrado; CRM com métricas agregadas e ações auditadas.
**Saída:** jornada conectada e melhoria baseada em dados.

Estimativas são intervalos de planejamento, não compromissos; dependem de capacidade, revisão jurídica, fornecedores e testes.

---

# 12. Dependências, riscos e decisões abertas

| Tema | Risco/dependência | Decisão |
|---|---|---|
| Multipropriedade | Regras variam por empreendimento | Jurídico define matriz de elegibilidade |
| Prova de titularidade | Dados sensíveis | Definir fornecedor, retenção e revisor |
| E-mail | Provedor, custo e entregabilidade | Escolher provedor e política |
| Push | Permissão por dispositivo | Definir fallback e limpeza |
| Feed | Abuso, spam e direitos de imagem | Política e moderação |
| Reputação | Retaliação e manipulação | Janela, contestação e publicação |
| Biometria | Dado pessoal sensível | Avaliação de impacto, base legal e contrato |
| Operação | Disputas exigem pessoas | SLA e equipe |
| Marketplace | Disponibilidade desatualizada | Confirmação e expiração |

Decisões antes da produção:
1. SwapStay será apenas plataforma de aproximação ou intermediará contratos/pagamentos?
2. Quais modalidades serão aceitas no lançamento?
3. Quem valida documentos e em quanto tempo?
4. Qual provedor de e-mail?
5. Qual SLA humano para fraude e disputa?
6. Qual fornecedor de identidade e política de retenção?
7. Quais empreendimentos terão regras verificadas no lançamento?

---

# 13. Referências legais oficiais — Brasil
- Lei 13.777/2018: regime jurídico de multipropriedade e alterações ao Código Civil/Lei de Registros Públicos. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13777.htm
- Código Civil, Lei 10.406/2002, texto compilado: capítulo de multipropriedade. https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm
- Código de Defesa do Consumidor, Lei 8.078/1990: aplicabilidade depende da relação e papel da plataforma. https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm
- LGPD, Lei 13.709/2018: tratamento de dados pessoais; biometria vinculada à pessoa natural é dado pessoal sensível. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm

**Aviso jurídico:** requisitos de produto não substituem parecer. Antes de publicar regras de elegibilidade, cessão, locação, cancelamento, responsabilidade ou tratamento biométrico, obter validação de advogado com experiência em multipropriedade, consumidor, contratos e proteção de dados.

---

# 14. Definition of Done
- Requisito e regra de negócio documentados.
- Migração revisada e reversível; tabelas existentes reutilizadas.
- RLS, grants, funções e webhooks testados com papéis distintos.
- Testes unitários/integrados e E2E críticos.
- Consentimentos e opt-out validados.
- Logs sem PII desnecessária; eventos instrumentados.
- Loading, erro, rede lenta, duplicidade e estados vazios tratados.
- Desktop, mobile e acessibilidade verificados.
- Revisão de segurança e privacidade concluída.
- Deploy de backend e frontend confirmado separadamente.
- Release notes distinguem código, deploy e fluxo realmente validado.

**Regra de comunicação:** nunca anunciar funcionalidade ativa apenas porque houve commit ou deploy de Edge Function. Confirmar banco, deploy público e fluxo real.


## Registro de execução
Consulte [docs/implementation-status-2026-12-26.md](./implementation-status-2026-12-26.md) para o que foi implementado nesta rodada, versões implantadas, testes realizados e pendências de publicação.


---

## Especificação definitiva v2

A especificação detalhada e atualizada de publicação de cotistas, Clubs, feed unificado, matchmaking, alertas multicanal e conversão está em [`PRD-SwapStay-Publicacao-Match-Comunidade-v2.md`](./PRD-SwapStay-Publicacao-Match-Comunidade-v2.md). Ela passa a ser a referência operacional para esses módulos e registra o baseline técnico observado em 26/12/2026, lacunas, regras, wireframes, eventos, dados, segurança, fases e critérios E2E.
