# SwapStay • Global Edition • 30/12/2026

## Continuidade
- Base GitHub main: 332c39df41fb721f3364dec819a9d0c2ca20a2f8 (PR 83, primeiro carregamento de Explorar). Backup de código: backup/global-20261230-332c39d. Trabalho: feature/global-20261230. Não sobrescrever main.
- Não havia SWAPSTAY_PROGRESS.md na base. Site estático, sem build React/Vite, módulos JS, CSS versionado, SW v73, Supabase Postgres/Auth/Storage/Edge. O checkout foi completado e conferido pela árvore Git. Backup de dados e restauração ainda sem confirmação.
- Retomar pela ponta da branch e pelo histórico Git. Fazer commits pequenos com testes. Não registrar segredos, dados pessoais ou detalhes operacionais de segurança no repositório público. Sem cobranças, testes destrutivos ou mudanças em produção sem validação.
- Base: node scripts/validate-inline-js.mjs e node scripts/validate-social-entry.mjs passaram. O HTML público conferiu com o arquivo da base. Nenhuma migração aplicada nesta missão.

## Matriz das 31 seções
1–5. Missão e negócio internacional, arquitetura, checkpoints/economia e prevenção de regressões: em curso. Conferir versão publicada e recuperação.
6–9. Design premium, marca original, recursos sociais e edição de perfil: revisar editor, foto, @ e textos PT/EN/ES. Validar feed, stories, moderação, chat e notificações.
10–12. Marketplace: categorias, espaço e modalidade, prazos por produto, titularidade, calendário, gestão e filtros por destino/intenção. Separar ofertas do catálogo.
13–14. Catálogo mundial: linha de base 611 registros, 603 marcados como catálogo, 558 sem capa. Verificar duplicidades, fotos/licenças e links. Expandir com fontes verificáveis. Sem simular preços ou disponibilidade.
15. Clubs: integrar grupos públicos à listagem, preservar privacidade e Meus Grupos, validar com duas contas.
16–17. Luma/CRM e Central do viajante: privacidade, uso móvel, parceiros, acessibilidade, preferências.
18–20. Segurança, exclusão definitiva, consentimento, LGPD/GDPR: análise inicial de políticas e permissões. Pendentes testes de isolamento, retenção e revisão jurídica.
21–22. Internacionalização (idiomas, moeda, localização, documentos), reputação, prevenção de fraudes e confiança: pendentes.
23–24. Desempenho, PWA, push, SEO e descoberta: medir e validar.
25–26. Autonomia e custos: preservar regras comerciais e planos atuais.
27–31. Testes, ordem de execução, aceite, entrega e visão global: pendentes. Bloquear produção enquanto houver risco alto ou fluxo essencial não validado. Documentar testes reais, pendências e link somente após confirmação.

## Retomada
Ler a última seção deste arquivo e consultar o histórico da branch. As contagens e as tarefas iniciais acima são a linha de base.

## Checkpoint 2 — grupos, perfil e inicialização
- Anterior 58069c5. Recuperados todos os 296 arquivos da base, conferidos por hash Git. HTML público idêntico à base no início da execução. Esse backup cobre código, não dados.
- app.js, secondary-screens.js, CSS e dicionários: grupos públicos paginados no diretório, busca, atualização com tela visível, filtro de privacidade e Meus Grupos. Editor com prévia, verificação de @, localização opcional, contador e ações fixas. Textos sociais próprios e resposta da Luma revisados.
- index.html, assets/vendor, _headers e sw.js: SDK original 2.121.0 MIT local com integridade SHA-384, política de objetos e enquadramento, cache v74. Nada publicado em produção.
- Testes locais: 32 cenários de navegador existentes com fixtures (falha do SDK agora simula também o arquivo local), mais 2 de grupos e perfil, em Chromium. 11 verificações de scripts, push, fluxo social, geografia, identidade, recuperação, troca e atualização do SW passaram. tests/global/groups.mjs com PGlite 0.3.14 passou usando a migração inicial de grupos, dois usuários fictícios e visitante. Não equivale a testar sessões reais.
- Inventário: 76 tabelas públicas com RLS habilitada. Bucket de verificação privado. Conferência de logs e restauração do banco ainda pendentes. Sem alteração remota de dados ou de schema. Próximo: catálogo, modalidades e fluxo de exclusão. Repetir suíte após alterações.

