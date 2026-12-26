# SwapStay — PRD Definitivo de Publicação, Comunidade e Conversão
**Versão:** 2.0  
**Data:** 26/12/2026  
**Status:** Especificação funcional e técnica para implementação incremental  
**Repositório:** `victormenezesdossantossilva/Rent-Share-Preview`  
**Base de dados:** Supabase `zefkspyjhpdcsqtyobck`

> Este documento é a referência de produto e implementação para os quatro fluxos críticos. Distingue capacidades observadas no ambiente atual, decisões de produto e trabalho pendente. A existência deste PRD não significa que todos os fluxos estejam publicados ou testados ponta a ponta.

---

## 0. Decisão de produto

O SwapStay é uma **comunidade gratuita de viagens que também conecta pessoas a oportunidades reais de hospedagem, aluguel e troca**. Não é um catálogo frio de semanas nem uma cópia de Booking.

O ciclo central é:

1. **Inspirar:** Feed e Clubs dão motivo para voltar mesmo sem viagem marcada.
2. **Descobrir:** preferências, catálogo e busca ajudam a encontrar destinos e oportunidades.
3. **Publicar:** cotistas e anfitriões anunciam semanas/imóveis sem burocracia desnecessária.
4. **Conectar:** o motor cruza ofertas com buscas e afinidades autorizadas.
5. **Converter:** o interessado abre a oferta, tira dúvidas e envia solicitação de aluguel ou troca.
6. **Concluir e aprender:** status, comunicação e avaliação elegível alimentam confiança e relevância futura.

Princípios inegociáveis:
- O núcleo da comunidade permanece gratuito: feed, Clubs, publicação básica, busca e conversas essenciais.
- Nenhum canal externo é ativado apenas porque a pessoa entrou em um Club.
- Não há escassez artificial, notificações insistentes ou promessa de segurança absoluta.
- O sistema não inventa disponibilidade, preço, regra de resort, titularidade ou confirmação.
- Luma recomenda e explica; não publica, reserva, envia consentimento ou altera preferências sem ação explícita.
- Preferir extensão das tabelas e fluxos existentes a criar estruturas paralelas.

## 1. Escopo e resultados esperados

### Dentro do escopo
A. Publicação e gestão de semanas de multipropriedade e imóveis/hospedagens.  
B. Catálogo e regras por empreendimento, validação progressiva e gestão de disponibilidade.  
C. Clubs temáticos, desafios e feed unificado com cards contextuais de ofertas.  
D. Motor de matchmaking por busca salva, preferências e afinidades de Club consentidas.  
E. Orquestração In-App, Web Push e E-mail com opt-in, frequência, horário silencioso, retry e idempotência.  
F. Jornada de alerta → detalhe → solicitação de troca/aluguel → conversa → decisão → conclusão.  
G. Métricas de funil, observabilidade, moderação e trilha de auditoria.

### Fora do escopo do primeiro lançamento
- Custódia de dinheiro, escrow, garantia de estadia ou seguro.
- Confirmação automática de reserva junto a resorts sem integração formal.
- Validação jurídica automática de contratos ou titularidade.
- Conversão automática de pontos, semanas flutuantes ou regras de intercâmbio de terceiros.
- Ranking secreto de confiabilidade ou decisão automatizada de fraude.
- Monetização que bloqueie funções essenciais gratuitas.

## 2. Estado real do produto — baseline observado em 26/12/2026

### Frontend e infraestrutura
- Frontend atual: aplicação estática em `index.html`, publicada por Cloudflare Pages; arquivos adicionais incluem `luma-crm.html` e `luma-intelligence.html`.
- Backend: Supabase Auth, Postgres, Storage e Edge Functions.
- Repositório GitHub: branch `main`; a atualização do GitHub não comprova deploy no Cloudflare Pages.
- Não há evidência de teste E2E autenticado completo nem de deploy Cloudflare confirmado para as alterações recentes.

### Entidades existentes confirmadas no banco
| Domínio | Tabelas/estruturas observadas | Uso no desenho |
|---|---|---|
| Catálogo | `resorts` | Catálogo de empreendimentos, localização, amenidades, galeria e status operacional |
| Inventário | `ownerships`, `weeks` | Relação de titularidade/vínculo e períodos de uso |
| Marketplace | `listings` | Oferta pública ligada a semana, anunciante e resort |
| Solicitação | `exchange_requests`, `rental_bookings` | Pedido de troca e pedido de aluguel |
| Busca | `saved_searches` | Buscas do membro, termos, mês, modalidade e estado ativo |
| Comunidade | `swapstay_clubs`, `swapstay_club_members`, `posts` | Clubs, membros e posts gerais ou vinculados a Club |
| Alertas | `notifications`, `push_subscriptions`, `notification_preferences` | Central In-App, inscrição Push e preferências |
| Identidade | `profiles`, `verification_requests` | Perfil e status de verificação |
| Reputação | `user_reviews` e confirmações bilaterais | Avaliações após conclusão elegível |

### Capacidades implementadas ou parcialmente existentes
- Publicação por `weeks` e `listings`, com controle de propriedade/autorizações já endurecido por políticas e RPCs.
- Catálogo de resorts e vínculo de anúncio a resort.
- Solicitações de troca e aluguel e conversas.
- Clubs, associação, posts vinculados a Club e feed.
- Desafios diários e tabela de conclusão.
- Buscas salvas e trigger de correspondência básica para anúncio novo.
- Preferências de notificação em `notification_preferences`.
- Worker `push-dispatch` ativo v9, com leitura de opt-out de push e limite móvel de alertas.
- Sugestões de Clubs na home com base em sinais de preferência, sem associação automática.
- Avaliações vinculadas a viagens elegíveis e conclusão bilateral.

