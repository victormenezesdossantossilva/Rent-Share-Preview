# PRD Técnico — SwapStay Checkout & Trust Layer
**Versão:** 1.0 · **Data:** 26/12/2026 · **Status:** Especificação para implementação  
**Escopo:** proposta, aceite bilateral, confirmação de disponibilidade, pagamento/garantia, cessão temporária, assinatura, cancelamento e disputa.

## 1. Objetivo e princípios

Converter uma oportunidade do Clube/Marketplace em uma transação rastreável, sem confundir interesse com reserva confirmada. A experiência deve reduzir etapas, mas nunca prometer disponibilidade, pagamento ou cessão antes da confirmação do fornecedor/empreendimento e dos controles necessários.

Princípios:
- **Uma transação, um registro canônico:** proposta, mensagens, aceite, pagamento, documento, estadia e disputa compartilham `transaction_id`.
- **Idempotência:** qualquer comando de checkout pode ser repetido sem duplicar proposta, cobrança, bloqueio ou documento.
- **Bilateralidade:** troca só avança após aceite dos dois titulares e confirmação independente das duas semanas.
- **Sem custódia improvisada:** SwapStay não deve receber e reter dinheiro em conta própria. Usar PSP/adquirente autorizado com produto marketplace/split/escrow contratual disponível no Brasil e validar enquadramento jurídico antes de ativar.
- **Direito de uso não é propriedade:** validar titularidade, regras do empreendimento, calendário, taxas, documentos e autorização de cessão.
- **Transparência:** preço total, taxa, política de cancelamento, prazo de resposta e condições aparecem antes do aceite final.

## 2. Tipos de transação

| Tipo | Contraprestação | Confirmação necessária |
|---|---|---|
| Troca direta | Semana A ↔ Semana B | Aceite dos dois lados + validação das duas semanas |
| Troca com pontos | Semana ↔ pontos/créditos internos | Saldo reservado, regras de expiração e aceite bilateral |
| Aluguel | Pagamento em moeda | Disponibilidade, autorização de cessão e pagamento aprovado |
| Troca + complemento | Semana ↔ semana + diferença | Regras de troca + pagamento da diferença |

**Pontos:** não lançar carteira resgatável nem saldo transferível antes de definir lastro, contabilidade, prevenção a fraude, termos e análise regulatória. Na primeira versão, pontos podem ser apenas unidade de negociação não monetária, sem saque.

## 3. Papéis e permissões

- Proponente: cria proposta e pode retirá-la enquanto pendente.
- Destinatário: aceita, recusa ou contrapropõe.
- Titular/cotista: comprova legitimidade e autorização para ceder.
- Operação SwapStay: analisa exceções, documentação e disputa; não pode editar aceite em nome das partes.
- PSP: tokeniza cartão, autoriza/captura/estorna e informa eventos assinados.
- Empreendimento/administradora: confirma disponibilidade, regras e autorização de cessão, por integração ou procedimento assistido.

Toda ação sensível registra actor, timestamp, IP/metadata minimizada, versão dos termos e origem.

## 4. Fluxo funcional — proposta e handshake

1. Usuário abre anúncio e clica **Propor troca**, **Propor aluguel** ou **Fazer contraproposta**.
2. Backend revalida status do anúncio, datas, titularidade verificada, conflitos e elegibilidade.
3. Proponente escolhe ativo próprio (se troca), tipo de contraprestação, mensagem opcional e validade da proposta.
4. Sistema cria proposta com snapshot imutável de datas, resort, valor, taxas, política e versão dos termos.
5. Destinatário recebe notificação in-app; push/e-mail são canais auxiliares.
6. Destinatário aceita, recusa ou contrapropõe. Contraproposta cria nova versão vinculada, não altera a original.
7. No aceite, sistema executa validação final de disponibilidade e tenta reservar/bloquear os direitos de uso via integração do empreendimento ou fluxo operacional.
8. Apenas após confirmação de ambas as semanas (troca) ou da semana (aluguel) a transação pode avançar para assinatura e pagamento/captura conforme a política definida.