## Checkpoint 3 — hospedagens
- Anterior f699c9e. Proposta de migração 20261230041204_global_stay_offers.sql, ainda não aplicada. Nenhuma alteração em períodos, reservas e trocas de cotistas. Não alterar a projeção do banco antes de atualizar os clientes que ainda pedem endereço e coordenadas.
- stays.js, auth-screens, secondary-screens, CSS e traduções: 51 categorias administráveis PT/EN/ES, 5 tipos de espaço, aluguel, troca e ambos. Preço por noite, 8 moedas sem conversão automática, calendário, hóspedes, filtros, foto, declaração de autorização, edição e pausa. Oferta direta usa contato com anfitrião, sem simular reserva ou cobrança. Frontend mantém categorias anteriores na ausência da migração.
- tests/global/stays.mjs: migração local, isolamento da localização precisa, preços, filtros e mínimo de noites passaram. Chromium com dados simulados: criação de apartamento por uma noite em ambas as modalidades, editor, busca de grupos e fallback passaram. Sem negociação de pagamento, prova de titularidade ou sessão real verificada.
- Próximo: ativos reais licenciados, correções de catálogo, exclusão e testes de integração. Validar regras de identidade para anfitriões estrangeiros antes de liberar.

## Checkpoint 4 — catálogo e integridade de imagens
- Anterior 3fbf485. O arquivo inicial de produção conferiu byte a byte com o index da base. Checkout completo, 296 arquivos verificados pelo hash da árvore. O código de produção não foi atualizado por esta missão.
- Amostra completa dos 603 registros marcados como catálogo, 553 sem capa. De 310 URLs de imagens distintas, 291 decodificadas. De 146 páginas, 141 retornaram sucesso HTTP. Falhas persistentes após repetição não provam indisponibilidade definitiva. Pendente confirmar as licenças do acervo antigo e pesquisar os demais destinos.
- 20261230042016_verified_catalog_assets.sql testada duas vezes em cópia local dos campos públicos, sem duplicatas. Dez inclusões com atribuições em creditos.html, quatro capas recuperadas da própria galeria e limpeza pontual de links. Sem preço, ranking ou disponibilidade inventados. Conferir licenças em novas edições e validar compatibilidade das URLs relativas em todos os clientes.
- 36 cenários Chromium com dados simulados aprovados. Renderização progressiva de 24 cartões, imagem ilustrativa sinalizada na falta de foto. A arte evita cartões vazios, mas não atende à meta de fotografia real em todo o catálogo. O teste externo do proxy de imagens não obteve resolução DNS no navegador local.
- Próximo passo na branch de trabalho: fluxo de exclusão, testes de privacidade, revisão PWA e verificação das outras jornadas. Nenhuma operação de escrita no ambiente de produção.

## Checkpoint 5 — exclusão e isolamento
- Anterior eb2f515. Proposta 20261230041206_account_erasure_guard.sql, função erase-account e confirmação em Configurações nos três idiomas. Sem ativação no ambiente público. Exige e-mail confirmado, senha recente, sessão válida e confirmação expressa. Grupos sob gestão, pendências, credenciais sem senha e MFA exigem tratamento adicional.
- A migração altera chaves estrangeiras, mantém a conversa compartilhada, exige perfil ativo para upload e registra a fila de arquivos na mesma transação de remoção. A API só trabalha com o titular autenticado. Remoção posterior pelo Storage valida proprietário, pasta e bucket. Respostas parciais não indicam remoção concluída.
- tests/global/erasure.mjs passou em tabelas sintéticas no PGlite e com serviços simulados, incluindo revogação, tentativa de escolher outro alvo, retenção, falha de transação, conversa, isolamento de arquivos e upload depois da remoção. Dois testes Chromium de configurações passaram com dados fictícios.
- Próximo: ensaiar restauração e migrações em homologação descartável. Testar duas contas descartáveis de ponta a ponta, fluxos de moderação e retenção, objetos antigos, reprocessamento da fila, expiração de credenciais, cookies e caches. Não liberar antes de validar com o schema e os gatilhos completos. Avaliar procedimento de suporte, revisão jurídica e canais alternativos para casos bloqueados.