### Lacunas conhecidas que impedem chamar o fluxo de ponta a ponta
1. O motor atual de match é básico: não constitui ainda um motor completo por geografia, intervalo de datas flexível, capacidade, orçamento, afinidades consentidas e explicabilidade.
2. O worker Push ainda não aplica horário silencioso com adiamento/reagendamento. O estado `push_skipped_at` pode tornar notificações ignoradas permanentes; reativar uma preferência não reprocessa automaticamente notificações já marcadas como ignoradas.
3. A preferência diária está aplicada ao worker Push; não há garantia de limite agregado entre In-App, Push e E-mail.
4. E-mail de match não tem provedor de entrega configurado.
5. Preferências de Club e consentimento de personalização precisam ser separados e uniformizados; `notification_opt_in` não deve ser interpretado como consentimento geral para marketing.
6. A validação de inventário ainda não é integração universal com sistemas de resorts. Catálogo existente não prova disponibilidade ou direito de uso.
7. O cadastro de cotista foi simplificado, mas não há validação documental automática universal nem matriz jurídica completa por resort.
8. Desafios existem parcialmente; calendário editorial, moderação e ranking de conteúdo útil precisam de especificação operacional.
9. Não há confirmação E2E do ciclo alerta → oferta → solicitação → aceite/recusa → conclusão com duas contas reais.
10. Deploy da interface no Cloudflare precisa ser confirmado separadamente do commit no GitHub.

**Regra de comunicação:** usar “implementado”, “parcial”, “proposto” e “não configurado” com precisão. Não divulgar como funcional algo que não tenha sido validado no ambiente de produção.

---

# PARTE A — PUBLICAÇÃO E GESTÃO PARA COTISTAS

## 3. Objetivo e personas

Permitir que cotista ou anfitrião publique uma oportunidade real em poucos passos, sem sacrificar clareza, legalidade, segurança e qualidade do anúncio.

Personas:
- Cotista de multipropriedade com semana fixa.
- Cotista com período flutuante ou misto.
- Anfitrião de imóvel/hospedagem convencional.
- Interessado que deseja alugar ou trocar.
- Operação/moderação que analisa casos sinalizados.

## 4. Tipos de oferta e vocabulário

O cadastro deve começar perguntando **o que está sendo oferecido**, não presumir que todo anunciante é proprietário de imóvel.

Tipos:
1. Semana/fração de tempo em multipropriedade.
2. Hospedagem ou imóvel para aluguel.
3. Semana/período disponibilizado para troca.
4. Outro direito de uso/benefício, apenas quando a natureza e as regras estiverem identificadas e aprovadas.

Separar:
- **Titularidade de fração de tempo:** direito real sujeito ao regime de multipropriedade.
- **Direito contratual de uso:** depende do contrato e regras do programa.
- **Pontos/créditos:** não equivalem automaticamente a fração de tempo.
- **Hospedagem comum:** não deve ser rotulada como multipropriedade.

O usuário escolhe uma modalidade principal: **Alugar**, **Trocar** ou, se o modelo de negócio permitir, **Alugar ou trocar**. Cada modalidade exibe suas condições próprias.

## 5. Regras legais e matriz por empreendimento

A Lei 13.777/2018 incluiu no Código Civil os arts. 1.358-B e seguintes. O art. 1.358-E determina que cada fração de tempo é indivisível e que o período mínimo da fração é de 7 dias, seguidos ou intercalados; prevê sistemas fixo, flutuante ou misto. O art. 1.358-I, II, prevê a possibilidade de cessão da fração em locação ou comodato. Isso **não autoriza o SwapStay a presumir que qualquer contrato, programa de pontos ou semana de resort possa ser livremente cedido**. Instrumento de instituição, convenção, contrato, regras do administrador e situação concreta precisam ser considerados.

Regras de produto:
- Para oferta identificada como **fração de tempo formal de multipropriedade**, validar duração mínima de 7 dias, seguidos ou intercalados, respeitando a unidade indivisível.
- Período fixo: datas determinadas.
- Período flutuante: não inventar datas; exigir procedimento/confirmação objetiva e evidência de disponibilidade do período.
- Período misto: capturar parte fixa e parte sujeita a definição posterior, com explicação clara.
- Para hospedagem comum ou aluguel de imóvel fora do regime de multipropriedade, não aplicar automaticamente a regra de sete dias.
- Criar matriz de regras por empreendimento e tipo de vínculo: aceita locação? aceita troca? exige autorização? antecedência? taxas? ocupação máxima? check-in/out? documentos? restrições?
- Se a regra do empreendimento for desconhecida ou conflitar com declaração do usuário, publicar como pendente de revisão ou bloquear a modalidade afetada.
- O sistema deve exibir a fonte e a data de atualização das regras internas; nunca afirmar que o resort validou algo sem integração ou confirmação formal.

Referência legal primária: Lei 13.777/2018, texto oficial do Planalto: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13777.htm

## 6. Fluxo da interface — “Anunciar Semana”

### Tela 1 — Escolha do que anunciar
Título: “O que você quer disponibilizar?”
Cards:
- “Minha semana de multipropriedade”
- “Meu imóvel ou hospedagem”
- “Outro direito de uso” (só se habilitado)
Em seguida: “Quero oferecer para” → Aluguel / Troca / Aluguel ou troca.

