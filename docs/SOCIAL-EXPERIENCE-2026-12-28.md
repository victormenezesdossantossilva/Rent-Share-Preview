# SwapStay — revisão da entrada e do feed (28/12/2026)

## Entrega

- Elimina o bloqueio de entrada pela animação/áudio: a marca aparece brevemente e a navegação é revelada em até 900 ms, sem depender de `window.load`. Toque fecha o intro; retorno na mesma sessão dispensa a animação.
- Navegação móvel prioriza Início, Feed, Explorar, Perfil e Menu. Central do viajante, Clubs, semanas, aluguel/troca e demais fluxos permanecem no menu e nas rotas existentes.
- Feed com identidade azul-marinho/oceano/turquesa; atalhos para publicação, pesquisa de viajantes, mensagens e notificações; autores clicáveis; busca sem acento combinada com o filtro Seguindo e exibição incremental.
- Curtidas persistidas atualizam o card sem recarregar a tela. Atualizações em tempo real sinalizam novidades sem limpar o rascunho do compositor. Erros de rede e ausência de resultados têm estados distintos.
- Cache PWA v68. O workflow de publicação lê o release do HTML, evitando um marcador de versão desatualizado.
- Índice `post_reports_reporter_id_idx` aplicado e confirmado no Supabase; o advisor deixou de apresentar a anotação de chave estrangeira sem índice.
- As tabelas públicas têm RLS habilitado; `exchange_requests` e `rental_bookings` concedem somente SELECT ao papel authenticated, mantendo as mutações nas RPCs validadas.

## Verificação

- Validação estática de 12 fontes JS e os testes isolados da abertura executados localmente.
- O navegador local não estava instalado; download do Chromium bloqueado pela rede. A suíte de navegador do GitHub continua sendo a validação dos fluxos e da publicação. O novo teste de navegador cobre a combinação dos filtros, carregamento incremental, botão de publicar e navegação móvel.
- O feed limita a consulta atual a 100 publicações e revela de 12 em 12; paginação por cursor no backend ainda é uma etapa distinta.
- Não remover índices não utilizados apenas com base no advisor: a aplicação tem pouco tráfego, e índices podem ser necessários em produção.

## Pendências externas e limites

- O Supabase sinaliza proteção contra senhas vazadas desabilitada: verificar suporte no plano e ativar nas configurações de Auth.
- Testes com duas contas reais, OAuth/telefonia, entrega push real, pagamentos/escrow e KYC dependem de configuração/credenciais e ambientes de teste. Não há confirmação de transações reais.
- Não declarar a publicação concluída até confirmar o marcador em Cloudflare Pages e os testes do commit.