## Checkpoint 6 — privacidade, navegação e PWA
- Anterior cb0a1f2. Ajustes na Luma e CRM para reduzir os dados gravados em erros. Nenhuma preferência ou consentimento de visitante é transferido ao entrar. Métricas do navegador são opcionais e desligadas por padrão. A Central não envia destino, datas ou hóspedes no evento de clique. Adiado o script de parceiros até interação. Revisar isolamento de terceiros e política de consentimento antes da liberação.
- Minuta de privacidade alinhada ao comportamento proposto. Bloqueio de lançamento pelos dados legais ainda ausentes nos dois documentos. Validar políticas de retenção, empresas, encarregado e canais de contato. Sem inventar dados ou atestar conformidade.
- Atualizações de teclado, foco, movimento reduzido e contraste na Luma. A reputação indica a amostra recente de até 12 avaliações, separadas por papel. Sitemap, canonical, prévia social, cabeçalhos de áreas administrativas e restrições de cache do PWA. Teste de atualização cobre URLs com parâmetros, autenticação e respostas privadas.
- 37 cenários Chromium com serviços simulados passaram em 30,4 s. Corrigida a asserção do caminho do CSS versionado e incluída a navegação por teclado. Passaram 16 scripts locais (5 scripts JS da etapa C, 5 globais, 1 do worker, 2 validadores e 3 Python). Ambiente com Node 24, PGlite 0.3.14, Playwright 1.56.1 e Chromium de teste. Não confundir com auditoria hospedada ou testes completos de produção. Nenhum dispositivo físico ou push externo validado.
- Próximo passo: completar a proteção de leitura em publicações e objetos relacionados. O projeto conectado não tem branch de banco de homologação. Não criar recursos com cobrança nem alterar a base ativa. Validar o ciclo real de exclusão somente em cópia isolada.

### Retomada do checkpoint 6 em 30/12
- A árvore local do checkpoint 5 confere com os 321 arquivos versionados em cb0a1f2. A etapa 6 foi recuperada da cópia de trabalho. Base main e backup de código conferidos em 332c39d. A matriz acima resume os requisitos disponíveis. O texto integral das 31 seções não foi recuperado.
- Nova verificação local com Chromium 133, Playwright 1.56.1, Node 24 e PGlite. Os 37 cenários e os 16 scripts da etapa recuperada passaram. As conexões externas em tempo real e o proxy de fotos continuam sem validação por essa suíte.
- A preferência de métricas agora vale por conta e navegador. Só se cria o identificador de métricas após autorização e sessão correspondente. O servidor exige autenticação e ignora credenciais inválidas. Teste novo cobre troca de contas, revogação durante a consulta de sessão e sinal de privacidade. Passaram os quatro testes direcionados de navegador e o script de privacidade.
- Sem alteração da base ativa. O único projeto conectado é de produção, sem ramificação de homologação. Verificar tratamento de arquivos no Storage antes de excluir o titular, além dos critérios do checkpoint 5.