### Tela 2 — Empreendimento ou imóvel
- Busca autocomplete pelo catálogo `resorts`.
- Card de confirmação com nome, cidade/UF, país e imagem cadastrada.
- Se não encontrar: “Solicitar inclusão de empreendimento”; não criar duplicata automaticamente.
- Para imóvel comum, endereço público aproximado; endereço completo fica restrito quando necessário.
- Exibir indicador: “Dados do catálogo”, “Informações declaradas” ou “Aguardando revisão”.

### Tela 3 — Período
- Calendário com data inicial e final.
- Tipo de período: fixo / flutuante / misto quando aplicável.
- Mostrar número de dias calculado automaticamente.
- Para fração formal de multipropriedade: impedir publicação de período inferior a 7 dias; aceitar dias intercalados apenas quando a estrutura jurídica e a regra do ativo suportarem isso.
- Datas de check-in e check-out seguem regra do empreendimento e não devem ser inferidas apenas pela diferença de noites.
- Verificar conflito com outras semanas/anúncios do mesmo ativo e sobreposição incompatível.
- Se o período flutuante ainda não foi confirmado, salvar como rascunho/pendente; não anunciar datas fictícias.

### Tela 4 — Capacidade e detalhes
Campos progressivos:
- hóspedes máximos;
- quartos/camas quando disponíveis;
- acessibilidade;
- comodidades principais;
- política de crianças/pets, se aplicável;
- regras de ocupação e check-in/out.
Campos desconhecidos podem ficar como “não informado”; campos obrigatórios à modalidade não podem ser omitidos.

### Tela 5 — Condições comerciais
Para aluguel:
- preço total e moeda;
- taxas obrigatórias e opcionais;
- caução, se houver;
- forma e prazo de pagamento (sem coletar dados de cartão no anúncio);
- política de cancelamento;
- o que está incluído e não incluído.

Para troca:
- destino desejado ou flexibilidade;
- datas alternativas;
- tipo de acomodação desejada;
- diferença financeira ou taxa, se houver;
- regras de equivalência declaradas, sem prometer valor de troca automático.

Para ambas:
- antecedência mínima;
- restrições de uso;
- elegibilidade do hóspede;
- custos externos cobrados pelo resort;
- condições que dependem de confirmação do administrador.

### Tela 6 — Fotos, descrição e declaração
- Fotos da acomodação/empreendimento sem documentos pessoais, contratos, cartões ou rostos de terceiros sem autorização.
- Texto sugerido por Luma pode ser editado e precisa de aprovação do anunciante.
- Checkbox obrigatório: “Confirmo que as informações são verdadeiras e que tenho autorização para disponibilizar este período/imóvel, sujeito às regras aplicáveis.”
- Explicar que a declaração não equivale a verificação documental nem confirmação do resort.
- Documentos, quando exigidos, são enviados em área privada de Storage e nunca aparecem no card público.

### Tela 7 — Revisão e publicação
Resumo visual:
- ativo e localização;
- modalidade;
- datas/duração;
- capacidade;
- preço/taxas ou critérios de troca;
- restrições e avisos;
- estado de validação.
CTA: “Publicar oferta” ou “Enviar para revisão”.

## 7. Validação e ciclo de vida do anúncio

Validações síncronas antes de ativar:
- usuário autenticado e com permissão de publicar;
- vínculo do anunciante com o ativo/semana de acordo com regra existente;
- datas válidas e duração;
- modalidade permitida;
- preço válido para aluguel;
- capacidade válida;
- duplicidade e conflito de período;
- resort existente e estado operacional compatível;
- campos e declarações obrigatórios;
- regra do empreendimento conhecida ou encaminhamento para revisão.

Estados de anúncio:
`draft` → `pending_review` → `active` → `paused` / `reserved` / `expired` / `completed` / `rejected` / `removed`.

Transições críticas devem ocorrer por RPC/Edge Function validada, não por update arbitrário do cliente. Toda transição registra autor, motivo e timestamp. Uma oferta reservada ou pausada sai imediatamente do conjunto de candidatos de match.

Ao editar:
- alteração de preço, datas, modalidade, capacidade ou condição relevante incrementa versão do anúncio;
- reexecuta validação e matching;
- notifica interessados apenas quando a mudança for material e permitida;
- preserva histórico de versões e não altera silenciosamente uma solicitação em andamento.

## 8. Dados e reutilização do schema

### Tabelas existentes — preservar e estender
- `resorts`: catálogo do empreendimento.
- `ownerships`: vínculo/registro de titularidade ou direito.
- `weeks`: intervalo de uso ligado a `ownerships`.
- `listings`: oferta ligada a `weeks`, `owner_id`, `resort_id`, tipo, preço, localização, datas e capacidade.
- `rental_bookings`, `exchange_requests`: pedidos e estados transacionais.

O schema observado de `listings` já contém `week_id`, `owner_id`, `listing_type`, `title`, `description`, `price`, `currency`, `status`, `category`, `location`, `image_urls`, `price_period`, `available_from`, `available_to`, `max_guests` e `resort_id`. `weeks` contém `ownership_id`, `start_date`, `end_date` e `status`.

### Extensões propostas após análise de schema
Não executar migração antes de comparar as colunas atuais e políticas RLS:
- `listing_conditions`: taxas, caução, cancelamento, antecedência, regras e dados estruturados específicos por anúncio.
- `ownership_evidence`: tipo de evidência, caminho privado, status, revisor, motivo e timestamps; sem expor documentos.
- `resort_rule_profiles`: matriz versionada por resort/modalidade com fonte, data, restrições e status de validação.
- `listing_audit_events`: trilha imutável de criação, edição, pausa, reserva, revisão e remoção.
- Campos adicionais em `weeks` somente se necessários para distinguir fixo/flutuante/misto e períodos intercalados; preservar integridade atual.