**Regra de expiração:** proposta pendente expira no prazo informado (padrão configurável de 48 h). A expiração não pode ser confundida com cancelamento de reserva já confirmada.

## 5. Confirmação de disponibilidade e bloqueio de inventário

Ordem de preferência:
1. API oficial do resort/administradora com consulta e hold atômico.
2. Integração de channel manager/fornecedor autorizado com confirmação rastreável.
3. Operação assistida: status `pending_manual_verification`, prazo explícito e confirmação humana registrada.

Não inferir disponibilidade pelo anúncio. Um anúncio ativo é uma intenção de oferta, não prova de inventário.

Para cada semana, criar um `inventory_hold` com TTL, origem, referência externa, expiração e estado. O bloqueio só é efetivo se o fornecedor confirmar. Para troca, dois holds devem ser confirmados; se apenas um for obtido, liberar o primeiro e voltar para análise/contraproposta. Não fazer captura de pagamento antes da confirmação do inventário, salvo autorização prévia reversível com disclosure.

## 6. Arquitetura de pagamento e garantia

### 6.1 Modelo recomendado
- Integrar PSP que aceite marketplace/contas recebedoras, KYC/KYB, split, estorno parcial e webhooks assinados.
- Preferir **pré-autorização** do cartão quando o PSP e o emissor suportarem; capturar após inventário e termos válidos.
- Para Pix, não chamar de escrow: pagamento confirmado é normalmente irreversível operacionalmente; usar cobrança somente quando inventário e regras estiverem confirmados e prever reembolso via PSP.
- Se houver produto de escrow/conta vinculada regulado, contratar formalmente com instituição habilitada. Não criar saldo custodial interno.
- Comissão SwapStay deve ser destacada e calculada server-side. Valores nunca são confiados ao navegador.

### 6.2 Ledger
Criar ledger de partidas dobradas, imutável e append-only, com:
- `transaction_id`, `payment_intent_id`, `provider_event_id`, `entry_type`, `debit_account`, `credit_account`, `amount_minor`, `currency`, `created_at`.
- Valores em centavos inteiros; moeda ISO 4217.
- Chave única de idempotência por operação e chave única para evento do provedor.
- Reconciliação diária entre PSP, ledger e transações.
- Nunca armazenar PAN/CVV; usar token do PSP.

### 6.3 Liberação e repasse
- Aluguel: capturar conforme política do PSP após confirmação da disponibilidade e assinatura; repasse ao anfitrião conforme janela de risco e regras do PSP.
- Troca: sem pagamento principal, mas pode existir taxa de serviço; taxa só é cobrada com consentimento e regra publicada.
- Troca com complemento: capturar diferença e liquidar somente conforme contrato e PSP.
- Estorno/reembolso sempre gera lançamento compensatório, nunca edição/exclusão do ledger original.

## 7. Checkout simplificado e assinatura digital

Tela única de revisão com:
- Identificação das partes (dados minimizados; documentos completos só quando necessários).
- Resort, unidade/tipo de acomodação quando confirmado, datas e número de hóspedes.
- Tipo de cessão, valor, taxas, caução se legalmente aplicável, política de cancelamento e responsabilidades.
- Aviso claro de que o SwapStay intermedeia a conexão e não é proprietário/administrador do resort, salvo se houver contrato específico em sentido diverso.
- Checkbox de leitura dos termos e botão final **Confirmar e assinar**.

Assinatura:
- Gerar PDF/HTML versionado com hash SHA-256, versão do template, timestamp, usuário, método de autenticação e trilha de auditoria.
- Usar provedor de assinatura eletrônica com evidências, autenticação e trilha compatíveis com o nível jurídico exigido; não desenhar assinatura manuscrita na tela como prova única.
- Gerar termo de cessão temporária de uso com campos por empreendimento e regras particulares. Modelo jurídico deve ser revisado por advogado especializado em multipropriedade/timeshare e consumidor.
- Entregar cópia às duas partes e armazenar documento em storage privado com URLs assinadas de curta duração.

## 8. State machine