## Checkpoint 7 — visibilidade de publicações
- Checkpoint 6 confirmado em 51db413. Passaram 38 cenários Chromium e 16 scripts locais após a revisão do consentimento. Sem publicação na main.
- Proposta 20261230134253_scope_social_reads_to_visible_posts.sql e ajuste do push-dispatch. Preservar publicação pública e acesso do autor. Para outras audiências, adotar leitura exclusiva pelo autor até existir regra específica. Conferir a visibilidade na entrega das notificações. Não há nova opção de compartilhamento privado de fotos.
- tests/global/post-visibility.mjs passou no PGlite com papéis de visitante, autor e outro membro. Passou também com uma cópia local de 28 políticas do esquema conectado, sem linhas de usuários. Inclui leitura, tentativas de escrita, mídias, mudança de visibilidade, Clubs e gatilhos simulados. A primeira versão gerou recursão em UPDATE e foi substituída antes do commit. tests/etapa-c/delivery.mjs aprovado com casos de mudança de visibilidade e falha de consulta.
- Pendente homologar concorrência, gatilhos reais e entrega em aparelho. URLs públicas já emitidas continuam públicas. Exigir armazenamento privado antes de habilitar compartilhamento restrito de arquivos. Nenhuma migração ou função desta etapa foi aplicada remotamente.
- Próximo passo na branch: conferir isolamento na troca de contas, limpeza de dados locais e recuperação de exclusões interrompidas. Manter os bloqueios de publicação indicados acima.

## Checkpoint 8 — troca de conta e encerramento de sessão
- Anterior b6d6c3b. Versão 2026.12.30-global-v2 com cache v75. A restauração da tela confere o titular e a rota, descarta rascunhos sensíveis e limpa o estado da aba ao sair. Os planos da Central continuam separados por usuário.
- O botão de sair tenta desconectar a inscrição de push deste navegador e remove a associação correspondente no servidor. Falhas de rede não impedem a saída. Validar em dispositivos físicos com mais de uma conta antes de publicar.
- O histórico de atividade usado pelo Feed também respeita a autorização de métricas. Buscas livres e locais escritos em posts não são enviados por esse fluxo. O fluxo de publicar e as preferências preenchidas pelo próprio usuário foram preservados.
- Passaram 41 cenários no Chromium local com serviços simulados e 17 scripts locais, incluindo atualização do PWA, leitura de posts e saída. As sondagens externas de imagem e tempo real não foram confirmadas. Sem alteração de produção.
- Próximo passo: registrar o ensaio local de restauração e a recuperação do processamento de arquivos. Conta real, Storage gerenciado e entrega física continuam sem homologação.

## Checkpoint 9 — recuperação da exclusão de conta
- Anterior 197761e. Cloudflare Pages confirmou a prévia da branch e o GitHub confirmou a validação do JavaScript. A compilação paralela do Workers falhou, como já ocorria na base 332c39d. A confirmação de Pages não valida o Worker, as funções do Supabase nem os fluxos de produção.
- tests/global/erasure.mjs agora ensaia cópia e restauração de uma base fictícia em outra instância do PGlite e reaplica a migração. Passou com a base mínima e com metadados das 68 chaves estrangeiras diretas de conta e perfil do projeto. O ensaio reproduz colunas de vínculo e ações de remoção, não todas as restrições, gatilhos ou serviços gerenciados. Não foi gerado nem restaurado um backup real do Supabase.
- Recusa da exclusão, sessão expirada, e-mail não confirmado, interrupção do Storage, retomada de arquivos e isolamento da segunda conta foram exercitados. A fila permanece em caso de falha. A rotina administrativa em scripts/retry-erasure-files.mjs retoma um único item autorizado pelo banco, sem excluir contas. Recusa execução sem configuração deliberada e não foi executada em produção. Não há agendamento ativado.
- Resultado acumulado da versão de interface 197761e e do backend desta etapa: 41 testes Chromium com serviços simulados e 17 scripts locais aprovados. Os ensaios complementares de políticas e vínculos não entram nessa contagem. Nenhuma Edge Function ou migração foi enviada ao Supabase.
- Próximo passo: homologar conta com arquivos próprios, conta sem arquivos e ouvinte de push em ambiente descartável. Validar o comportamento de propriedade do Storage antes de revogar credenciais e o atendimento para impedimentos. Separadamente, investigar a compilação Workers, concluir fotos e licenças do catálogo, preencher os dados oficiais dos documentos, testar aparelhos reais e validar todos os critérios de lançamento. Não promover a prévia para produção até resolver os bloqueios.

