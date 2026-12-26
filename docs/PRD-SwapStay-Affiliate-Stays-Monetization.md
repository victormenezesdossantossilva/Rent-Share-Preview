# SwapStay — Especificação de Monetização de Hospedagem por Afiliados
**Versão:** 1.0 · **Data:** 26/12/2026 · **Status:** proposta técnica; depende de aprovação e IDs de parceiro.

## 1. Objetivo
Permitir que visitantes e membros encontrem hospedagens no mundo inteiro antes de existir liquidez suficiente no marketplace de semanas SwapStay. A reserva e o pagamento ocorrem no fornecedor parceiro; o SwapStay recebe comissão rastreada quando a reserva atende às regras do programa.

## 2. Estratégia recomendada
### Fase 1 — afiliado com widget/link (sem custo inicial)
- Criar conta e cadastrar o domínio SwapStay como projeto na Travelpayouts.
- Conectar programas de hotel disponíveis para o projeto.
- Começar com formulário de busca ou bloco de hospedagem incorporado; manter identidade visual SwapStay em torno do widget.
- Abrir resultados/checkout do fornecedor com tracking de afiliado. Exibir aviso claro de que a reserva é concluída no parceiro.
- Adicionar Agoda como segundo programa, caso a aprovação seja concedida, com links/deep links ou ferramentas disponibilizadas no painel.
- Usar Booking.com via rede de afiliados quando elegível; não presumir acesso à Demand API.

### Fase 2 — white label/API (após validação)
- Verificar por marca quais APIs e feeds estão liberados para o projeto; algumas exigem aprovação, tráfego mínimo ou revisão temática.
- Só implementar inventário de resultados dentro do SwapStay quando a API autorizar exibição, cache, preço, disponibilidade, imagens e deep link.
- Não construir scraper, não copiar inventário sem licença e não exibir preço/estoque desatualizado.
- Manter checkout no fornecedor até haver contrato explícito de booking, pagamento, cancelamento, suporte e responsabilidade.

## 3. Experiência no produto
Nova área **Hospedagens**:
- Busca por destino, entrada/saída, hóspedes e quartos.
- Blocos editoriais: praia, serra, resorts all-inclusive, pousadas e escapadas.
- CTA: **Ver hospedagens** / **Consultar disponibilidade**.
- Indicação junto ao CTA: “Você será direcionado ao parceiro para concluir a reserva. O SwapStay pode receber comissão sem custo adicional para você.”
- Quando um resort também existe no catálogo SwapStay, mostrar duas opções distintas:
  1. **Trocar ou alugar uma semana da comunidade** (marketplace próprio, sujeito a confirmação).
  2. **Reservar uma diária** (parceiro afiliado, com checkout externo).
- Não misturar semana de multipropriedade com diária hoteleira; são produtos, contratos e regras diferentes.

## 4. Tracking e atribuição
- Gerar SubID não identificável por clique/campanha/slot; nunca incluir CPF, e-mail, nome, user_id ou dados sensíveis.
- Registrar somente evento interno de clique, programa, placement, destino e timestamp; atribuição de venda é confirmada pelo relatório do afiliado.
- Não prometer comissão por clique; remuneração depende de reserva válida e, em geral, estadia concluída.
- Exibir relatório administrativo agregado: cliques, reservas reportadas, comissão pendente, aprovada, revertida e paga.
- Reconhecer janela de cookie, regra de last-click, cancelamentos, no-show, moeda e limite de saque de cada programa.

## 5. Arquitetura
Frontend estático atual:
- Página/rota `stays` para descoberta.
- Componente de busca/widget fornecido pelo afiliado ou formulário que monta URL de pesquisa permitida pelo parceiro.
- Links afiliados e deep links gerados no servidor ou copiados do painel oficial; nunca inventar parâmetros.
- Abertura segura em nova aba quando exigido pelo parceiro; não mascarar destino do link.

Supabase (somente quando houver dados reais):
- `affiliate_programs`: fornecedor, status de aprovação, país, termos, taxa divulgada, moeda e data de revisão.
- `affiliate_placements`: posição do widget/link e versão.
- `affiliate_click_events`: program_id, placement, destination_slug, subid aleatório, created_at.
- `affiliate_conversion_imports`: referência externa, valor, comissão, status e data; acesso restrito à administração.
- RLS impede usuário comum de consultar relatórios de outros parceiros ou a receita administrativa.

Segredos e tokens de API ficam exclusivamente em Edge Functions/secret manager. Nunca incluir token em `index.html`, URL pública, localStorage ou bundle.

## 6. Regras de transparência e conformidade
- Identificar links e widgets como parceria/afiliado e informar possível comissão.
- Informar quando o usuário sai do SwapStay e passa a contratar com o parceiro.
- Exibir moeda, impostos, taxas, política e disponibilidade conforme dados retornados pelo parceiro; preço final é o exibido no checkout do fornecedor.
- Respeitar termos de marca, uso de imagens, cache, deep links, tráfego pago, e-mail e redes sociais de cada programa.
- Política de privacidade deve explicar cookies/atribuição e compartilhamento com o parceiro.
- Não apresentar SwapStay como agência emissora ou responsável pela hospedagem se o contrato afiliado não conceder esse papel.

## 7. Métricas
CTR do módulo, busca→clique, reserva reportada, taxa de cancelamento, comissão aprovada por clique, receita por destino, dispositivo e placement. Não otimizar apenas por comissão: manter relevância e confiança da comunidade.

## 8. Critérios de lançamento
1. Conta aprovada e domínio validado no programa.
2. Link/widget oficial testado com SubID e atribuição confirmada.
3. Termos de uso e disclosure revisados.
4. Fluxo mobile testado e destino externo claramente identificado.
5. Preço e disponibilidade nunca inventados ou apresentados como garantidos.
6. Admin consegue distinguir comissão pendente, aprovada e revertida.
7. Se o fornecedor/API estiver indisponível, módulo informa indisponibilidade e mantém acesso ao marketplace próprio.

## 9. Dependências para implementação
O usuário/administrador precisa criar as contas nos programas e fornecer apenas os IDs/códigos públicos de parceiro, snippet do widget ou documentação de integração aprovada. Credenciais privadas/API tokens devem ser adicionados diretamente ao gerenciador de segredos, nunca enviados no chat.
