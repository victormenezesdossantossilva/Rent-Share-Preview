# Rent & Share

Frontend estático React-free servido como HTML pela aplicação Supabase original.

## Publicar no Cloudflare Pages
- Framework preset: None
- Build command: (vazio)
- Build output directory: .
- Root directory: /

O frontend usa o projeto Supabase existente:
- Auth: Supabase Auth
- API: /functions/v1/rent-share-api
- App original: /functions/v1/rent-share-app

Não configure service_role no navegador. A chave publishable já utilizada pelo frontend é pública por definição.

## Observações
Antes de abrir ao público, validar as políticas RLS, tabelas e RPCs no Supabase, e configurar os provedores OAuth/telefone se forem oferecidos na tela. O login por e-mail/senha é o fluxo padrão.

## Arquitetura Social Booking

A especificação técnica unificada e o status das implementações estão em [docs/SOCIAL_BOOKING_ARCHITECTURE.md](docs/SOCIAL_BOOKING_ARCHITECTURE.md).

## PRDs e integração de parceiros

- [Reputação orgânica dos SwapStay Clubs](docs/SWAPSTAY_CLUB_REPUTATION_PRD.md)
- [Taxonomia ampliada dos SwapStay Clubs](docs/SWAPSTAY_CLUB_TAXONOMY_PRD.md)
- [Busca e atribuição Travelpayouts](docs/TRAVELPAYOUTS_SOCIAL_BOOKING_ATTRIBUTION.md)
- [Luma — correção da suíte de qualidade](docs/LUMA_QUALITY_RUNBOOK.md)