Restrições:
- Chaves estrangeiras e índices para resort, proprietário, semana, status e intervalo.
- Integridade de datas no banco, não apenas no navegador.
- Prevenção de conflito/dupla oferta com transação e lock apropriado.
- RLS por proprietário e papéis operacionais; Storage privado para evidências.
- Nunca permitir que usuário altere `owner_id`, `week_id` ou status protegido por update direto.

---

# PARTE B — CLUBS E FEED UNIFICADO

## 9. Objetivo de comunidade

Clubs são comunidades de afinidade e experiência, não filtros comerciais disfarçados. Exemplos:
- Cotistas de Multipropriedade;
- Destinos de Praia;
- Serra, Frio e Montanha;
- Viagens em Família;
- Viagens a Dois;
- Resorts e Experiências;
- Viagens Econômicas;
- Intercâmbio e Troca.

Um membro pode participar de vários Clubs, sair a qualquer momento e continuar usando o restante da plataforma.

## 10. Funcionalidades de Club

Cada Club possui:
- nome, slug, descrição, capa/ícone, regras e status;
- feed próprio;
- membros e moderadores;
- desafio/pauta da semana;
- avisos configuráveis por membro;
- tags de destino;
- conteúdo em destaque com justificativa editorial.

Entrada em Club:
1. membro abre catálogo;
2. lê descrição e regras;
3. seleciona “Participar”;
4. recebe pergunta separada: “Quer usar esse interesse para personalizar sugestões e buscas?”;
5. escolhe avisos daquele Club separadamente;
6. associação é salva; nenhum canal externo é ativado automaticamente.

### Desafios semanais
- Um tema semanal por Club, com início/fim, texto, regras e CTA de publicação.
- Participação voluntária; sem exigência de compra, geolocalização ou dado sensível.
- Tipos: melhor dica, roteiro econômico, foto de paisagem, experiência acessível, história de viagem.
- Critério de destaque combina utilidade, atualidade, qualidade e interação autêntica; não apenas likes.
- Sem prêmio financeiro ou sorteio no MVP.
- Moderação e denúncia disponíveis.
- O autor controla visibilidade do post e autorização de uso da mídia.

## 11. Feed unificado e cards de oferta

O feed principal agrega:
- posts gerais públicos;
- posts públicos de Clubs;
- desafios e respostas;
- dicas editoriais;
- cards de ofertas reais relacionadas a destino/resort quando a oferta estiver ativa.

Regras:
- Posts privados ou restritos não são promovidos ao feed geral.
- Post de Club aparece com identificação de origem e opção de abrir Club.
- O card de oferta deve ser contextual e claramente marcado como “Oportunidade disponível”.
- Só exibir card se houver anúncio ativo e consultável naquele destino/região; se não houver, não criar card vazio nem sugerir disponibilidade.
- Conteúdo orgânico deve predominar; como ponto de partida, limitar cards de oferta a no máximo 1 em cada 6 itens do feed, ajustável por experimento.
- Não inserir publicidade paga no MVP; eventual promoção futura deve ser rotulada.
- Card deve mostrar preço e taxas conhecidas, datas, modalidade, local e origem da informação.
- Ação principal: “Ver oportunidade”; ação secundária: “Salvar busca” quando fizer sentido.

## 12. Wireframes textuais

### Tela — Clubs
`[Header: Clubs & Afinidades]`
`[Busca: praia, frio, multipropriedade...]`
`[Seus Clubs] [Descobrir]`
`[Card Club: capa | nome | descrição curta | membros | Participar]`
`[Desafio da semana: tema | prazo | Ver publicações]`

### Tela — Feed
`[Header: Para inspirar sua próxima viagem]`
`[Composer: Compartilhe uma dica, foto ou história]`
`[Filtro: Tudo | Seguindo | Clubs]`
`[Post: autor | Club (se houver) | texto | mídia | destino | comentários]`
`[Card contextual: oportunidade ativa | resort/destino | datas | modalidade | preço | Ver oferta]`
`[Post seguinte...]`

### Tela — Criar post
`[O que você quer compartilhar?]`
`[Texto] [Adicionar foto] [Destino opcional] [Publicar no Club?]`
`[Visibilidade: Público / conforme opções existentes]`
`[Prévia] [Publicar]`

## 13. Modelo de dados e eventos
Reutilizar:
- `swapstay_clubs`
- `swapstay_club_members`
- `posts` (já possui `club_id`, `resort_id`, `visibility`, `location`, `hashtags`)
- `swapstay_daily_challenge_completions`

Avaliar extensão:
- `swapstay_club_challenges`: club_id, título, descrição, regras, starts_at, ends_at, status, created_by.
- `swapstay_post_destinations` ou tabela de tags normalizadas se múltiplos destinos por post forem necessários.
- `swapstay_content_reports`: objeto, autor da denúncia, motivo, status, moderador, decisão, timestamps.
- `swapstay_club_member_preferences`: consentimento de personalização, opt-in de aviso, canais permitidos por Club, timestamps e revogação.

Não duplicar `notification_opt_in` com consentimentos gerais. Definir significado de cada coluna e migrar com defaults conservadores.

---

# PARTE C — MOTOR DE MATCH E ALERTAS

## 14. Objetivo e princípios

O motor transforma um anúncio ativo em oportunidades relevantes para membros que manifestaram interesse. Ele deve ser explicável, idempotente, assíncrono e respeitar preferências.