Estados principais:
- `draft`: rascunho local/backend.
- `proposed`: proposta enviada e aguardando destinatário.
- `countered`: contraproposta aguardando nova decisão.
- `accepted_pending_availability`: aceite recebido; inventário ainda não confirmado.
- `availability_partial`: apenas parte do inventário foi confirmada; bloqueios parciais devem ser liberados ou mantidos apenas durante janela operacional explícita.
- `availability_confirmed`: todos os direitos de uso confirmados.
- `payment_pending`: aguardando autorização/captura, se aplicável.
- `terms_pending`: documento emitido e aguardando assinatura.
- `confirmed`: pagamento válido (se aplicável), documentos assinados e cessão confirmada.
- `stay_in_progress`: período da hospedagem iniciado.
- `completed`: estadia encerrada sem disputa aberta.
- `cancel_requested`, `cancelled`, `expired`, `payment_failed`, `disputed`, `refunded`.

Transições autorizadas:
- `draft → proposed`
- `proposed → countered | accepted_pending_availability | rejected | withdrawn | expired`
- `countered → proposed | rejected | withdrawn | expired`
- `accepted_pending_availability → availability_partial | availability_confirmed | cancelled`
- `availability_confirmed → payment_pending | terms_pending`
- `payment_pending → terms_pending | payment_failed | cancelled`
- `terms_pending → confirmed | cancelled`
- `confirmed → stay_in_progress | cancel_requested | disputed`
- `stay_in_progress → completed | disputed`
- `cancel_requested → cancelled | confirmed | disputed`
- `disputed → refunded | completed | cancelled`

Transições devem ocorrer por funções server-side transacionais, com lock de linha, verificação de estado atual, autorização e idempotency key. Frontend nunca escreve diretamente estado crítico.

## 9. Cancelamentos e exceções

Matriz configurável por tipo de negócio, empreendimento e antecedência:
- Antes da confirmação: cancelar proposta e liberar holds sem penalidade, salvo taxa previamente aceita.
- Após confirmação e antes da janela de penalidade: aplicar política contratual e regras do fornecedor.
- Cancelamento pelo anfitrião ou indisponibilidade do resort: prioridade para reacomodação ou reembolso conforme contrato.
- No-show, alteração de titularidade, restrição de cessão, manutenção/interdição ou divergência de acomodação: abrir ocorrência e congelar repasse quando o PSP permitir.
- Falha de pagamento: não confirmar reserva; manter hold somente pelo TTL configurado.
- Webhook duplicado ou fora de ordem: deduplicar e reconciliar antes de transicionar.
- Cancelamento bilateral de troca: liberar os dois inventários juntos sempre que possível; registrar se o fornecedor não permitir atomicidade.

Toda política deve ser exibida antes do aceite e armazenada como snapshot da transação.

## 10. Disputas e suporte pós-fechamento

Abertura pelo painel da transação:
- categoria (acesso negado, acomodação divergente, cancelamento, limpeza/condição, cobrança, segurança, outro);
- descrição, evidências e consentimento para compartilhamento;
- urgência e impacto na estadia.

Estados do chamado: `opened → triage → awaiting_member | awaiting_supplier → under_review → resolved | rejected | escalated`.

Regras:
- SLA de primeira resposta e atualização visível.
- Evidências em bucket privado, antivírus/limite de tipo e tamanho.
- Comunicação centralizada e vinculada à transação.
- Moderação e trilha de auditoria; dados sensíveis só para equipe autorizada.
- Decisão financeira é executada no PSP, não por simples alteração de status no painel.

## 11. Modelo de dados proposto

Tabelas (nomes indicativos):
- `transactions`: tipo, estado, moeda, valores snapshot, parties, datas, version, idempotency key.
- `transaction_proposals`: versões de oferta, autor, payload, expiry, decision.
- `inventory_holds`: ativo, fornecedor, external_ref, status, TTL.
- `payment_intents`: PSP, intent id, status, amount, currency, idempotency key.
- `payment_ledger_entries`: partidas dobradas append-only.
- `transaction_documents`: template/version/hash/storage path/signature provider status.
- `transaction_events`: histórico de transições append-only.
- `disputes`, `dispute_messages`, `dispute_evidence`.
- `provider_webhook_events`: payload minimizado, assinatura validada, dedupe id.

