# Travelpayouts — Integração de Busca e Atribuição do Social Booking

**Status:** primeira experiência de busca publicada no código; atribuição individual de créditos preparada em arquitetura, ainda bloqueada por configuração da conta.

## 1. O que já está no site

- O script Travelpayouts Drive fornecido pelo proprietário permanece instalado globalmente no `<head>`; não duplicar sua instalação.
- A página Hospedagens foi ampliada para uma Central de Viagens com nove categorias de serviço: voos (Trip.com), passeios (Viator e GetYourGuide), atrações (Klook), transfers (Kiwitaxi), aluguel de carros (GetRentacar), eSIM (Airalo), seguro viagem (VisitorsCoverage) e transporte terrestre (12Go).
- Os cartões levam aos sites oficiais dos fornecedores. O Drive pode converter links de marcas conectadas e habilitadas no projeto, mas isso precisa ser comprovado por teste e relatório de cliques/conversões.
- A pesquisa de diárias Booking.com foi retirada como fluxo monetizado porque não há programa hoteleiro conectado/ativo confirmado na conta. A seção de hospedagens permanece sinalizada como “Parceiro em configuração”.
- A interface registra cliques de saída por serviço via função de analytics existente. Essa métrica interna mede interesse, não comprova atribuição nem comissão Travelpayouts.
- A página informa expressamente que a presença de um fornecedor não significa que a comissão esteja ativa. Não prometer ganhos antes da confirmação no painel Travelpayouts.

## 2. Drive não é um widget de busca

O script Drive analisa o conteúdo e comportamento da página e pode otimizar links e recomendações. Ele não equivale, por si só, a um widget de busca hoteleira incorporado.

Para renderizar resultados dentro do SwapStay seria necessário um widget específico ou API do programa de hospedagem. O código fornecido pelo proprietário é o script Drive, não o código de embed de um widget. Não copiar exemplos de widgets com IDs, markers ou projetos de terceiros.

Documentação oficial:
- Drive: https://support.travelpayouts.com/hc/en-us/articles/21844777943058-What-is-Travelpayouts-Drive
- Widgets: https://support.travelpayouts.com/hc/en-us/articles/360031977872-Getting-started-with-widgets

## 3. Atribuição confiável de créditos — caminho oficial

A documentação Travelpayouts descreve duas APIs distintas, não um webhook genérico universal:

### 3.1 Partner Links API

Endpoint: `POST https://api.travelpayouts.com/links/v1/create`

Headers:
- `X-Access-Token: <API token>`
- `Content-Type: application/json`

Body:
- `marker`: Partner ID da conta.
- `trs`: ID do projeto Travelpayouts.
- `shorten`: preferencialmente false para manter URL longa.
- `links[]`: URL destino e `sub_id`.

Fluxo proposto para clique em oferta dentro de um Club:
1. Usuário autenticado clica em uma oferta elegível.
2. SwapStay grava um clique idempotente e obtém `click_ref`.
3. Backend cria SubID determinístico, por exemplo `ss_<click_ref_sem_hífens>`.
4. Backend solicita o link à Partner Links API e valida `code=success` e `partner_url`.
5. Somente o `partner_url` retornado pela API é enviado ao navegador.
6. Registrar SubID, usuário, anúncio e parceiro para reconciliação.

Não expor token, marker privado ou service role no browser. Nunca aceitar URL arbitrária do cliente: validar domínios e parâmetros permitidos.

### 3.2 Statistics API

Endpoint de consulta: `POST https://api.travelpayouts.com/statistics/v1/execute_query`

Headers:
- `X-Access-Token: <API token>`
- `Content-Type: application/json`

A documentação apresenta campos como:
- `action_id`: identificador único da ação.
- `external_click_id`: clique externo associado.
- `sub_id`: SubID enviado no link.
- `state`: por exemplo `processing`, `paid`, `canceled`.
- `price_<currency>` e `paid_profit_<currency>`.
- `date`, `created_at`, `updated_at`.

A consulta exige filtro de data e pode filtrar `type=action` e `campaign_id`. Usar paginação até `total_rows` ser coberto. Respeitar limites de API e guardar o cursor/última data de sincronização.

## 4. Política de aprovação de conversão

- Não creditar com base em clique, impressão ou booking pendente.
- Importar cada `action_id` com idempotência única por parceiro.
- Associar conversão ao membro apenas por SubID previamente emitido pelo backend; não inferir usuário pelo IP, cookie ou proximidade temporal.
- `processing`: manter pendente.
- `paid`: elegível para aprovação, após validar o mapeamento e a regra de crédito.
- `canceled`: cancelar/reverter de forma compensatória.
- Mudanças posteriores de status devem atualizar o estado por transição válida, nunca apagar o ledger.
- Definir regra comercial de conversão de comissão paga para créditos SwapStay antes de ativar lançamentos. Não assumir conversão 1:1 nem misturar moedas.

## 5. Configurações necessárias na conta

Armazenar somente como secrets de Edge Function:
- `TRAVELPAYOUTS_API_TOKEN`
- `TRAVELPAYOUTS_MARKER`
- `TRAVELPAYOUTS_TRS`
- `TRAVELPAYOUTS_CAMPAIGN_ID` (programa de hospedagem efetivamente conectado)

Confirmar no painel:
- Programa Booking.com ou outro programa de hotel conectado ao projeto correto.
- Permissão de uso da Partner Links API para a marca.
- ID de campanha/programa correto.
- Moeda do campo de comissão retornado pela Statistics API.
- Regras de atribuição e política de crédito SwapStay.

Não enviar API token em chat, código frontend, issue ou repositório.

## 6. Próximas entregas após configuração

1. Edge Function autenticada para gerar partner links por clique.
2. Campo de SubID e reconciliação de click_ref.
3. Tabela privada de ações importadas com unique(provider, action_id).
4. Job agendado de sincronização incremental da Statistics API.
5. Revisão administrativa de conversões e regra de créditos.
6. Testes de duplicidade, cancelamento, reembolso, status tardio e conversão sem SubID.
7. Ativar o ledger somente após validação de ponta a ponta.

## 7. Fontes oficiais

- Partner Links API: https://support.travelpayouts.com/hc/en-us/articles/25289759198226-API-for-Travelpayouts-partner-links
- Marker, TRS e SubID: https://support.travelpayouts.com/hc/en-us/articles/41496272198162-Partner-links-in-the-Travelpayouts-API-token-marker-trs-SubID-and-the-Links-API
- Statistics API: https://support.travelpayouts.com/hc/en-us/articles/360019864079-API-of-affiliate-programs-booking-statistics
- Drive: https://support.travelpayouts.com/hc/en-us/articles/21844777943058-What-is-Travelpayouts-Drive