Não enviar alerta para todos os membros de um Club só porque o anúncio está associado a um resort. Afinidade de Club é sinal complementar e só pode ser usada para personalização se o membro autorizou essa finalidade.

## 15. Entrada e normalização

Dados do anúncio:
- resort_id e localização normalizada;
- datas disponíveis e tipo de período;
- listing_type (aluguel/troca conforme enum atual);
- capacidade;
- preço/moeda/taxas;
- características do imóvel;
- estado e versão do anúncio.

Dados do membro:
- `saved_searches` ativas;
- preferências de viagem e intervalo de datas;
- modalidade e flexibilidade;
- capacidade mínima;
- faixa de preço, se fornecida;
- afinidades de Club autorizadas;
- canais, horário silencioso, limite e consentimentos.

Normalização:
- País/UF/cidade/resort com identificadores, não comparação textual isolada.
- Datas em ISO e timezone explicitamente definido.
- Modalidade mapeada para enum canônico.
- Valores monetários com moeda.
- Ausência de informação nunca vira compatibilidade presumida.

## 16. Pipeline de evento

Evento de domínio: `listing.published` ou `listing.materially_updated`.

Fluxo:
1. Transação de publicação valida anúncio e grava estado ativo.
2. Na mesma transação, grava evento em outbox com event_id, listing_id, listing_version, type, created_at.
3. Worker pega evento com lock/claim e correlation_id.
4. Carrega anúncio e confirma que continua ativo e versão atual.
5. Busca candidatos por índices: buscas ativas e preferências elegíveis.
6. Aplica filtros eliminatórios.
7. Calcula score e registra razões.
8. Cria match idempotente.
9. Cria notificação In-App quando permitido.
10. Agenda Push/E-mail segundo opt-in, janela, frequência e disponibilidade de provider.
11. Registra cada entrega/tentativa e atualiza estado do evento.
12. Em falha transitória, retry exponencial com jitter; em falha permanente, dead-letter e alerta operacional.

**Nunca depender exclusivamente de trigger síncrono pesado para percorrer todos os membros.** Trigger deve registrar evento; worker processa em background.

## 17. Regras eliminatórias e score

### Filtros eliminatórios
- anúncio está ativo, não expirado, não reservado, não pausado;
- usuário não é o próprio anunciante;
- modalidade é compatível;
- datas atendem a busca (incluindo flexibilidade definida);
- capacidade não é inferior ao mínimo solicitado;
- restrições de elegibilidade conhecidas não contradizem a busca;
- busca está ativa e pertence ao membro;
- não existe bloqueio, denúncia ou restrição que impeça a interação.

### Score flexível inicial — calibrar com dados
| Critério | Peso inicial |
|---|---:|
| Resort/destino exato ou região preferida | 30 |
| Compatibilidade de datas e flexibilidade | 25 |
| Modalidade (troca/aluguel) | 15 |
| Capacidade e tipo de acomodação | 10 |
| Faixa de preço e custos conhecidos | 10 |
| Afinidade de Club consentida/estilo de viagem | 10 |
| **Total** | **100** |

Score não pode compensar incompatibilidade eliminatória. O score e pesos devem ser versionados. Exibir explicação humana como “Você salvou este resort” ou “As datas estão dentro do intervalo que você indicou”. Não exibir falsa precisão como “98% perfeito”.

### Match e deduplicação
Chave lógica: `user_id + listing_id + saved_search_id + listing_version`.
- Um match por combinação e versão elegível.
- Reprocessamento do evento não duplica match nem notificação.
- Atualização não material não dispara novo alerta.
- Alteração material gera nova versão e só notifica novamente se o usuário ainda for elegível e a mudança for relevante.
- Um anúncio não deve gerar vários alertas redundantes ao mesmo membro em buscas muito semelhantes; agrupar no mesmo card com razões múltiplas ou aplicar dedupe por usuário/anúncio/janela.

## 18. Modelo de dados proposto

Reutilizar `saved_searches`, `notifications`, `notification_preferences`, `push_subscriptions`.

Novas estruturas recomendadas:
- `listing_events_outbox`: id, event_type, aggregate_id, aggregate_version, payload mínimo, occurred_at, available_at, claimed_at, processed_at, attempts, last_error, correlation_id.
- `listing_matches`: id, user_id, listing_id, saved_search_id nullable, listing_version, score, reasons jsonb, algorithm_version, created_at, status.
- `notification_deliveries`: id, notification_id, channel, provider, provider_message_id, status, attempts, next_attempt_at, sent_at, failed_at, error_code, idempotency_key.
- `member_club_affinities` ou consentimento equivalente: user_id, club_id, personalization_opt_in, consented_at, revoked_at.
- Opcional `notification_digest_queue` para agrupar excesso de oportunidades.

Índices:
- outbox: status/available_at/created_at;
- matches: user_id/created_at, listing_id, unique idempotency key;
- saved_searches: user_id/active e campos normalizados futuros;
- deliveries: notification_id/channel/status/next_attempt_at e unique idempotency_key.
RLS:
- membro consulta apenas seus matches e notificações;
- cliente não grava outbox, score, status de entrega ou provider IDs;
- workers usam service role somente no backend;
- nenhuma chave secreta no frontend.

## 19. Orquestração multicanal

### In-App
- Canal base dentro da plataforma, controlado por `in_app_enabled`.
- Central com estado lido/não lido, data, origem, motivo do match e deep link para anúncio.
- Se In-App estiver desativado, não criar mensagem de marketing no canal; eventos transacionais necessários devem ter categoria e política separadas.