RLS: membros veem somente transações das quais participam; staff via funções/roles segregadas. Webhooks usam Edge Function com validação de assinatura e service role em segredo; nunca expor credenciais no frontend.

## 12. Wireframes textuais

### A. Detalhe da oportunidade
```
[Resort / destino / datas / status de disponibilidade]
[Tipo: Troca | Aluguel]
[Resumo da semana e regras de cessão]
[Propor troca] [Propor aluguel]
```

### B. Composer de proposta
```
Nova proposta
Minha semana: [Selecionar ativo]
Contrapartida: [Semana | Pontos elegíveis | Aluguel]
Datas / flexibilidade: [...]
Mensagem (opcional): [...]
Validade: [48 h]
[Revisar proposta]
```

### C. Aceite bilateral
```
Você recebeu uma proposta
[Resumo A]  ⇄  [Resumo B]
Valor / taxa / datas / política
[Recusar] [Contrapropor] [Aceitar e verificar disponibilidade]
Aviso: aceite inicia validação; ainda não confirma a estadia.
```

### D. Checkout único
```
Resumo da cessão
Titulares | Resort | Datas | Hóspedes
Disponibilidade: [Confirmada pelo fornecedor / Em validação]
Preço + taxa + política
[ ] Li e aceito o termo e a política
[Confirmar e assinar]
```

### E. Central da transação
```
[Estado atual + linha do tempo]
Documentos | Pagamento | Mensagens | Ajuda
[Baixar termo] [Cancelar solicitação] [Abrir chamado]
```

## 13. Segurança, privacidade e antifraude

- Rate limit por usuário/IP e detecção de padrões de abuso.
- Verificação progressiva de identidade e titularidade; não solicitar CPF/documento antes de ser necessário.
- KYC/KYB do PSP e anfitriões conforme risco e exigência legal.
- Criptografia em trânsito e repouso; URLs temporárias; acesso staff auditado.
- LGPD: finalidade, minimização, retenção, exportação e exclusão conforme obrigações legais.
- Proteção contra replay, CSRF quando aplicável, webhook spoofing, enumeração de IDs e mass assignment.
- Alertas de mudança de conta recebedora, titular, valor, datas e dados de pagamento.

## 14. Métricas e critérios de aceite

KPIs: proposta→aceite, aceite→disponibilidade confirmada, checkout completion, falha de pagamento, tempo até confirmação, cancelamento por causa, disputa por 100 estadias, reembolso, fraude e satisfação.

Critérios mínimos:
1. Dois usuários não conseguem reservar o mesmo inventário via concorrência.
2. Repetir request/webhook não duplica cobrança, ledger ou documento.
3. Troca não confirma se uma das semanas falhar.
4. Pagamento nunca captura antes da condição contratual definida.
5. Cada mudança crítica gera evento auditável.
6. Usuário vê política e total antes de confirmar.
7. Documento assinado é imutável, versionado e acessível somente às partes autorizadas.
8. Disputa congela repasse apenas quando PSP/contrato permite; jamais inventar bloqueio de dinheiro.
9. Testes automatizados cobrem todos os estados e transições inválidas.

## 15. Plano de entrega

- **Fase 0 — jurídico e fornecedor:** parecer multipropriedade, matriz de cessão por resort, seleção PSP, contrato e política.
- **Fase 1 — negociação sem dinheiro:** propostas, contrapropostas, handshake, inventário manual e histórico.
- **Fase 2 — documentos:** templates por empreendimento, assinatura e trilha de auditoria.
- **Fase 3 — pagamentos:** PSP, pré-autorização/captura, ledger, reconciliação, reembolsos e split.
- **Fase 4 — suporte e disputas:** chamados, evidências, SLAs e operações.
- **Fase 5 — one-click:** somente após dados de confiança, inventário e pagamentos estarem maduros.

**Decisão de produto:** não lançar escrow próprio na primeira versão. Começar com confirmação assistida + assinatura + PSP marketplace contratado. Isso protege os membros e evita assumir custódia financeira sem estrutura regulatória e operacional.