## Checkpoint 10 — prévia e validação de infraestrutura
- Anterior 027875d. GitHub e Pages aprovaram a prévia 5e6f0eed. No navegador publicado, como visitante, abriram a página inicial, Explorar, a busca de Gramado com 23 resultados do catálogo, a ficha do Bella Gramado, a busca de grupos públicos e a Luma. Escape fechou o painel e devolveu o foco ao botão.
- Os logs das duas integrações Workers na branch mostraram que o comando de prévia exigia a seção de configuração correspondente. Incluída no wrangler.toml, sem mexer nos recursos ou na configuração de produção. TOML e validação do frontend passaram localmente.
- Conferir os checks individuais no GitHub do commit deste arquivo e a prévia do Pages. A prévia usa o Supabase já conectado. Somente leitura para a avaliação pública. Manter os demais bloqueios do checkpoint 9.

## Checkpoint 11 — validação local de continuidade
- Anterior e32c62b. Capas e menu ficam para o próximo checkpoint. Pages, as duas compilações Workers e a validação JS passaram na base e32c62b. A cópia de trabalho confere com a árvore GitHub. O escopo recuperado vem da matriz acima, sem confirmação do texto integral das 31 seções.
- O ensaio restaurado do PGlite liga o handler HTTP de exclusão às funções da migração. Passaram a conta sem mídia, a conta com mídia e limpeza interrompida, a recuperação da fila e a preservação de outra conta com reserva confirmada. Identidade, autenticação e Storage são simulados. A restrição de propriedade do serviço gerenciado segue pendente de homologação.
- A suíte de navegador aceita SWAPSTAY_OFFLINE_QA=1 com SWAPSTAY_BASE_URL no loopback. No ensaio inicial, 40 cenários passaram e 1 diagnóstico externo foi omitido. Passaram 17 scripts locais. Após os ajustes de idioma, dois cenários confirmaram o carregamento de dicionários e a troca de idioma no editor sem mudar a categoria escolhida. O navegador recebeu uma mensagem sintética no service worker atualizado em três execuções, com exibição do sistema operacional simulada.
- Para liberar em produção ainda faltam homologação do Supabase separado com restauração, titularidade e identidade internacional, aparelhos reais, dados empresariais e revisão dos documentos, fotos e direitos de uso do restante do catálogo. Nenhum serviço de produção foi modificado. Retomar pela próxima ponta da branch.

## Checkpoint 12 — fotos e cabeçalho da página inicial
- Anterior ba1f598. Os quatro checks passaram na versão anterior. Cliente global-v3 e cache do service worker v76. O cabeçalho usa o estilo crítico desde a primeira tela. A Luma fica fora dos controles do convite na posição padrão. Verificados larguras de 320, 390, 768, 1024 e 1366 pixels, acesso à conta, fechamento e navegação para Explorar.
- O diretório reconhece os dez registros com crédito do acervo local, serve as fotos na origem da prévia e mostra fichas informativas antes da migração. Não cria anúncios, semanas ou inventário. O teste de importação simulada preserva a ficha real e seu crédito. A seleção usa capa e galeria da mesma hospedagem, tenta alternativas sem repetir endereços e mantém a sinalização quando não há imagem. Fotos ausentes no restante do acervo e direitos de reprodução continuam pendentes.
- Escopo dos testes desta etapa limitado a loopback, serviços simulados e dados fictícios. Validados os dez JPEGs e os vínculos com os créditos da migração. Não houve consulta de teste ao site ou banco real. Publicação somente na prévia da branch de trabalho. Pendências de liberação conforme checkpoint 11.
- Na rodada completa passaram 17 scripts e 43 cenários do navegador. O diagnóstico de rede externa foi omitido. Passou ainda o novo cenário separado de importação, totalizando 44 cenários locais distintos aprovados. A repetição do teste de menu com o botão de fechar e o link de Explorar também passou. Próxima etapa, somente leitura do código deste checkpoint. Qualquer edição posterior depende de nova autorização.