### Web Push
- Exige permissão do navegador e inscrição válida em `push_subscriptions`.
- `push_enabled` e consentimento registrado precisam estar ativos.
- Remover endpoint inválido e permitir revogação por dispositivo.
- Worker atual `push-dispatch` v9 aplica opt-out e limite diário, mas ainda precisa implementar quiet hours com adiamento seguro e reprocessamento ao fim da janela.
- Não marcar como “perdido” um alerta que apenas caiu em horário silencioso.
- Limite deve ser coordenado por usuário entre todos os canais, não apenas dentro do worker Push.

### E-mail
- Exige opt-in específico, endereço válido/confirmado e provedor transacional configurado.
- Configurar SPF, DKIM, DMARC, bounce, complaint, descadastro e templates.
- Separar mensagens transacionais de marketing.
- Sem provedor e consentimento verificáveis, manter e-mail desativado e informar “não configurado”; não simular envio.

### Preferências e quiet hours
Campos existentes em `notification_preferences`: in_app_enabled, match_alerts_enabled, community_digest_enabled, push_enabled, email_enabled, quiet_hours_enabled, quiet_start, quiet_end, timezone, max_daily_alerts, email_consent_at, push_consent_at.
- Validar timezone IANA.
- Janela que atravessa meia-noite precisa ser tratada corretamente.
- Quiet hours adiam Push/E-mail; In-App pode ficar disponível silenciosamente na central conforme preferência.
- Aplicar limite diário global por usuário e prioridade; agrupar matches semelhantes em digest.
- Mudança de preferência vale imediatamente para novos envios e reavalia itens pendentes.
- Revogar consentimento cancela pendências de canal externo ainda não enviadas.

---

# PARTE D — MATCH TO CONVERSION

## 20. Jornada do interessado

### Etapa 1 — Receber alerta
Card curto e verdadeiro:
- “Encontramos uma oportunidade compatível com sua busca.”
- foto real do anúncio/empreendimento;
- resort/destino;
- período;
- modalidade: aluguel ou troca;
- preço total/taxas conhecidas ou “consulte condições”;
- razão: “Você salvou este destino” / “Período dentro da sua flexibilidade”.
CTA: “Ver oportunidade”.

### Etapa 2 — Detalhe da oferta
Exibir:
- título, imagens e descrição;
- anunciante e perfil público;
- tipo de direito/oferta claramente identificado;
- resort/localização;
- datas, duração, capacidade e regras;
- preço, taxas, caução e cancelamento;
- status de evidência: declarado, documento recebido, em análise ou verificado;
- avaliações elegíveis, separadas de identidade verificada;
- avisos de que disponibilidade e regras externas podem depender de confirmação.

CTA principal varia:
- aluguel: “Solicitar aluguel”;
- troca: “Propor troca”;
- oferta dupla: dois CTAs distintos.

### Etapa 3 — Solicitação
Formulário mínimo:
- datas/período pretendido (pré-preenchido quando compatível);
- número de hóspedes;
- mensagem opcional;
- para troca, semana oferecida (se aplicável) e alternativa de destino/período;
- confirmação de leitura das condições relevantes.
Não pedir CPF, cartão, senha ou documentos pelo chat.

Ao enviar:
- backend revalida status e disponibilidade;
- cria `rental_bookings` ou `exchange_requests` com estado pendente;
- impede auto solicitação;
- evita duplicidade de solicitação ativa equivalente;
- abre/associa conversa segura;
- notifica anunciante e interessado;
- registra evento de funil.

### Etapa 4 — Negociação e decisão
Estados de solicitação precisam ter transições controladas:
- pending;
- accepted;
- declined;
- cancelled;
- expired;
- confirmed (somente quando as condições de confirmação estiverem satisfeitas);
- completed (após confirmação bilateral de conclusão).
A lista é semântica de produto; antes de alterar enums/constraints existentes, mapear os valores atuais e manter compatibilidade.

Regras:
- aceite de pedido não significa reserva confirmada externamente quando falta validação do resort;
- se duas solicitações competem pela mesma semana, lock/transação decide de forma atômica;
- mudanças materiais pedem nova confirmação;
- recusa/cancelamento comunica as partes;
- chat não substitui termos e condições.

### Etapa 5 — Conclusão e reputação
- Conclusão depende das confirmações bilaterais já implementadas para aluguel/troca.
- Só depois da conclusão elegível, gerar convite de avaliação para ambas as partes.
- Não incentivar avaliação positiva nem condicionar benefício.
- Disputa ou denúncia cria caso de suporte e fluxo de revisão.

## 21. Wireframes textuais da conversão

### Notificação
`[SwapStay] Uma oportunidade combina com sua busca`
`[Imagem] [Resort — Cidade/UF]`
`[Período] [Aluguel/Troca] [Preço/condições]`
`[Por que apareceu: destino salvo + datas compatíveis]`
`[Ver oportunidade]`

### Detalhe
`[Galeria]`
`[Nome da oferta] [Status]`
`[Resort | cidade | mapa]`
`[Datas | noites/dias | capacidade]`
`[Condições e custos]`
`[Sobre o anunciante | avaliações elegíveis]`
`[Solicitar aluguel] [Propor troca]`
`[Reportar oferta]`

### Pedido
`[Resumo da oferta]`
`[Período pretendido]`
`[Hóspedes]`
`[Mensagem ao anunciante]`
`[Para troca: minha semana/oferta alternativa]`
`[Li as condições]`
`[Enviar solicitação]`

### Acompanhamento
`[Pedido enviado — aguardando anunciante]`
`[Mensagens]`
`[Resumo das condições]`
`[Cancelar solicitação] (se permitido)`
`[Ajuda / Denunciar]`

