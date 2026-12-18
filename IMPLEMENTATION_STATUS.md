# Estado da implementação

## Etapa 1 — Núcleo funcional

- Vite com dependências locais e interface em três painéis.
- Criação, abertura e edição de avaliações. Questões de escolha única, respostas múltiplas, verdadeiro/falso, discursivas e cálculo.
- Seleção, adição, exclusão e reordenação de itens. Histórico em memória e persistência local via IndexedDB.
- Prévia A4 em retrato ou paisagem, zoom, margens, quebra manual e paginação medida. Uma avaliação demonstrativa de Comandos Elétricos é incluída na primeira abertura.
- Pontuação em centésimos e aviso de divergência em relação à meta.
- Build Vite e cinco testes unitários passaram. O fluxo de criação e edição de questão, cálculo de 4,25 pontos, salvamento e restauração após recarregar foi verificado no navegador.

## Ferramentas da avaliação (15/12/2026)

- Exportação e importação em JSON com imagens e diagramas, aviso de backup pendente e exclusão de avaliações.
- PDF e impressão em A4 pelo navegador, com a orientação da avaliação.
- Interface para gabarito simples ou comentado, versões embaralhadas com gabarito único, distribuição de pontos em décimos ou centésimos e estatísticas.
- Onze testes unitários passaram. A interface ainda precisa ser conferida no navegador.

## Etapas 2 a 8 — Pendentes

- Banco de questões, taxonomias, pesquisa e filtros precisam de interface.
- Existem cinco configurações de modelo no código, composição A4 e renderização de blocos técnicos. Personalização, edição avançada, imagens, gráficos e validação visual automatizada ainda precisam ser concluídos.
- Alguns serviços de pontuação, importação simples de JSON, gabarito e embaralhamento já têm código e testes. Exportação PNG, arquivos ZIP, editor vetorial, adaptação e importação com revisão ainda estão pendentes.
- A suíte automatizada de ponta a ponta, os demais documentos demonstrativos e os critérios de aceitação globais ainda estão pendentes.
- O histórico vale para a sessão atual. O conteúdo salvo fica no perfil do navegador e na origem usada para acessar o aplicativo.