---

# PARTE E — LÓGICA DE EVENTOS E CONTRATOS DE API

## 22. Eventos de domínio

Eventos canônicos:
- `listing.draft_created`
- `listing.submitted_for_review`
- `listing.published`
- `listing.materially_updated`
- `listing.paused`
- `listing.reserved`
- `listing.expired`
- `club.member_joined`
- `club.member_left`
- `club.personalization_consent_granted`
- `club.personalization_consent_revoked`
- `community.post_published`
- `challenge.published`
- `match.created`
- `notification.queued`
- `notification.delivery_succeeded`
- `notification.delivery_failed`
- `rental.requested`
- `exchange.requested`
- `request.accepted`
- `request.declined`
- `trip.completed`
- `review.prompt_created`

Envelope mínimo:
`event_id, event_type, aggregate_id, aggregate_version, occurred_at, actor_id, correlation_id, payload_version`.
Payload evita PII desnecessária; workers consultam dados atuais com autorização interna.

## 23. Contratos funcionais (alto nível)

- `create_listing_draft`: cria rascunho para usuário autenticado; valida propriedade do ativo.
- `validate_listing`: retorna erros, avisos, matriz de regra aplicada e estado recomendado; não publica.
- `publish_listing`: revalida e ativa ou envia para revisão, grava outbox na mesma transação.
- `update_listing`: só campos permitidos; versiona e identifica alteração material.
- `pause_listing` / `withdraw_listing`: ação do proprietário, com motivo opcional e cancelamento de matches pendentes quando aplicável.
- `save_search` / `update_saved_search`: grava critérios normalizados e consentimentos.
- `process_listing_event`: worker idempotente que encontra matches e agenda entregas.
- `request_rental` / `request_exchange`: revalida oferta e cria pedido atomicamente.
- `respond_to_request`: aceite/recusa/cancelamento por participante autorizado.
- `confirm_trip_completion`: mantém confirmação bilateral existente e dispara prompts de avaliação.

Os nomes são contratos conceituais; reutilizar RPCs e Edge Functions existentes quando equivalentes. Não criar endpoints duplicados apenas para obedecer à nomenclatura.

---

# PARTE F — SEGURANÇA, PRIVACIDADE E OPERAÇÃO

## 24. Segurança e autorização

- RLS habilitado em todas as tabelas expostas.
- Políticas por dono, participante, membro do Club e papel operacional.
- SECURITY DEFINER apenas quando indispensável, em schema não exposto, com verificação explícita de identidade e grants mínimos.
- Admin com MFA, allowlist e auditoria.
- Nunca confiar em `user_metadata` editável para autorizar função administrativa.
- Service role e segredos exclusivamente no backend.
- Limites de taxa para publicar, solicitar, comentar, enviar mensagem, avaliar e denunciar.
- Sanitização de conteúdo e validação de mídia.
- Documentos privados em Storage, URLs assinadas e expiração.
- Não enviar documentos/biometria à Luma ou modelos de IA.
- Retenção e exclusão conforme política de privacidade e obrigações legais.

**Achado de segurança conhecido:** Supabase Advisor reportou RLS desabilitado em `app_private.api_rate_limits` e `app_private.swapstay_admin_emails`. Não habilitar sem entender funções internas e definir políticas, pois isso pode interromper controles. Fazer revisão específica antes do lançamento.

## 25. Moderação e suporte

- Denúncia disponível em perfil, post, Club, anúncio e conversa.
- Fila com prioridade, motivo, evidência, responsável, prazo e decisão.
- Medidas graduais: ocultar temporariamente, solicitar ajuste, suspender anúncio, suspender conta, restaurar após recurso.
- Nenhuma acusação automática baseada apenas em score.
- Canal de contestação e registro de todas as ações administrativas.
- Luma encaminha ao SAC sem prometer prazo que não esteja configurado.

## 26. Observabilidade e operação

Métricas técnicas:
- tempo entre evento e processamento;
- backlog e idade do evento mais antigo;
- taxa de retry e dead-letter;
- taxa de entrega por canal;
- endpoints push inválidos;
- falhas de e-mail, bounce e complaint;
- erros de publicação/validação;
- conflitos de inventário;
- erro de RLS/authorization.

Métricas de produto:
- anúncios iniciados → publicados;
- tempo mediano de publicação;
- taxa de erro e abandono por etapa;
- anúncios ativos com informação completa;
- buscas salvas ativas;
- matches gerados e taxa de relevância reportada;
- abertura de alerta → visualização da oferta;
- visualização → pedido;
- pedido → aceite;
- aceite → conclusão bilateral;
- participação em Clubs e desafios;
- retorno voluntário semanal;
- opt-out, silenciamento e denúncias.

Não otimizar somente cliques ou volume de alertas. Priorizar relevância, conclusão e confiança.

---

# PARTE G — PLANO DE IMPLEMENTAÇÃO

## 27. Fases e dependências

### Fase 0 — Auditoria e estabilização (obrigatória)
- Confirmar schema, RLS, triggers, RPCs, status enums e transições atuais.
- Mapear a UI existente de publicação, Clubs, feed e detalhe de oferta.
- Corrigir divergências entre PRD, código e banco.
- Resolver fluxo de quiet hours e reprocessamento de push.
- Definir contrato de e-mail e consentimento.
- Corrigir/planejar revisão de RLS nas duas tabelas privadas apontadas pelo Advisor.
**Saída:** mapa de lacunas e testes reproduzíveis.

### Fase 1 — Publicação confiável
- Wizard de anúncio com passos curtos.
- Matriz de regras por resort/modalidade.
- Validação de sete dias somente para fração formal de multipropriedade.
- Prevenção de conflito de período e versão do anúncio.
- Revisão manual para casos não verificáveis.
**Saída:** cotista publica e gerencia anúncio com estados claros.

### Fase 2 — Match robusto
- Outbox transacional e worker idempotente.
- Normalização de destino/datas/modalidade.
- Filtros eliminatórios + score versionado.
- Explicação do match.
- Dedupe e cancelamento de alerta quando anúncio perde elegibilidade.
**Saída:** anúncio publicado produz matches corretos e rastreáveis.

### Fase 3 — Alertas multicanal
- In-App com deep link.
- Push com quiet hours, limite global e retries.
- E-mail após provedor, domínio e consentimentos.
- Preferências e digest.
**Saída:** cada canal testado separadamente e em conjunto.

### Fase 4 — Clubs e feed de inspiração
- Catálogo, associação e preferências separadas.
- Desafios semanais.
- Feed unificado com visibilidade correta.
- Cards contextuais limitados a ofertas ativas.
- Moderação e denúncia.
**Saída:** comunidade ativa sem transformar feed em classificados.

### Fase 5 — Conversão e confiança
- Detalhe da oferta e CTAs específicos.
- Solicitação de aluguel/troca.
- Conversa e status de pedido.
- Concorrência e disponibilidade.
- Conclusão bilateral e avaliações elegíveis.
**Saída:** ciclo completo validado com duas contas reais.

### Fase 6 — Otimização
- Experimentos de relevância e frequência.
- Melhoria de busca natural.
- Recomendações Luma com consentimento.
- Métricas de retenção e conversão.
**Saída:** evolução orientada por dados reais.

## 28. Critérios de aceite E2E obrigatórios

1. Cotista cria anúncio de fração formal com 7 dias e publica.
2. Tentativa de publicar fração formal com menos de 7 dias é bloqueada com explicação.
3. Imóvel/hospedagem comum não recebe indevidamente regra de multipropriedade.
4. Datas conflitantes para a mesma semana não podem ficar ativas em dois anúncios incompatíveis.
5. Anúncio ativo gera evento e match para busca compatível.
6. Busca incompatível por modalidade/data/capacidade não recebe match.
7. Membro que não autorizou personalização por Club não é incluído por esse sinal.
8. Proprietário não recebe alerta da própria oferta.
9. Reprocessar o mesmo evento não duplica match nem entrega.
10. Pausar/expirar anúncio impede novos alertas.
11. Opt-out de Push/E-mail é respeitado imediatamente.
12. Quiet hours adiam canais externos e reprocessam depois.
13. Limite diário é aplicado globalmente e não apenas por canal.
14. Falha de E-mail não bloqueia In-App ou Push.
15. Card do feed só aponta para oferta ativa.
16. Pedido de aluguel/troca revalida disponibilidade no servidor.
17. Duas solicitações concorrentes não confirmam a mesma semana simultaneamente.
18. Só participantes autorizados veem mensagens e pedidos.
19. Conclusão bilateral gera prompts de avaliação sem duplicidade.
20. Testes RLS verificam isolamento entre usuário A, usuário B, visitante e admin.
21. Fluxo completo testado em dois navegadores/contas reais no ambiente publicado.
22. Deploy Cloudflare e versões das Edge Functions são registrados separadamente.

## 29. Definição de pronto (Definition of Done)

Um módulo só é “pronto” quando:
- requisitos funcionais implementados;
- constraints e RLS verificadas;
- erros e estados vazios desenhados;
- acessibilidade básica e responsividade verificadas;
- eventos e logs sem PII excessiva;
- testes unitários/integração e E2E aplicáveis executados;
- documentação e migrações versionadas;
- frontend publicado e URL verificada;
- Edge Functions ativas na versão esperada;
- rollback/mitigação documentados;
- nenhum segredo exposto;
- produto e operação sabem o que é verificado, declarado ou pendente.

---

## 30. Decisões pendentes antes de implementação irreversível

1. Quais resorts entram primeiro na matriz de regras e quem valida cada regra?
2. Quais documentos/evidências serão exigidos por tipo de oferta e quando?
3. Qual provedor de e-mail será adotado e quem administra domínio/autenticação?
4. Qual política global de frequência e prioridade entre alertas de match, conversa e comunidade?
5. Quais status transacionais atuais são canônicos e quais transições exigem confirmação externa?
6. Quem compõe a equipe de moderação e qual SLA real de atendimento?
7. Qual regra de visibilidade de posts de Club será padrão e quais opções o usuário poderá escolher?

Estas decisões não impedem a construção do núcleo técnico, mas precisam ser resolvidas antes de prometer validação de inventário, entrega de e-mail, garantia de reserva ou segurança transacional.

---

## 31. Fontes e artefatos de referência

- Lei 13.777/2018 — texto oficial: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13777.htm
- PRD anterior: `docs/PRD-SwapStay-Platform-Evolution.md`
- Status de implementação: `docs/implementation-status-2026-12-26.md`
- Código de interface: `index.html`
- Banco Supabase: projeto `zefkspyjhpdcsqtyobck`
- Edge Function Push observada: `push-dispatch` v9 ativa em 26/12/2026.

**Diretriz final:** implementar primeiro integridade do inventário e publicação; em seguida outbox + motor de match; depois entrega multicanal; por fim refinar feed, desafios e otimização. A experiência comunitária e a conversão devem evoluir juntas, mas a confiança dos dados vem antes da velocidade do alerta.
