# Editor de provas

Cada alteração registra a data, o horário local de São Paulo (HH:mm:ss), os arquivos de entrada e de saída e um resumo. Os caminhos são relativos à pasta do editor, salvo quando indicada uma origem externa. O travessão indica informação indisponível. Horários históricos disponíveis apenas até o minuto foram preservados nessa precisão.

| Data | Horário | Arquivos de entrada | Arquivos de saída | Resumo da alteração |
| --- | --- | --- | --- | --- |
| — | — | Especificação inicial anexada | `index.html`, `package.json` e módulos iniciais em `src/` | Criada a base do projeto com modelos, serviços, renderização e persistência local. [Prompt 1](#prompt-1). |
| — | — | Especificação revisada anexada e código existente | `src/`, `tests/core.test.js`, `README.md`, `IMPLEMENTATION_STATUS.md` | Revisados os arquivos existentes e concluído o núcleo funcional da Etapa 1, com edição, pontuação, prévia A4 e salvamento via IndexedDB. [Prompt 2](#prompt-2). |
| — | — | Imagem de referência e `src/render.js` | `src/render.js`, `src/styles.css`, `src/assets/brasao-arnulpho-mattos.png` | Aplicado o cabeçalho em tabela com brasão, identificação da escola, título, valor, nota, disciplina, professor, nome, turma e data. [Prompt 3](#prompt-3). |
| — | — | `src/main.js` | `src/main.js` | O valor do cabeçalho passou a atualizar e salvar durante a edição. O total da barra continua representando a soma dos pontos das questões. [Prompt 4](#prompt-4). |
| — | — | `src/main.js`, `README.md` | `src/main.js`, `README.md` | Removidos os botões dos painéis de avaliação e de questão. Os campos válidos passaram a salvar automaticamente. [Prompt 5](#prompt-5). |
| — | — | `src/main.js`, `src/render.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/styles.css` | Clicar no cabeçalho abre Dados da avaliação e coloca o foco no campo correspondente. [Prompt 6](#prompt-6). |
| — | — | `src/main.js`, `src/render.js`, `src/styles.css` | `src/image-import.js`, `src/main.js`, `src/render.js`, `src/styles.css` | Adicionada a substituição da imagem por arrastar e soltar um arquivo sobre o brasão. [Prompt 7](#prompt-7). |
| — | — | `src/main.js`, `src/render.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/styles.css` | Adicionado o controle de largura em milímetros, com proporções preservadas. [Prompt 8](#prompt-8). |
| — | — | `Avaliação Final de Comandos Elétricos.png` | `public/examples/avaliacao-final-comandos-eletricos.json`, `src/main.js` e avaliação no IndexedDB | Importada a prova com 12 questões editáveis, 100 pontos e 9 figuras. A alternativa C da questão 8 ficou sinalizada como ilegível. Corrigido um erro que ocultava páginas alternadas na prévia. [Prompt 9](#prompt-9). |
| — | — | `src/render.js`, `src/styles.css` | `src/render.js`, `src/styles.css` | Alinhados Nome e Data no topo e adicionada a linha de preenchimento abaixo de Data. [Prompt 10](#prompt-10). |
| — | — | `src/styles.css` | `src/styles.css` | Alinhada a célula Turma com Nome e Data. [Prompt 11](#prompt-11). |
| — | — | `src/main.js`, `src/render.js` | `src/main.js`, `src/render.js` | Adicionados os controles de colunas da folha e de largura por bloco. [Prompt 12](#prompt-12). |
| — | — | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | Adicionada a inclusão de imagens nas questões, com edição de descrição, largura e remoção. [Prompt 13](#prompt-13). |
| — | — | `src/styles.css` | `src/styles.css` | Separada a rolagem da folha e dos painéis laterais em tela larga. [Prompt 14](#prompt-14). |
| — | — | `src/render.js`, `src/styles.css`, `package.json` | `src/render.js`, `src/styles.css`, `package.json`, `pnpm-lock.yaml` | Aplicadas justificação e hifenização em português aos enunciados e subitens. [Prompt 15](#prompt-15). |
| — | — | `src/render.js` | `src/render.js` | Padronizado o rótulo **Questão N.** em negrito, com a pontuação antes dele. [Prompt 16](#prompt-16). |
| — | — | `src/models.js`, `src/render.js` | `src/models.js`, `src/render.js` | A pontuação exibida nas questões e nos subitens passou a usar uma casa decimal. [Prompt 17](#prompt-17). |
| — | — | `src/styles.css` | `src/styles.css` | Reduzida pela metade a margem entre questões consecutivas. [Prompt 18](#prompt-18). |
| — | — | Código existente do editor | Projeto em `2027/Editor de provas` | Confirmada a nova localização em `2027/Editor de provas`. [Prompt 19](#prompt-19). |
| 15/12/2026 | — | Histórico do chat e `IMPLEMENTATION_STATUS.md` | `log.md` | Criação do registro com os pedidos e as atualizações do editor. [Prompt 20](#prompt-20). |
| 15/12/2026 | 08:49 | `log.md` | `log.md` | Inclusão de data e horário no registro. [Prompt 21](#prompt-21). |
| 15/12/2026 | 08:50:57 | `log.md` e modelo externo `2026/Conselho de Classe/log.md` | `log.md` | Reorganização do histórico conforme o modelo do Conselho de Classe. [Prompt 22](#prompt-22). |
| 15/12/2026 | 09:03:32 | `src/main.js`, `src/services.js`, `src/styles.css`, `tests/core.test.js`, `README.md`, `IMPLEMENTATION_STATUS.md` | `src/main.js`, `src/services.js`, `src/styles.css`, `src/transfer.js`, `tests/tools.test.js`, `README.md`, `IMPLEMENTATION_STATUS.md` | Adicionados Importar e Exportar em JSON com aviso de backup pendente, PDF/Impressão em A4, gabarito simples ou comentado, versões embaralhadas com gabarito único, distribuição de pontos em décimos com opção de manter a pontuação, estatísticas e exclusão de avaliações. Corrigido o erro que impedia o gabarito comentado. [Prompt 23](#prompt-23) e [Prompt 24](#prompt-24). |
| 15/12/2026 | 09:05:17 | — | `Abrir editor.bat` | Criado o atalho que instala o que faltar, inicia o editor sempre na porta 5173 e abre o navegador. Se o editor já estiver rodando, apenas abre o navegador. [Prompt 25](#prompt-25) e [Prompt 26](#prompt-26). |
| 15/12/2026 | 09:06:40 | `Abrir editor.bat` e captura de tela do erro | `Abrir editor.bat` | O atalho passou a procurar o Node.js nas pastas de instalação, oferecer a instalação do Node.js LTS pelo winget e iniciar o Vite direto pelo Node, sem exigir o pnpm quando as dependências já existem. [Prompt 27](#prompt-27). |
| 15/12/2026 | 09:19:39 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | Melhorado o arrastar para reordenar: etiqueta compacta junto ao cursor, item de origem esmaecido, linha de inserção antes ou depois do alvo na folha e na barra lateral, rolagem automática perto das bordas e destaque do item na nova posição. [Prompt 28](#prompt-28). |
| 15/12/2026 | 09:26:55 | Imagem de referência do cabeçalho, `src/render.js`, `src/styles.css` | `src/header.js`, `src/util.js`, `src/render.js`, `src/styles.css` | Cabeçalho refeito no novo formato, com moldura azul, cantoneiras, caixa inclinada do título, faixas diagonais e caixas de Valor e Nota desenhadas em SVG e CSS. A linha de Data deixou de ter o ano fixo de 2026. [Prompt 29](#prompt-29). |
| 15/12/2026 | 09:28:43 | `src/styles.css` | `src/styles.css` | As linhas Disciplina, Professor e Nome/Turma/Data do cabeçalho passaram a ter a mesma altura (9 mm), com o texto centralizado na vertical. Um texto longo ainda aumenta a linha para não ser cortado. [Prompt 30](#prompt-30). |
| 15/12/2026 | 09:32:10 | Imagem de referência do menu Margens do Word, `src/main.js`, `src/render.js`, `src/styles.css` | `src/margins.js`, `src/main.js`, `src/render.js`, `src/styles.css`, `tests/margins.test.js` | Adicionado o menu Margens com Padrão do modelo, Normal, Estreita, Moderada, Larga, Espelhada, Última configuração personalizada e Margens personalizadas, com miniaturas vetoriais e valores em centímetros. As margens são salvas por avaliação, e as espelhadas alternam interna e externa nas páginas pares. O botão de guias de margem passou para dentro do menu. [Prompt 31](#prompt-31). |
| 15/12/2026 | 09:36:44 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | Adicionado um botão × em cada item da lista lateral para excluir a questão ou o bloco, com pedido de confirmação. O botão aparece ao passar o mouse e no item selecionado, e a exclusão pode ser desfeita. [Prompt 32](#prompt-32). |
| 15/12/2026 | 09:39:42 | `src/main.js`, `src/icons.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/icons.js`, `src/styles.css`, `README.md` | Criada a Lixeira. O × da lista lateral e o botão das propriedades passaram a enviar questões e blocos para a lixeira, com confirmação. Na Lixeira é possível restaurar o item na avaliação e posição de origem, excluí-lo definitivamente ou esvaziar a lixeira. [Prompt 33](#prompt-33). |
| 15/12/2026 | 09:42:56 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | Na Lixeira, clicar em um item abre a questão inteira como aparece na folha, com enunciado, imagens, alternativas e linhas de resposta, além da resposta correta, da resolução e dos critérios. Clicar de novo fecha. [Prompt 34](#prompt-34). |
| 15/12/2026 | 09:47:01 | `src/render.js` | `src/render.js` | O rodapé passou a mostrar "Página X de Y", com o total preenchido em todas as folhas ao fim da paginação. [Prompt 35](#prompt-35). |
| 15/12/2026 | 09:54:19 | `src/main.js`, `src/render.js`, `src/models.js`, `src/styles.css`, `README.md` | `src/organize.js`, `src/main.js`, `src/render.js`, `src/models.js`, `src/styles.css`, `tests/organize.test.js`, `README.md` | Adicionada a ferramenta Organizar para economizar espaço: mede cada questão, escolhe por página o conjunto que melhor preenche a folha e aplica a nova ordem só se não aumentar o número de páginas. Criado o bloco Rascunho quadriculado, que ocupa o espaço restante da página e pode ser colocado automaticamente no final. Em um exemplo de 12 questões, a prova passou de 6 para 5 páginas. [Prompt 36](#prompt-36). |
| 15/12/2026 | 09:59:41 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | As bordas dos painéis laterais passaram a ser arrastáveis para ajustar a largura (esquerda de 150 a 420 px, propriedades de 240 a 560 px). A largura fica salva no navegador, o duplo clique volta ao padrão e as setas do teclado também ajustam. [Prompt 37](#prompt-37). |
| 15/12/2026 | 10:05:46 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | Criado o editor ampliado de questão em tela cheia, com os campos à esquerda e a prévia da questão em tamanho real à direita, atualizada ao digitar. Ele abre ao adicionar uma questão, com duplo clique numa questão na folha ou na lista, ou pelo botão das propriedades. Esc ou Ctrl+Enter concluem, e uma questão nova pode ser descartada. [Prompt 38](#prompt-38). |
| 15/12/2026 | 10:56:30 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | O editor de questão virou uma janela flutuante, que pode ser arrastada pela barra de título e redimensionada pelo canto. Posição e tamanho ficam salvos. Com a janela aberta, o documento continua visível e editável: a folha encosta à esquerda, o painel de propriedades se recolhe e clicar em outra questão da folha troca a questão do editor. Em janelas estreitas, a prévia vai para baixo dos campos. [Prompt 39](#prompt-39). |
| 15/12/2026 | 11:01:40 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | O campo Linhas de resposta deixou de aparecer em questões de múltipla escolha, múltiplas respostas e verdadeiro ou falso. A área "Como fica na folha" saiu da janela do editor, que ficou só com os campos e mais estreita; a questão é acompanhada na própria folha. [Prompt 40](#prompt-40). |
| 15/12/2026 | 11:07:39 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | Adicionada a barra de formatação (negrito, itálico, sublinhado, subscrito, sobrescrito, fórmula e painel de símbolos), que age no campo com o cursor e aceita Ctrl+B, Ctrl+I e Ctrl+U. O enunciado passou a ser montado em blocos de texto, imagem, tabela e fórmula, que podem ser adicionados, movidos e removidos. Imagens podem ser coladas com Ctrl+V ou arrastadas para o editor e entram depois do bloco com o cursor. [Prompt 41](#prompt-41). |
| 15/12/2026 | 11:15:21 | `src/main.js` | `src/main.js` | Na edição de questão, os campos Largura da questão e Tipo de questão passaram a ficar lado a lado, com as opções de largura resumidas para Automática, Uma coluna e Largura inteira. [Prompt 42](#prompt-42). |
| 15/12/2026 | 11:18:48 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | O painel de propriedades deixou de mostrar os campos da questão. Com uma questão selecionada, ele mostra um resumo (tipo, pontos, início do enunciado e avisos de resposta não marcada, alternativas em branco ou enunciado vazio), o botão Editar questão e os botões Subir, Descer e Lixeira. A edição fica só na janela do editor. [Prompt 43](#prompt-43). |
| 15/12/2026 | 11:33:54 | `src/main.js`, `src/styles.css`, `README.md` | `src/richtext.js`, `src/main.js`, `src/styles.css`, `README.md` | Os textos do enunciado, as alternativas, a resolução e os subitens passaram a ser editados em campos que mostram a formatação (negrito, itálico, sublinhado, subscrito e sobrescrito) em vez das marcações. Os botões da barra ficam destacados conforme a seleção, o texto colado do Word mantém só a formatação suportada e as questões antigas com marcações passam a aparecer formatadas. [Prompt 44](#prompt-44). |
| 15/12/2026 | 11:40:46 | `src/main.js`, `src/render.js`, `src/organize.js`, `src/transfer.js`, `src/styles.css`, testes, `README.md` | `src/main.js`, `src/render.js`, `src/organize.js`, `src/transfer.js`, `src/styles.css`, `tests/organize.test.js`, `tests/tools.test.js`, `README.md` | Adicionadas categorias (disciplinas) por avaliação, com nome e cor, cadastradas em Dados da avaliação ou no editor de questão. Cada questão mostra uma bolinha com a cor da categoria ao lado do texto e na lista lateral, e a primeira página traz uma legenda opcional. Organizar para economizar espaço passou a agrupar e organizar as questões dentro de cada categoria, sem misturar categorias, e as versões A/B embaralham só dentro de cada categoria. As estatísticas ganharam uma tabela por categoria. [Prompt 45](#prompt-45). |
| 15/12/2026 | 11:45:42 | `src/render.js`, `src/main.js`, `README.md` | `src/render.js`, `src/main.js`, `README.md` | O bloco de Rascunho passou a poder ocupar só uma coluna, em folhas com 2 ou 3 colunas: com Largura do bloco em "Uma coluna", ele preenche o resto da coluna até o rodapé e, se não couber, passa para a coluna seguinte. Adicionada a opção "Rascunho (uma coluna)" em Adicionar bloco e uma explicação nas propriedades do bloco. [Prompt 46](#prompt-46). |
| 15/12/2026 | 11:47:43 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | O painel de propriedades da questão passou a permitir trocar a categoria e editar o gabarito: alternativa correta nas objetivas e resposta esperada nas discursivas e de cálculo. Ao passar o mouse sobre uma questão, na folha ou na lista lateral, aparece um balão com o gabarito, a resolução e os critérios, e a alternativa correta fica destacada na folha; nada disso sai na impressão. [Prompt 47](#prompt-47). |
| 15/12/2026 | 11:49:11 | `src/main.js`, `README.md` | `src/main.js`, `README.md` | Nas questões objetivas, passar o mouse só destaca a alternativa correta na folha, sem o balão. O balão ficou apenas nas discursivas e de cálculo, que não têm alternativa para destacar. [Prompt 48](#prompt-48). |
| 15/12/2026 | 11:52:23 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | Clicar na letra de uma alternativa na folha passou a perguntar se deve trocar o gabarito da questão; nas de múltiplas respostas, a pergunta é se deve marcar ou desmarcar a alternativa. Ao passar o mouse, o quadradinho da letra fica azul e o cursor indica que é clicável. [Prompt 49](#prompt-49). |
| 15/12/2026 | 11:58:50 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | No painel de propriedades, o gabarito passou a mostrar só as letras das alternativas (o texto aparece ao passar o mouse). Adicionado o botão Embaralhar alternativas no painel e no editor de questão: sorteia uma nova ordem, mantém alternativas travadas no lugar e o gabarito acompanha a alternativa correta. [Prompt 50](#prompt-50). |
| 15/12/2026 | 13:30:12 | `src/render.js`, `src/styles.css` | `src/render.js`, `src/styles.css` | A alternativa correta passou a aparecer em negrito na folha durante a edição. Na pré-visualização, na impressão e no PDF o negrito some. A paginação considera o negrito, para as quebras de página serem iguais em todos os modos. [Prompt 51](#prompt-51). |
| 15/12/2026 | 13:34:23 | `src/main.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/styles.css`, `README.md` | A alternativa correta passou a ter destaque verde permanente na folha durante a edição (some na pré-visualização, na impressão e no PDF). Removidos a troca de gabarito ao clicar na letra e os efeitos de passar o mouse nas alternativas e nas questões objetivas; o balão continua só nas discursivas. [Prompt 52](#prompt-52). |
| 15/12/2026 | 13:35:33 | `src/styles.css` | `src/styles.css` | Removido o contorno tracejado azul-claro que aparecia ao passar o mouse sobre uma questão na folha. O contorno da questão selecionada continua. [Prompt 53](#prompt-53). |
| 15/12/2026 | 13:37:30 | `src/styles.css` | `src/styles.css` | Removido o fundo colorido da alternativa correta na folha. Durante a edição, ela continua marcada pela letra verde e pelo texto em negrito. [Prompt 54](#prompt-54). |
| 15/12/2026 | 13:40:03 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | O menu Adicionar ao documento foi organizado em grupos: Questões, Textos, Espaços para o aluno e Página, cada um com título e ícone próprio. [Prompt 55](#prompt-55). |
| 15/12/2026 | 13:47:18 | `src/main.js` | `src/main.js` | Novos blocos e questões passaram a herdar a largura do item anterior (ignorando quebras de página; o Rascunho de uma coluna mantém a sua). O painel de propriedades da questão ganhou o campo Largura, abaixo de Categoria. [Prompt 56](#prompt-56). |
| 15/12/2026 | 13:48:59 | `src/main.js` | `src/main.js` | No painel de propriedades da questão, Largura passou para cima de Categoria e o enunciado deixou de ser mostrado. [Prompt 57](#prompt-57). |
| 15/12/2026 | 13:52:37 | `src/main.js`, `src/render.js`, `README.md` | `src/main.js`, `src/render.js`, `README.md` | O painel de propriedades da questão ganhou Pontuação (com Manter ao distribuir pontos), Manter a questão inteira na mesma página, Linhas de resposta (discursivas e cálculo) e Alternativas em 1, 2 ou 4 colunas ou automática. A opção de colunas das alternativas também foi para o editor de questão; no modo automático, respostas curtas ficam em 4 colunas, médias em 2 e longas em 1. [Prompt 58](#prompt-58). |
| 15/12/2026 | 13:56:52 | `src/main.js`, `src/models.js` | `src/main.js`, `src/models.js` | Adicionadas explicações ao passar o mouse em "Manter esta pontuação ao distribuir pontos" e em "Manter a questão inteira na mesma página". O padrão de "Manter a questão inteira" passou a ser desligado nas questões novas, e foi desligado uma única vez nas questões já existentes, que tinham a opção ligada por padrão. [Prompts 59 e 60](#prompt-59). |
| 15/12/2026 | 13:58:07 | `src/main.js`, `src/models.js` | `src/main.js`, `src/models.js` | O padrão de "Manter a questão inteira na mesma página" voltou a ser ativado nas questões novas, e a opção foi religada uma única vez em todas as questões existentes. A escolha feita à mão depois disso fica salva. [Prompt 61](#prompt-61). |
| 15/12/2026 | 14:06:42 | `src/styles.css` | `src/styles.css` | Quando uma caixa de destaque vem logo antes de uma questão, o espaço entre as duas caiu de cerca de 8 mm para cerca de 2 mm, deixando o texto de apoio junto do enunciado. [Prompts 62 e 63](#prompt-62). |
| 15/12/2026 | 14:09:26 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css` | As propriedades dos blocos Caixa de destaque, Texto, Título e Subtítulo passaram a ter a barra de formatação e o campo que mostra a formatação, como no editor de questão. Título e Subtítulo ficam em uma linha; na folha, Texto e Caixa de destaque respeitam as quebras de linha. A barra foi compactada para caber numa linha no painel. [Prompt 64](#prompt-64). |
| 15/12/2026 | 14:15:10 | `src/main.js`, `src/render.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/styles.css` | As propriedades da Caixa de destaque e do bloco Texto ganharam a seção Parágrafo, com alinhamento à esquerda, centralizado, à direita ou justificado e a opção de hifenização automática em português. [Prompt 65](#prompt-65). |
| 15/12/2026 | 14:19:48 | `src/main.js`, `src/render.js` | `src/main.js`, `src/render.js` | A hifenização automática passou a vir ativada por padrão na Caixa de destaque e no Texto, inclusive nos blocos existentes. As propriedades da questão ganharam a seção Parágrafo, com alinhamento do enunciado (padrão justificado) e hifenização (padrão ativada), mantendo o visual atual das questões. [Prompt 66](#prompt-66). |
| 15/12/2026 | 14:22:18 | `src/main.js`, `src/icons.js`, `src/styles.css`, `README.md` | `src/main.js`, `src/icons.js`, `src/styles.css`, `README.md` | Na janela Avaliações salvas, cada avaliação ganhou um botão de renomear (lápis). O nome do arquivo fica separado do título impresso no cabeçalho e é usado como nome sugerido ao exportar o JSON e ao salvar o PDF. Enter salva e Esc cancela. [Prompt 67](#prompt-67). |
| 15/12/2026 | 14:23:44 | `src/main.js` | `src/main.js` | A seção Parágrafo da questão (alinhamento e hifenização do enunciado) saiu do painel de propriedades e foi para o editor de questão, logo abaixo do Enunciado. [Prompt 68](#prompt-68). |
| 15/12/2026 | 14:29:35 | `src/render.js`, `src/main.js`, `src/models.js`, `src/styles.css`, `README.md` | `src/render.js`, `src/main.js`, `src/models.js`, `src/styles.css`, `README.md` | Adicionada a Capa com cartão-resposta, em Ferramentas e em Adicionar → Página. Ela é inserida no início da prova, seguida de quebra de página, e mostra instruções editáveis, exemplo de marcação e uma linha de bolinhas por questão objetiva, na numeração da prova (V/F no verdadeiro ou falso, aviso nas de múltiplas respostas e bolinha da categoria). As discursivas são listadas à parte. O cartão se atualiza sozinho quando as questões mudam. [Prompt 69](#prompt-69). |
| 15/12/2026 | 14:33:16 | Imagem de referência de um simulado, `src/render.js`, `src/styles.css` | `src/render.js`, `src/styles.css` | O cartão-resposta foi refeito com base no modelo enviado: instruções em tópicos (uma por linha), campo Acertos ___ de N, letras em cima e embaixo de cada coluna com bolinhas vazias, quadrados pretos nos cantos da grade para leitura óptica, rótulos Q.1, Q.2… e a seção Preenchimento do cartão com exemplos de marcação certa e errada e o aviso de anulação. [Prompt 70](#prompt-70). |
| 15/12/2026 | 14:37:10 | `src/render.js`, `src/styles.css` | `src/render.js`, `src/styles.css` | No cartão-resposta, os espaços de marcação passaram a ser círculos e as questões foram divididas em mais colunas (cerca de 7 por coluna, até o que cabe na largura útil da folha), alinhadas pelo topo. [Prompt 71](#prompt-71). |
| 15/12/2026 | 14:38:51 | `src/util.js`, `src/render.js`, `src/services.js`, `src/main.js` | `src/util.js`, `src/render.js`, `src/services.js`, `src/main.js` | Quando a avaliação tem 10 questões ou mais, os números passam a ter dois dígitos (01, 02… 10) na folha, no cartão-resposta, na lista lateral, no editor, no painel de propriedades e no gabarito gerado. [Prompt 72](#prompt-72). |
| 15/12/2026 | 14:41:51 | `src/render.js`, `src/main.js` | `src/render.js`, `src/main.js` | As propriedades do cartão-resposta ganharam o campo Colunas do cartão (Automático ou de 1 a 5). O painel informa quantas colunas cabem na largura útil da folha conforme o número de alternativas, e o cartão nunca passa desse limite. O cálculo deixou de reservar espaço para a marcação +1 quando não há questões de múltiplas respostas. [Prompt 73](#prompt-73). |
| 15/12/2026 | 14:51:51 | `src/render.js` | `src/render.js` | A página da capa com cartão-resposta deixou de ter número e de entrar no total: a numeração "Página X de Y" começa na primeira página de questões. [Prompt 74](#prompt-74). |
| 15/12/2026 | 14:53:46 | `src/header.js`, `src/render.js`, `src/main.js` | `src/header.js`, `src/render.js`, `src/main.js` | Dados da avaliação ganhou as opções Mostrar disciplina (cabeçalho e rodapé) e Mostrar professor(a) (cabeçalho), ligadas por padrão. Ao desligar, a linha some do cabeçalho e o campo correspondente fica desativado. [Prompt 75](#prompt-75). |
| 15/12/2026 | 15:28:55 | `src/main.js`, `src/state.js`, `src/database.js`, `src/icons.js`, `src/styles.css` | `src/sync.js`, `src/cloud.js`, `src/cloud-config.js`, `tests/sync.test.js`, `supabase.sql`, `vite.config.js`, `publicar-github-pages.yml` (vai para `.github/workflows/` pelo site do GitHub), `PUBLICAR ONLINE.md`, `.gitignore`, `README.md`, `src/main.js`, `src/state.js`, `src/database.js`, `src/icons.js`, `src/styles.css` | Uso online compartilhado. As avaliações sincronizam com o Supabase, com login por e-mail e senha e lista de editores protegida por RLS. A sincronização junta alterações questão por questão, funciona sem internet e avisa quando outra pessoa está editando. O site é publicado no GitHub Pages por GitHub Actions. Testado com servidor simulado, dois navegadores e o SQL em Postgres local. [Prompt 76](#prompt-76). |
| 15/12/2026 | 16:21:20 | `src/cloud.js`, `src/cloud-config.js` | `src/cloud.js`, `src/cloud-config.js` | O login dava "tabela não encontrada" porque a url do Supabase foi colada com `/rest/v1/` no final. Corrigido o `cloud-config.js`, e o editor passou a aceitar o endereço com ou sem esse final. Endereço errado agora mostra uma mensagem própria. [Prompt 77](#prompt-77). |
| 17/12/2026 | 11:54:03 | `src/main.js`, `src/render.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/styles.css`, `README.md` | Edição direta na folha: dois cliques no texto de uma questão ou de um bloco de texto deixam enunciado, alternativas e subitens editáveis no lugar, com o cursor no ponto clicado. Enter cria alternativa, Backspace em alternativa vazia a remove, Esc ou clique fora concluem. Nova faixa de ferramentas acima do documento, como no Word, com os grupos Fonte, Parágrafo, Questão e Edição. O duplo clique passou a ser detectado no mousedown e o clique simples só destaca, sem recompor a folha. A sincronização online pausa enquanto se digita. [Prompt 78](#prompt-78). |
| 17/12/2026 | 11:58:21 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | O seletor de tamanho da faixa mostra o tamanho real da letra no ponto do cursor (ex.: "Auto (11 pt)"), atualizado enquanto o cursor anda; tamanhos fora da lista também aparecem. A dica da faixa só aparece em telas largas, para a faixa caber sem rolagem. [Prompt 79](#prompt-79). |
| 17/12/2026 | 12:09:36 | `src/main.js`, `src/render.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/styles.css`, `README.md` | Editor completo removido (os pontos que o abriam passam a editar na folha) e sem as dicas "Dê dois cliques…". O que só existia nele foi para a faixa: grupo Inserir (texto, imagem, tabela, fórmula), tipo da questão, embaralhar e linhas de resposta no grupo Questão. Bloco do enunciado clicado (imagem/tabela/fórmula) ganha grupo próprio (largura e descrição, Editar tabela, LaTeX, subir, descer e remover). Subitem com cursor mostra pontos e linhas. Resolução do professor no painel para todas as questões, e colar imagem no texto da folha. Faixa com altura fixa para o duplo clique não errar o alvo. [Prompt 80](#prompt-80). |
| 17/12/2026 | 17:07:13 | `src/main.js`, `src/render.js`, `src/styles.css`, `src/cloud.js`, `src/icons.js`, `supabase.sql` | `src/paste.js`, `src/check.js`, `src/docx.js`, `tests/paste-check.test.js`, `tests/docx.test.js`, `src/main.js`, `src/styles.css`, `src/cloud.js`, `src/icons.js`, `supabase.sql`, `README.md`, `PUBLICAR ONLINE.md` | Melhorias de uso: (1) atalhos Ctrl+S, Ctrl+Z/Y, Ctrl+D, Alt+↑/↓, Delete, Enter, Ctrl+F/H, Esc; (2) páginas recompostas durante a digitação, sem perder o cursor; (3) menu do botão direito; (4) arrastar imagem do computador para a questão; (5) alça para redimensionar imagem; (6) tabela editável nas células, com inserir e excluir linha e coluna; (7) prévia ao vivo da fórmula e botões de estruturas e símbolos LaTeX; (8) colar questões de texto, com reconhecimento de numeração, alternativas, pontos e gabarito, também ao colar no enunciado; (9) localizar e substituir; (11) verificar prova, com aviso antes de imprimir; (13) presença online (tabela presence); (14) comentários nas questões; (15) histórico de versões local e online (tabela workspace_history, via trigger); (16) exportar para Word (.docx) sem bibliotecas. SQL validado em Postgres local; 34 testes; testes de interface com um e dois navegadores. [Prompt 81](#prompt-81). |
| 17/12/2026 | 18:53:40 | `Abrir editor.bat` (erro: Cannot find module node_modules\vite\bin\vite.js) | `Abrir editor.bat` | Em outro computador, a node_modules sincronizada pelo Dropbox vinha incompleta (o pnpm usa atalhos que o Dropbox não copia) e o pnpm dizia "Already up to date". Agora o atalho apaga a node_modules incompleta e reinstala, confere se o vite existe e marca a node_modules para o Dropbox ignorar (com.dropbox.ignored), para cada computador manter a sua. [Prompt 82](#prompt-82). |
| 17/12/2026 | 19:06:30 | `src/render.js`, `src/main.js`, `src/styles.css` | `src/render.js`, `src/main.js`, `src/styles.css`, `README.md` | Numeração "Página X de Y" começa na folha da primeira questão (capa, cartão e textos anteriores sem número e fora do total). Botão Word removido do topo (`docx.js` continua no projeto, sem uso). Pré-visualizar com transição suave pela View Transitions API: painéis e faixa deslizam e folha e título se reposicionam; respeita "reduzir movimento". [Prompt 83](#prompt-83). |
| 17/12/2026 | 19:08:46 | `src/main.js` | `src/main.js`, `README.md` | Copiar, recortar e colar questões e blocos inteiros: Ctrl+C, Ctrl+X e Ctrl+V com o item selecionado, e Copiar, Recortar e Colar depois desta no menu do botão direito. A cópia leva imagens e categoria, recebe IDs novos, entra depois do item selecionado e funciona entre avaliações. Recortar manda para a lixeira. Texto com questões coladas fora de um campo abre Colar questões de texto. [Prompt 84](#prompt-84). |
| 17/12/2026 | 19:17:49 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Grupo Questão retirado da faixa (tipo, + e × alternativa, embaralhar, correta, Pts e Linhas), pois esses recursos já ficam no menu do botão direito, no painel de propriedades e no teclado. O painel ganhou o botão "+ Alternativa" ao lado de "Embaralhar alternativas". [Prompt 85](#prompt-85). |
| 17/12/2026 | 19:23:37 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Pré-visualizar: em vez da View Transition, os painéis laterais, a faixa e os separadores esmaecem (opacity 0.35 s) e mantêm o espaço, então a folha não se move (posição e rolagem conferidas antes e depois). Painel de propriedades da questão virou uma tabela de duas colunas, nome à esquerda e valor à direita, com Tipo, Largura, Categoria, Pontuação, Alternativas ou Linhas e as caixas Sim/Não; gabarito, resolução e comentários continuam como estavam. Campos simples dos outros painéis também em duas colunas. [Prompt 86](#prompt-86). |
| 17/12/2026 | 19:27:51 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Propriedades divididas em grupos recolhíveis (estado guardado no navegador). Na questão: Questão (tipo, categoria, pontuação, manter ao distribuir) e Diagramação (largura, alternativas ou linhas, inteira na mesma página), com gabarito, resolução e comentários sem mudança. Em Dados da avaliação: Cabeçalho, Avaliação (valor e categorias) e Folha (colunas e orientação). [Prompt 87](#prompt-87). |
| 17/12/2026 | 19:30:23 | `src/main.js` | `src/main.js`, `README.md` | Gabarito sem o botão "+ Alternativa". Número de alternativas fixo, escolhido no painel (Nº de alternativas, 2 a 8, em múltipla escolha e múltiplas respostas): aumentar cria alternativas vazias, reduzir apaga as últimas (com confirmação se alguma estiver preenchida) e tira do gabarito as apagadas. Na folha, Enter numa alternativa só passa para a próxima e Backspace não apaga mais alternativa. [Prompt 88](#prompt-88). |
| 17/12/2026 | 19:33:46 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | "Nº de alternativas" saiu do grupo Questão e foi para o topo da seção Gabarito, acima das letras. [Prompt 89](#prompt-89). |
| 17/12/2026 | 19:36:39 | `src/main.js` | `src/main.js`, `README.md` | Tipo da questão trocado direto no painel (seletor na linha Tipo) e retirado do menu do botão direito. Texto da caixa mudou para "Manter pontuação ao distribuir pontos automaticamente". A troca de tipo guarda as alternativas e o gabarito ao sair de múltipla escolha e os devolve ao voltar (antes eles se perdiam); questão nova de múltipla escolha vinda de discursiva começa com 4 alternativas. [Prompt 90](#prompt-90). |
| 17/12/2026 | 19:39:29 | `src/main.js` | `src/main.js`, `README.md` | Ctrl+Z e Ctrl+Y desfazem e refazem a alteração mesmo com o foco numa lista ou caixa do painel (antes só funcionava clicando fora), mantendo a questão selecionada e o foco no campo. Em campos de texto continuam desfazendo a digitação. "Manter pontuação ao distribuir pontos automaticamente" virou uma lista Ativado/Desativado (padrão Desativado). [Prompt 91](#prompt-91). |
| 17/12/2026 | 19:44:48 | `src/header.js`, `src/main.js`, `src/styles.css` | `src/header.js`, `src/main.js`, `src/styles.css`, `README.md` | Cabeçalho com o mesmo comportamento das questões. Um clique só destaca (contorno azul) e mostra Dados da avaliação, sem recompor a folha e sem pular para o campo do painel. Dois cliques num campo editam o texto na folha (contenteditable plaintext-only): instituição, título, valor (aceita vírgula), disciplina, professor(a), turma e subtítulo; Enter ou clique fora gravam e Esc cancela. Dois cliques na data abrem o calendário do painel. Os valores do header.js passaram a ficar em spans próprios (data-header-text). "Dados da avaliação" na lista também destaca o cabeçalho. [Prompt 92](#prompt-92). |
| 17/12/2026 | 20:02:39 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | (8) Conferidos cartão-resposta e gabarito com número variável de alternativas (7 e 2, múltiplas respostas com +1, discursiva) e com a numeração a partir da primeira questão: tudo certo, sem mudança. (7) Painel uniforme: "Inteira na mesma página" e "Mostrar disciplina/professor(a)" viraram listas Ativado/Desativado; título, subtítulo e instituição ocupam a largura toda. (5) Banco de questões: entrada na lista da esquerda, "Guardar no banco" no menu do botão direito (avisa se houver duplicata), janela com busca sem acentos, filtros por categoria e tipo, inserir uma ou várias e tirar do banco. (4) Faxina: removidos o editor completo antigo (HTML, janela, arrastar e redimensionar, formulário, cartões do enunciado, ações stmt-*, add/remove-option), cerca de 234 linhas de JS e 84 de CSS; teste geral com 15 verificações e sincronização. [Prompt 93](#prompt-93). |
| 17/12/2026 | 20:13:01 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Excluir uma alternativa específica: × no fim da linha da alternativa, alinhado à direita, que aparece ao passar o mouse com a questão selecionada ou em edição, e "Excluir alternativa X" no menu do botão direito sobre a alternativa. Pede confirmação se a alternativa tiver conteúdo, ajusta letras, gabarito e Nº de alternativas, mantém no mínimo 2 e pode ser desfeito com Ctrl+Z. Durante a edição na folha, a edição continua. [Prompt 94](#prompt-94). |
| 17/12/2026 | 20:17:43 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Ordem das alternativas por arraste: com a questão selecionada ou em edição, a letra vira alça (cursor de mão). Arrastar mostra uma cópia flutuante, a original apagada e uma linha azul no ponto de entrada (funciona também com alternativas em colunas). Soltar reordena, e o gabarito acompanha porque usa os IDs. Esc cancela, Ctrl+Z desfaz, e o arraste da questão inteira fica bloqueado durante o arraste da alternativa. [Prompt 95](#prompt-95). |
| 17/12/2026 | 20:22:30 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Alternativa arrastada também pelo texto quando a questão está só selecionada. O arraste começa depois de 4 px de movimento, então clique e duplo clique continuam normais, e o clique logo após soltar é ignorado. Em edição, o arraste segue pela letra, para o texto continuar selecionável. setPointerCapture protegido com try. Conferido que arrastar a questão inteira pela lista continua funcionando. [Prompt 96](#prompt-96). |
| 17/12/2026 | 20:26:00 | `src/main.js`, `src/render.js`, `src/richtext.js`, `src/image-import.js`, `src/icons.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/richtext.js`, `src/image-import.js`, `src/icons.js`, `src/styles.css`, `README.md` | Setas ↑/↓ no texto em edição passam de um campo para o outro na primeira/última linha (enunciado, linhas de tabela, alternativas, subitens), mantendo a posição horizontal; com a questão só selecionada, trocam de questão. Imagem com 8 alças (cantos proporcionais, laterais só largura, topo/base só altura), Largura/Altura em cm na faixa com Proporção e Restaurar; novo campo `heightScale` e tamanho original guardado na imagem (`width`/`height`; imagens antigas recebem ao primeiro ajuste). Ferramenta Cortar: imagem inteira esmaecida com recorte claro e alças pretas, Enter/clique fora conclui, Esc cancela, escala visível mantida; o corte agora remove de fato a área (antes só escondia, deixando espaço em branco). Hifenização ao vivo durante a edição, com as mesmas regras da folha: hifens opcionais inseridos ao abrir e 250 ms após digitar, cursor preservado, removidos ao salvar e ao copiar/recortar. [Prompt 97](#prompt-97). |
| 17/12/2026 | 20:44:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Painel da estrutura: avisos por questão (ponto vermelho para erro, laranja para atenção, com as mensagens do Verificar prova no título), títulos de página entre as questões (lidos do rodapé da folha após a paginação, sem o "de N"), destaque da questão à vista ao rolar a folha (barra azul, painel rola junto) e busca por texto sem acentos com Enter para ir à primeira e Esc para limpar; o painel mantém foco da busca e rolagem ao ser redesenhado. [Prompt 98](#prompt-98). |
| 17/12/2026 | 20:54:00 | `src/header.js`, `src/render.js`, `src/check.js`, `src/main.js`, `src/styles.css` | `src/header.js`, `src/render.js`, `src/check.js`, `src/main.js`, `src/styles.css`, `README.md` | Tipo de documento no cabeçalho (`docType`): Prova, Simulado (sem disciplina/professor), Roteiro de laboratório e Lista de exercícios (sem campo Valor e sem pontos nas questões, só Nota). O tipo aplica predefinições que podem ser ajustadas uma a uma; documentos antigos são lidos como Prova. Novas opções: `showScore` (campo Valor; a grade do cabeçalho se ajusta), `showGradeLabel` (esconde o rótulo "Nota:" mantendo a caixa) e `showQuestionPoints` (pontos ao lado das questões e subitens). Sem campo Valor, o alerta de meta e o erro de soma diferente não aparecem; com Valor e pontos desligados, não há aviso de questão sem pontos. [Prompt 99](#prompt-99). |
| 17/12/2026 | 21:05:00 | `src/main.js`, `src/render.js` | `src/main.js`, `src/render.js`, `README.md` | Opção por questão "Mostrar valor na questão" (`hidePoints`) no grupo Questão do painel, que esconde o "(x pts)" da questão e dos subitens sem tirar a pontuação do total; fica desativada quando os pontos estão ocultos no documento inteiro. Cartão-resposta mostra só o número da questão, sem "Q.", também na linha das questões discursivas. [Prompt 100](#prompt-100). |
| 17/12/2026 | 21:13:00 | `src/styles.css` | `src/styles.css` | Imagem selecionada na edição sem a borda laranja do bloco (fica só o contorno azul com as alças; tabelas e fórmulas mantêm a borda). Nome da instituição centralizado acima do título no cabeçalho. [Prompt 101](#prompt-101). |
| 17/12/2026 | 21:17:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Gabarito marcado clicando na letra da alternativa, com a questão selecionada ou em edição (o primeiro clique numa questão não selecionada só seleciona). Múltipla escolha e verdadeiro/falso: uma correta, clicar de novo desmarca; múltipla resposta: cada clique alterna. O arraste pela letra continua (só vira arraste depois de mover o mouse); dica na letra e contorno verde ao passar o mouse; aviso com o gabarito na barra de status; Ctrl+Z desfaz. [Prompt 102](#prompt-102). |
| 17/12/2026 | 21:18:00 | `src/main.js`, `src/render.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/styles.css`, `README.md` | Alternativas com figura em questões de múltipla escolha: imagem inserida pela faixa (com o cursor na alternativa), colada com Ctrl+V no texto da alternativa ou arrastada do computador sobre a alternativa; entra depois do texto, alinhada à esquerda, com 40% da largura. Na edição, clicar na figura a seleciona (`inline.optImage`), com as 8 alças, corte, largura/altura em cm, proporção, descrição e botão Remover (ou Delete). As ferramentas de imagem passaram a localizar o bloco tanto no enunciado quanto na alternativa (`blockAt`, `imageKey`). Render marca os blocos não textuais da alternativa com `data-opt-block`. [Prompt 103](#prompt-103). |
| 17/12/2026 | 21:22:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Aviso de problema no painel da esquerda trocado do ponto colorido por uma exclamação vermelha (!), para erros e avisos; as mensagens continuam ao passar o mouse. [Prompt 104](#prompt-104). |
| 17/12/2026 | 22:53:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Arrastar figura dentro da questão: com a questão selecionada ou em edição, segurar uma imagem do enunciado ou de uma alternativa e soltar sobre outra alternativa (ou sobre o enunciado) move a figura; vira arraste só depois de 6 px (clique continua selecionando), com miniatura que diz o destino, alternativa destacada em azul, Esc cancela e Ctrl+Z desfaz. Do enunciado para a alternativa a figura fica alinhada à esquerda e com no máximo 40% da largura. Ao soltar um arquivo do computador, a alternativa sob o mouse também fica destacada. [Prompt 105](#prompt-105). |
| 17/12/2026 | 22:59:00 | `src/models.js`, `src/render.js`, `src/main.js`, `src/styles.css` | `src/models.js`, `src/render.js`, `src/main.js`, `src/styles.css`, `README.md` | Texto motivador dentro da questão: novo bloco de enunciado `support` (caixa com borda à esquerda e fundo claro, texto justificado e hifenizado, editável na folha) com `source` opcional (Fonte, em itálico à direita, editada na faixa). Botão Inserir → Motivador: o primeiro entra na posição 0, logo depois do título, que passa a ficar numa linha própria (`q-heading-line`); os demais entram depois do bloco atual; grupo "Texto motivador" na faixa com Fonte, subir, descer e remover. Correção: foco pedido explicitamente ao inserir um bloco (texto ou motivador) não é mais trocado pelo cursor antigo durante a paginação (`inline.focusLock`). [Prompt 106](#prompt-106). |
| 17/12/2026 | 23:31:00 | `src/render.js`, `src/main.js`, `src/styles.css` | `src/render.js`, `src/main.js`, `src/styles.css`, `README.md` | Alternativas em colunas passam a contar de cima para baixo, da esquerda para a direita (grade com `grid-auto-flow:column` e número de linhas calculado). Nova opção "Ordem das alternativas" no grupo Gabarito/Alternativas (aparece com 2 ou mais colunas) para voltar à ordem em linhas (`layout.order='row'`). Questões já existentes com colunas passam à nova ordem. [Prompt 107](#prompt-107). |
| 17/12/2026 | 23:33:00 | `src/render.js`, `src/styles.css` | `src/render.js`, `src/styles.css`, `README.md` | Cartão-resposta na edição mostra o gabarito: as bolinhas das alternativas corretas ficam preenchidas em verde (classe `ac-right`), só na tela fora da pré-visualização; na pré-visualização e na impressão o cartão sai em branco. [Prompt 108](#prompt-108). |
| 17/12/2026 | 23:34:00 | `src/styles.css` | `src/styles.css`, `README.md` | Gabarito no cartão-resposta (edição) preenchido em preto em vez de verde. [Prompt 109](#prompt-109). |
| 17/12/2026 | 23:41:00 | `src/main.js` | `src/main.js`, `README.md` | Botão "Gerar gabarito" retirado das Ferramentas no painel da esquerda; o gabarito fica no cartão-resposta preenchido durante a edição. O código do gabarito continua (usado pelas versões A/B). [Prompt 110](#prompt-110). |
| 17/12/2026 | 23:51:00 | `src/main.js`, `src/render.js`, `src/richtext.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/richtext.js`, `src/styles.css`, `README.md` | Janela de edição de fórmula ao lado da questão (`#formula-panel`, posicionada à direita da folha, na altura do texto): modos No texto e Equação abaixo, prévia KaTeX ao vivo, paleta em abas (Estruturas, Gregas, Operadores, Setas, Elétrica) que insere o código no cursor selecionando o marcador, campo LaTeX, Ctrl+Enter/Esc/clique fora. Aberta pelo ƒx da faixa, por Inserir → Fórmula, ao clicar numa equação ou numa fórmula do texto. Na edição, `$LaTeX$` vira um "chip" não editável com a fórmula renderizada (`chipify`/`makeChip`), salvo de volta como `$…$` em `fromEditor`; a hifenização ao vivo ignora os chips. Grupo da equação na faixa passou a ter só "Editar" + mover/remover. Correções: `&lt; &gt; &amp;` dentro de `$…$` voltam a `< > &` antes do KaTeX; cliques na janela não encerram a edição da questão. [Prompt 111](#prompt-111). |
| 18/12/2026 | 00:00:00 | `src/main.js`, `src/richtext.js`, `src/styles.css` | `src/main.js`, `src/richtext.js`, `src/styles.css`, `README.md` | Prévia da equação em tempo real na própria folha: marcador temporário no ponto do texto (chip com `data-preview`, ignorado ao salvar) ou linha tracejada abaixo do parágrafo; ao editar uma existente, o chip/equação se atualiza enquanto se digita e volta ao original se cancelar; a prévia é refeita se a folha for redesenhada. Posição do cursor guardada como campo + deslocamento (`selectionPos`, `rangeAt`), corrigindo inserção perdida quando a folha era redesenhada com a janela aberta; Esc devolve o cursor ao texto. "Fórmula" trocado por "Equação" na faixa e na janela. Clique numa questão no painel da esquerda rola a folha até ela (`scroll-margin-top`). [Prompt 112](#prompt-112). |
| 18/12/2026 | 00:10:00 | `src/render.js`, `src/main.js`, `src/styles.css` | `src/render.js`, `src/main.js`, `src/styles.css`, `README.md` | Cartão-resposta sempre seguido de uma folha em branco (`blank-page`) sem número, cabeçalho, rodapé ou legenda, fora da contagem de páginas; aviso só na tela de edição. Arraste generalizado na questão (`imgDrag`): equação no texto (chip) muda de lugar pelo ponto do mouse (`caretRangeFromPoint`), equações, figuras e tabelas do enunciado mudam de posição com linha azul de destino, figuras e equações também vão para alternativas; tabelas na edição pela alça ⠿ (células continuam para digitar), com a questão só selecionada por qualquer parte; miniatura com o tipo, Esc cancela, Ctrl+Z desfaz. [Prompt 113](#prompt-113). |
| 18/12/2026 | 00:16:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Equações (e tabelas com a questão selecionada) com destaque ao passar o mouse, como as alternativas. Duplo clique numa equação volta a funcionar e já abre a janela de edição (o início do arraste não usa mais `preventDefault`, que bloqueava o mousedown do duplo clique; a seleção de texto é evitada por CSS e limpa ao começar o arraste). Ferramentas do painel da esquerda em grupos recolhíveis (Conteúdo, Montagem da prova, Pontuação, Revisão), com estado lembrado. [Prompt 114](#prompt-114). |
| 18/12/2026 | 00:18:00 | `src/paste.js`, `src/main.js`, `src/styles.css` | `src/paste.js`, `src/main.js`, `src/styles.css`, `README.md` | Colar questões de texto: a prévia mostra cada questão reconhecida com o enunciado completo e as alternativas com a letra (correta destacada em verde), além de tipo, pontos e gabarito; avisos de enunciado ou alternativa vazia. Importação como texto sem formatação: o leitor remove espaço de largura zero, hífen opcional e marcadores invisíveis e troca espaços especiais por espaço comum. [Prompt 115](#prompt-115). |
| 18/12/2026 | 00:33:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Equação no texto em edição: um clique põe o cursor antes ou depois dela (conforme o lado clicado), dois cliques abrem o editor. Equação abaixo do texto: um clique só seleciona, dois cliques abrem o editor. Caixa de seleção e destaque justos à equação (bloco com `width:fit-content`, centralizado, margens do KaTeX passadas para o bloco) e alça ⠿ colada à esquerda, centrada na altura. [Prompt 116](#prompt-116). |
| 18/12/2026 | 07:55:00 | `src/render.js`, `src/main.js`, `src/styles.css`, `vite.config.js` | `src/cardcode.js`, `src/corretor/omr.js`, `src/corretor/app.js`, `src/corretor/corretor.css`, `corretor.html`, `public/corretor.webmanifest`, `public/corretor-icon.svg`, `Abrir corretor no celular.bat`, `tests/cardcode.test.js`, `src/render.js`, `src/main.js`, `src/styles.css`, `vite.config.js`, `README.md` | Corretor de cartões no celular (app web instalável). Cartão-resposta ganha código de leitura próprio (30×30 células com moldura, canto de orientação, CRC-16; `cardcode.js`) com identificação e título da prova, gabarito, pontos e geometria das bolinhas normalizada pelas quatro marcas, medida no DOM depois da paginação (`paintCardCodes`). Leitura da foto em JS puro (`omr.js`): limiar adaptativo, regiões ligadas, moldura do código e marcas quadradas (teste de solidez), homografia, fração escura no centro de cada bolinha (marcada ≥ 60%, conferir 30–60%). App: Corrigir (foto pela câmera ou galeria, sobreposição colorida, correção manual por questão, pontos de discursivas, escolha do aluno), Turmas (lista colada), Notas (tabela, média, exportar CSV pt-BR, apagar), cópia de segurança. Editor: ferramenta Correção → Corretor no celular (instruções); atalho .bat abre o corretor na rede local (porta 5174). Build com duas páginas. Testado com fotos simuladas (inclinação, perspectiva, sombra, baixa resolução, foto deitada, caneta azul, X e dupla marcação). [Prompt 117](#prompt-117). |
| 18/12/2026 | 08:26:00 | `src/cardcode.js`, `src/render.js`, `src/styles.css`, `src/corretor/omr.js` | `src/cardcode.js`, `src/render.js`, `src/styles.css`, `src/corretor/omr.js`, `README.md` | Opção B: cantos do cartão-resposta com marcadores ArUco padrão (DICT_4X4_50, IDs 0–3 = cima/esq., cima/dir., baixo/dir., baixo/esq.), 7,2 mm, em SVG (`arucoSvg`), mantendo o código de leitura com o gabarito. Leitor: lê a grade 6×6 de cada região candidata, confere a moldura (até 2 células erradas) e compara com os IDs nas 4 rotações (até 1 célula errada); com 3 marcadores, estima o quarto; cartões antigos com quadrados continuam lidos. Preto de referência medido na moldura do código; janela do limiar adaptativo maior; margem do cartão e largura útil das colunas ajustadas. Conferido com o detector ArUco do OpenCV e com fotos simuladas, inclusive com um canto coberto. [Prompt 118](#prompt-118). |
| 18/12/2026 | 09:44:00 | `src/main.js` | `src/main.js`, `README.md` | Borda arredondada do cartão-resposta estendida até o fim da área útil da página (margem inferior) quando o cartão é o último bloco da folha: altura mínima calculada na folha já montada (`stretchCards`), antes de medir as bolinhas para o código de leitura. [Prompt 119](#prompt-119). |
| 18/12/2026 | 10:07:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Painel da esquerda com opção "Agrupar: Página / Categoria" (lembrada em `prancheta.navGroup`): por categoria, as questões aparecem sob o nome e a cor de cada categoria, na ordem das categorias do documento, com grupos "Sem categoria" e "Outros blocos"; dentro de cada grupo, a ordem da prova. Busca, avisos e questão à vista funcionam nos dois modos. [Prompt 120](#prompt-120). |
| 18/12/2026 | 10:11:00 | `src/main.js` | `src/main.js`, `README.md` | Agrupar por categoria: cartão-resposta num grupo próprio no topo; o grupo "Outros blocos" deixa de existir e cada bloco que não é questão entra na categoria da questão seguinte na prova (ou da anterior, se não houver seguinte), mantendo a ordem em que aparece. [Prompt 121](#prompt-121). |
| 18/12/2026 | 10:16:00 | `src/styles.css` | `src/styles.css` | Rodapé da página ("Página 1 de 4") no mesmo tamanho de fonte do texto da prova (antes 80%). [Prompt 122](#prompt-122). |
| 18/12/2026 | 10:18:00 | `src/styles.css` | `src/styles.css` | Menos espaço entre o cabeçalho e o início da primeira questão: cabeçalho das páginas seguintes (título da prova) com 1,5 mm abaixo da linha (antes 2 mm + 4 mm) e cabeçalho da primeira página com 3 mm (antes 5 mm). [Prompt 123](#prompt-123). |
| 18/12/2026 | 10:30:00 | `src/styles.css`, `src/render.js` | `src/styles.css`, `src/render.js` | Bolinhas do cartão-resposta com 4 mm de diâmetro (antes 5 mm), letras proporcionais e letras do cabeçalho das colunas alinhadas; cálculo de quantas colunas cabem atualizado. O código de leitura mede as novas posições sozinho. Para a leitura continuar firme com bolinhas menores: código de leitura maior (30 mm), leitura do código tentando alguns limiares em volta do de Otsu (o CRC confirma), e bolinha marcada só com 70% do centro escuro (entre 30% e 70% vai para conferir, como um X). [Prompt 124](#prompt-124). |
| 18/12/2026 | 11:05:00 | `src/corretor/omr.js`, `src/corretor/app.js` | `src/corretor/omr.js`, `src/corretor/app.js`, `README.md` | Leitura em qualquer orientação da foto: os cantos de cada região (código e marcadores) passaram a ser achados por pontos extremos em 16 direções e pelo quadrilátero de maior área (antes só pelos extremos em x+y e x−y, que falhavam com a foto girada perto de 45°). Testado com fotos giradas 30°, 45°, 135° e 178°. Ordem da leitura: primeiro os marcadores ArUco (definem a orientação do cartão); depois o código, procurado acima dos marcadores e lido já com o canto certo como referência; a busca do código em qualquer rotação ficou só para cartões antigos sem ArUco. Na tela de resultado, o cartão aparece endireitado e de pé (imagem refeita ponto a ponto pela homografia, com a proporção estimada pelos marcadores), com as marcações desenhadas sobre ele. [Prompt 125](#prompt-125). |
| 18/12/2026 | 14:20:00 | 4 fotos reais do cartão; `src/cardcode.js`, `src/corretor/omr.js`, `src/corretor/app.js` | `src/cardcode.js`, `src/corretor/omr.js`, `src/corretor/app.js`, `src/styles.css`, `tests/cardcode.test.js`, `vite.config.js`, `Abrir corretor no celular.bat`, `README.md` | Teste com 4 fotos reais: duas lidas certas; uma muito borrada e de cabeça para baixo (não lida, tirar de novo); uma reta com o código tremido. Código com tamanho adaptável (14 a 30 células, escolhido pelo conteúdo; o título só entra se não aumentar o código mais de um passo) e impresso com 34 mm, células maiores para fotos tremidas; leitor tenta todos os tamanhos com limiar global e local. Se os marcadores forem achados mas o código não, usa o gabarito da última prova lida e avisa para conferir (a foto reta passou a ser corrigida com as 14 respostas certas). Correção que aparecia e sumia: a leitura atual fica guardada na sessão e volta se a página recarregar; o servidor do .bat (variável `PRANCHETA_CORRETOR`) roda sem recarga automática nem vigia de arquivos, porque o Dropbox mexendo nos arquivos recarregava a página no celular. [Prompt 126](#prompt-126). |
| 18/12/2026 | 11:30:00 | `src/render.js`, `src/styles.css`, `src/corretor/omr.js` | `src/render.js`, `src/styles.css`, `src/corretor/omr.js`, `README.md` | Código de leitura do cartão-resposta movido do topo para a direita da grade de bolinhas (fora da área dos marcadores ArUco, alinhado ao topo da grade); largura disponível para colunas descontando o código. O leitor procura o código primeiro à direita dos marcadores e, para cartões já impressos, acima deles. Testado com as fotos simuladas e com as fotos reais do cartão antigo. [Prompt 127](#prompt-127). |
| 18/12/2026 | 11:45:00 | `src/corretor/app.js`, `src/cloud.js`, `supabase.sql` | `src/corretor/sync.js` (novo), `src/corretor/app.js`, `src/corretor/corretor.css`, `src/cloud.js`, `supabase.sql`, `tests/corretor-sync.test.js` (novo), `README.md` | Sincronização online do corretor: login com a conta do editor em Turmas → Conta online; turmas e provas (com notas) viram partes na nova tabela `corretor_items` (separada de `workspace_items` para o editor não apagá-las), com versão por parte e junção em três vias (merge3) aluno a aluno. Sincroniza depois de cada alteração, ao abrir, ao voltar ao app, quando a internet volta e a cada 30 s; não redesenha a tela enquanto se digita. `createClient` aceita a tabela como opção. Teste com servidor simulado (dois aparelhos lançando notas na mesma prova e apagando prova) e teste da tela com Supabase simulado. [Prompt 128](#prompt-128). |
| 18/12/2026 | 11:32:00 | print do corretor no computador ("Não sincronizou: A tabela de avaliações não foi encontrada") | `src/corretor/app.js` | O erro vinha da tabela `corretor_items` ainda não criada no Supabase (falta rodar o `supabase.sql` de novo). Mensagem do corretor trocada para dizer que a tabela das notas não existe e como criá-la. [Prompt 129](#prompt-129). |
| 18/12/2026 | 11:40:00 | `src/styles.css` | `src/styles.css` | Código de leitura centralizado na vertical em relação à grade de bolinhas (`.ac-body` com `align-items:center`). Leitura testada de novo com as 13 fotos simuladas. [Prompt 130](#prompt-130). |
| 18/12/2026 | 14:15:00 | `.gitignore`; GitHub Desktop (repositório criado, commit falhou pela subpasta `prancheta`) | `.gitignore` | Publicação no GitHub Pages: a subpasta `prancheta` (repositório vazio criado antes pelo GitHub Desktop) impedia o commit; passou a ser ignorada no `.gitignore`. A rotina `.github/workflows/publicar.yml` não existe na pasta e precisa ser criada pelo site do GitHub (copiando `publicar-github-pages.yml`). [Prompt 131](#prompt-131). |
| 18/12/2026 | 14:55:00 | print do editor publicado com o documento visível atrás do login; `src/main.js`, `src/corretor/app.js` | `src/main.js`, `src/styles.css`, `src/corretor/app.js`, `README.md` | Tela de entrada: com a conta online configurada, o editor mostra uma tela de login opaca (marca Prancheta, e-mail, senha) e esconde todo o editor (`inert` + `visibility:hidden`) até entrar; sem o botão “Agora não”. Volta ao sair da conta ou quando a sessão expira. O corretor também abre só com o cartão de login antes de entrar. Testado com Supabase simulado: nada da prova aparece antes do login e o editor/corretor abrem depois. [Prompt 132](#prompt-132). |
| 18/12/2026 | 15:10:00 | `src/main.js`, `src/styles.css` | `src/main.js`, `src/styles.css`, `README.md` | Banco de questões com visualização em **Lista** ou **Quadro** (botões ao lado dos filtros, escolha guardada em `prancheta.bankView`). Quadro: grade de cartões com faixa da cor da categoria, tipo e pontos, enunciado (até 320 caracteres), alternativas com o gabarito em verde, origem/data e botões Inserir/Tirar; janela mais larga. As questões marcadas continuam marcadas ao trocar a visualização. [Prompt 133](#prompt-133). |
| 18/12/2026 | 15:15:00 | 2 prints da Questão 14 (não selecionada e selecionada) | `src/styles.css` | Ao selecionar uma questão, o botão × de excluir alternativa entrava no fim de cada linha e roubava cerca de 27 px do texto, fazendo as alternativas quebrarem as linhas de outro jeito (parecia perder o alinhamento). Agora o × flutua à direita, fora do texto (`position:absolute`, aparece ao passar o mouse), e a largura das alternativas é a mesma selecionada ou não. [Prompt 134](#prompt-134). |
| 18/12/2026 | 15:22:00 | `src/render.js` | `src/render.js` | Questão quebrada entre páginas: a parte da página seguinte não repete mais “Questão N. Continuação”; o texto segue direto. [Prompt 135](#prompt-135). |
| 18/12/2026 | 15:30:00 | print do × fora da alternativa | `src/styles.css` | O × de excluir alternativa volta para dentro da caixa da alternativa (à direita, por cima do fim da linha, com fundo branco), ainda sem ocupar espaço no texto: a quebra das linhas continua igual com a questão selecionada ou não. [Prompt 136](#prompt-136). |
| 18/12/2026 | 15:37:00 | `src/styles.css` | `src/styles.css` | O × de excluir alternativa fica alinhado com a última linha de cada alternativa (`bottom` em vez de centralizado na altura). Conferido com uma alternativa de duas linhas. [Prompt 137](#prompt-137). |
| 18/12/2026 | 20:40:00 | `src/paste.js`, `src/models.js`, `src/cloud.js`, `src/main.js`, `supabase.sql` | `supabase.sql`, `src/requests.js` (novo), `src/cloud.js`, `src/main.js`, `src/styles.css`, `src/icons.js`, `convite.html` (novo), `src/convite/app.js` (novo), `src/convite/convite.css` (novo), `vite.config.js`, `tests/requests.test.js` (novo), `README.md` | Pedidos de questões a outros professores. Banco: tabelas `question_invites` (uma chave de 43 caracteres por pessoa, e-mail único) e `question_requests` (prova, itens por disciplina/curso, mensagem, prazo, status aberto/recebido/importado/cancelado, envio em jsonb), só para editores; funções `invite_get` e `invite_submit` (security definer) para quem tem a chave, com limite de 15 MB e sem reenvio depois de importado — testadas num Postgres local com papéis anon/authenticated. Editor: Ferramentas → Pedir questões (lista da prova, pessoas convidadas, novo pedido com várias linhas, convite com e-mail pronto para Gmail/outro programa e copiar mensagem/link), aviso de questões recebidas (botão vermelho ao lado do título, número no menu e aviso na barra; checagem a cada minuto e ao voltar à janela), revisão com imagens e gabarito e importação (depois da questão selecionada, com pontos e categoria do pedido, opção de guardar no banco; pedido vira Importado). Página do convidado `convite.html`: todos os pedidos da pessoa, quadro de texto no formato de colar questões com prévia, gabarito pela letra, imagens no enunciado e nas alternativas (botão ou arrastar; reduzidas a 1600 px), resposta esperada nas discursivas, rascunho no IndexedDB, Enviar só com tudo completo, reenvio. Teste de ponta a ponta com Supabase simulado (criar pedido → convidado envia com imagem → aviso → importar 3 questões com imagem e banco). [Prompt 138](#prompt-138). |
| 18/12/2026 | 21:12:00 | print do Novo pedido de questões | `src/main.js`, `src/styles.css` | Campo Curso do pedido virou lista: — , Eletrotécnica, Automação Industrial, Sistemas de Energia Renovável (`REQ_COURSES`). O × de tirar a linha fica do tamanho do botão. [Prompt 139](#prompt-139). |
| 18/12/2026 | 22:40:00 | texto colado com a especificação de contribuições + 3 prints; escolha: revisão por questão; `supabase.sql`, `src/requests.js`, `src/main.js`, `src/convite/app.js` | `supabase.sql`, `src/requests.js`, `src/cloud.js`, `src/main.js`, `src/styles.css`, `src/convite/app.js`, `src/convite/convite.css`, `tests/requests.test.js`, `README.md` | Revisão por questão dos pedidos. Banco: colunas `review` (situação e observação por questão) e `history` (envios anteriores), situações `reviewed` e `correction`; `invite_submit` trava o pedido depois do envio e, com correção pedida, aceita só mudanças nas questões devolvidas (as outras precisam chegar iguais e o número de questões não muda), guarda a versão anterior e marca as devolvidas como corrigidas — testado no Postgres local. Editor: cartões por questão com situação, Importar (uma ou selecionadas, sem importar de novo a mesma questão: confere `review` e `requestInfo` na prova), Aprovar, Rejeitar, Pedir correção com observação, Desfazer pedido de correção, Versão anterior, e-mail de correção pronto (Gmail/outro/copiar); situação do pedido calculada pela revisão (Recebido → Em revisão → Correção pedida → Finalizado). Portal: cada questão ganha um código fixo no envio, confirmação antes de enviar, tudo travado depois, só as devolvidas reabrem com a observação e o botão Reenviar. Teste de ponta a ponta do ciclo enviar → aprovar/devolver/importar → corrigir → importar a corrigida. [Prompt 140](#prompt-140). |
| 18/12/2026 | 23:50:00 | lista do que faltava (itens 2, 4, 5, 6, 8, 9, 12, 14); `supabase.sql`, `src/requests.js`, `src/convite/app.js`, `src/main.js` | `supabase.sql`, `src/requests.js`, `src/cloud.js`, `src/main.js`, `src/styles.css`, `src/convite/app.js`, `src/convite/convite.css`, `tests/requests.test.js`, `README.md` | Pedidos de questões, segunda leva. Banco: convite com `sent_at`, `first_access_at`, `last_access_at`, `editing_at`, `expires_at`; `invite_get` registra o acesso e responde só “vencido” depois da validade; `invite_touch` (em elaboração); `invite_submit` recusa link vencido; `invite_submit_many` envia várias provas numa transação (tudo ou nada) — testado no Postgres local. Portal: barras de progresso (geral, por prova, por disciplina), Excluir questão (refaz o texto mantendo gabarito e imagens), um único Enviar todas as questões com resumo por prova/disciplina e confirmação, barra de formatação e marcação **negrito**, _itálico_, ^sobrescrito^, ~subscrito~, $equação$ e $$equação$$ com prévia em KaTeX (o negrito é protegido da marca * de alternativa correta), aviso de link vencido e validade. Editor: cada linha do pedido escolhe a prova (um pedido por prova no mesmo link), Editar pedido em aberto (itens, mensagem, prazo; ids mantidos), Prorrogar prazo, situação do convite (Criado/Enviado/Acessado/Em elaboração/Concluído/Expirado/Revogado) com último acesso, Link vale até, Revogar acesso e Link novo; Enviado é marcado ao abrir o e-mail ou copiar o link. Na importação, a marcação vira o formato do editor (equação centralizada vira bloco de equação). Diagramas e circuitos continuam por imagem (o editor não tem ferramenta própria para desenhá-los). Testes: 44 unitários, ponta a ponta do portal com duas provas, do editor (várias provas, editar, prazo, situações, validade, revogar, link novo) e do ciclo de revisão. [Prompt 141](#prompt-141). |
| 18/12/2026 | 22:40:00 | print do painel da questão; `src/main.js`, `src/render.js`, `src/organize.js`, `src/styles.css` | `src/main.js`, `src/render.js`, `src/organize.js`, `src/styles.css`, `tests/organize.test.js`, `README.md` | “Manter pontuação ao distribuir pontos automaticamente” virou “Fixar pontuação”. Tirada a propriedade “Mostrar valor na questão” de cada questão (vale só a opção do documento; o valor antigo por questão é ignorado). Painel da questão sem o “Múltipla escolha · 0,7 pts” repetido no título. Zoom no meio da barra do documento, alinhado com o centro da página. Cabeçalho: “Valor:” no topo, na altura de “Nota:”, e a pontuação centralizada no espaço que sobra. Editando o texto, ↓ na última linha vai para o começo da próxima questão/bloco de texto e ↑ na primeira linha volta para o fim da anterior. Organizar para economizar espaço: lista “Ordem das categorias” com ↑ ↓ (cada categoria continua junta; não aplica se aumentar páginas). Testes: unitário da ordem das categorias e conferência no navegador (zoom no centro da página, topo de Valor = topo de Nota, setas entre questões). [Prompt 142](#prompt-142). |
| 18/12/2026 | 23:10:00 | print da janela Organizar questões; `src/organize.js`, `src/main.js` | `src/organize.js`, `src/main.js`, `src/styles.css`, `tests/organize.test.js`, `README.md` | Ordem automática das categorias ao organizar: `bestCategoryOrder` testa todas as ordens (até 7 categorias) com o mesmo empacotamento das questões e fica com a que usa menos colunas/páginas e, em empate, deixa mais espaço no fim (mantém a ordem atual se nada melhora). Na janela, “Escolher a ordem automaticamente: a que ocupa menos espaço” vem marcado; desmarcado, voltam as setas. O aviso final diz a ordem escolhida. Testes: unitário (A, C, B economiza uma página) e conferência no navegador. [Prompt 143](#prompt-143). |
| 18/12/2026 | 23:20:00 | `src/render.js`, `src/main.js` | `src/render.js`, `src/main.js`, `src/styles.css`, `README.md` | Espaço depois do parágrafo: no texto renderizado, cada quebra de linha seguida de texto ganha uma marca invisível (`.pgap`) com a altura da variável `--pgap`, definida por questão/bloco de texto (`paraSpace`, padrão 6 pt). Seletor ¶ no grupo Parágrafo da faixa: Sem espaço, 3, 6 ou 12 pt. Com 0 pt a altura fica igual à de antes (conferido). Testado no navegador: 6 pt padrão, 12 pt e sem espaço. [Prompt 144](#prompt-144). |
| 18/12/2026 | 23:59:00 | pedido de melhorar Organizar (opções 1, 2 e 3); `src/organize.js`, `src/main.js`, `src/render.js` | `src/organize.js`, `src/main.js`, `src/styles.css`, `tests/organize.test.js`, `README.md` | Novo Organizar para economizar espaço. (2) Variantes por questão: colunas das alternativas 1/2/4 (2 só com alternativas de até 40 caracteres, 4 até 14) e imagens do enunciado em 100/85/70%, medidas de uma vez; `chooseVariants` escolhe pela estimativa (menos páginas, mais espaço no fim, menos mudanças) junto com a ordem automática das categorias. (1) As melhores combinações são montadas na folha real (`paginate`) e uma busca local de até 12 s troca/move questões da mesma categoria e seção (preferindo páginas diferentes) e troca variantes, aceitando só o que reduz páginas ou espaço em branco antes do fim. (3) Sobra no fim de cada página: +linhas de resposta na última discursiva da página, conferindo que nenhum item muda de página; Rascunho na última página como antes. Janela com “O que pode mudar” (3 opções), barra de progresso e aviso com páginas antes/depois, mm em branco e ajustes. Prova de teste (16 questões, 3 categorias, imagens, discursivas): método antigo 8 → 6 páginas com ~118 mm em branco no meio e Rascunho de 52 mm; novo 8 → 6 páginas com 57 mm em branco e Rascunho de 202 mm, em ~2 s. Testes unitários de variantes, escolha e troca de grupos. [Prompt 145](#prompt-145). |
| 18/12/2026 | 23:45:00 | print da pré-visualização | `src/main.js`, `src/styles.css`, `README.md` | Pré-visualização melhorada: painéis saem da grade (a folha usa a largura toda), faixa e barra de status somem, fundo escuro com sombra nas folhas, barra própria (título, Folha X de N com ‹ ›, zoom, Largura/Folha inteira — padrão Folha inteira, Imprimir / PDF, Voltar a editar). Zoom de pré-visualização separado do zoom de edição (`settings.previewFit`), recalculado ao redimensionar. Atalhos Page Down/Up, espaço, Home/End e Esc. Ao entrar/sair, a mesma folha continua na tela. Testado no navegador. [Prompt 146](#prompt-146). |
| 18/12/2026 | 23:50:00 | 2 prints da questão dividida | `src/styles.css` | Correção: a margem de baixo do último bloco da coluna/página (4 mm) contava na medição, então uma alternativa que cabia no fim da folha ia para a próxima. Agora o último bloco não tem margem e o espaço entre linhas de colunas fica na própria linha. Prova de teste: 8 → 7 folhas, folha 2 preenchida até o fim. [Prompt 147](#prompt-147). |
| 20/12/2026 | 01:14:00 | especificação do sistema de elaboração colaborativa + 10 prints | `src/simulado.js` (novo), `src/main.js`, `src/requests.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/styles.css`, `src/sync.js`, `src/cloud.js`, `supabase.sql`, `tests/simulado.test.js` (novo), `README.md` | Itens 1, 2, 4, 5, 3, 6, 9, 10, 7, 8, 11, 12, 13: ano no pedido e curso/ano/turma na avaliação; cadastros compartilhados (cursos, anos, turmas, disciplinas, professores com vínculos); sugestão automática de professor; montar simulado (disciplinas, quantidades, total, categorias, um pedido por professor); abas na janela de pedidos; central de convites agrupada por professor com prazo único e envio em sequência; painel do simulado com barras e contadores (solicitadas/elaboradas/recebidas/aprovadas/importadas); portal com cartões, quadro Colar questão em texto, Pré-visualizar/Adicionar e Editar; progresso do portal no servidor (`invite_progress`, colunas `progress`/`received`); aprovar todas e editar antes de aprovar (original guardado); importação em lote (agrupar/intercalar/manual); autoria nas propriedades. 8 testes novos (55 no total), SQL testado em Postgres 16, fluxo completo testado no navegador. [Prompt 148](#prompt-148). |
| 20/12/2026 | 02:28:00 | pedido de equações como texto (opções 1, 2 e 3) | `src/mathtext.js` (novo), `src/main.js`, `src/render.js`, `src/richtext.js`, `src/docx.js`, `src/styles.css`, `tests/mathtext.test.js` (novo), `README.md` | Matemática direto no texto: $…$ vira fórmula ao fechar o segundo $ e $$…$$ vira fórmula centralizada dentro do texto (folha, edição e Word); dinheiro (R$ 10, R$10,00) não vira fórmula; clique/setas/Backspace/Delete abrem o LaTeX no lugar e ele volta a ser desenhado ao sair; atalhos de símbolos fora das fórmulas (\\alpha → α, -> → →, x^2 → x², H_2 → H₂…) com Ctrl+Z desfazendo a troca; lista de sugestões ao digitar \\ (estruturas e símbolos, com prévia). 5 testes novos (60 no total) e teste no navegador. [Prompt 150](#prompt-150). |
| 21/12/2026 | 17:42:00 | pedido: navegar por equações centralizadas, editor visual tipo Word, prévia ao editar LaTeX | `src/mathvisual.js` (novo), `src/main.js`, `src/styles.css`, `tests/mathvisual.test.js` (novo), `README.md` | ↑/↓ entram e saem das fórmulas centralizadas no texto e da equação abaixo do texto (que virou campo editável com o LaTeX no lugar; texto ao lado vira bloco de texto; vazio remove); fórmula centralizada como bloco de largura total na linha (sem linha em branco extra); balão de prévia KaTeX acima do LaTeX em edição; editor visual de equações (árvore de caixas → LaTeX, LaTeX → caixas; ^ _ / \\nome, setas/Tab/↑↓ entre caixas, Backspace, Ctrl+Z, paleta com caixas vazias, Alt+=, botão Editor visual no balão; abas Visual/LaTeX com escolha guardada). 4 testes novos (64 no total) e teste no navegador. [Prompt 151](#prompt-151). |
| 22/12/2026 | 22:13:00 | pedido de atualizar a pasta do computador sem fetch manual | `Atualizar do GitHub.bat`, `atualizar-oculto.vbs`, `Instalar atualizacao automatica.bat` (novos), `README.md` | Atualização automática da pasta a partir do GitHub: script que faz `git pull --ff-only` com o Git do GitHub Desktop (ou do PATH), só na `main` e só sem alterações locais sem commit, registrando em `%LOCALAPPDATA%\\Prancheta\\atualizar.log`; lançador oculto em VBScript; instalador que cria tarefas no Agendador (ao entrar e a cada 10 min) e opção `remover`. [Prompt 153](#prompt-153). |
| 23/12/2026 | 02:50:00 | print do instalador com `fatal: unrecognized argument: --format %h %s` | `Atualizar do GitHub.bat` | Correção: dentro do `for /f`, o `=` de `--format=` era tratado pelo cmd como separador; a última linha do registro passa a usar `git log -1 --oneline`. O pull em si funcionou (a pasta já estava no último commit). [Prompt 154](#prompt-154). |
| 23/12/2026 | 02:59:00 | pedido: ferramentas da esquerda num menu estilo Word (prévia descartada) | `src/main.js`, `src/styles.css`, `README.md` | Faixa com abas: Arquivo (Novo, Abrir, Salvar, Importar, Exportar, PDF / Imprimir, Histórico), Página Inicial (Fonte, Parágrafo, Edição, Localizar), Inserir (blocos, Adicionar bloco, Colar questões, Banco), Prova (Capa com cartão-resposta, Organizar, Versões A/B), Pontuação, Colaboração (Pedir questões com aviso de entregas, Corretor no celular), Revisão (Verificar prova, Pré-visualizar); aba de contexto para o bloco selecionado; volta para Página Inicial ao digitar; aba guardada; duplo clique recolhe. Ferramentas saem do painel da esquerda e os botões de arquivo, impressão e pré-visualização saem da barra de cima. [Prompt 157](#prompt-157). |
| 23/12/2026 | 03:17:00 | print do Google Docs; pedido de menu acima de tudo, LaTeX com prévia ao escrever, editor visual perto da equação e atualizando sozinho | `src/main.js`, `src/styles.css`, `README.md` | Faixa com abas sai de dentro da área do documento e vai para cima de tudo, na largura toda (janela em coluna: barra, faixa, área de trabalho). Digitar `$` (ou `$$`) e um caractere já abre o LaTeX no lugar, com a prévia KaTeX acima mudando a cada tecla (também antes de fechar); o `$` do fim desenha a fórmula na hora. Editor visual abre logo abaixo/acima da equação; a folha já mudava ao vivo, e o botão passou a se chamar Concluir (Enter ou clicar fora também concluem). [Prompt 158](#prompt-158). |
| 23/12/2026 | 04:01:00 | print do quadro do editor visual; pedido de editar na própria equação, janela na coluna ao lado e arrastável, e agrupamento por categoria na ordem da prova | `src/main.js`, `src/styles.css`, `README.md` | No modo Visual, o editor monta dentro da própria equação na folha (contorno azul), sem o quadro separado na janela; continua lá quando a folha é redesenhada, e clicar nele põe o cursor no ponto mais próximo. A janela fica na coluna vizinha à da equação (prova em duas colunas), ao lado da folha ou perto da equação, e pode ser arrastada pelo título. No painel esquerdo, Agrupar por Categoria mostra os grupos na ordem em que aparecem na prova e as questões de cada grupo na ordem da prova. [Prompt 159](#prompt-159). |
| 23/12/2026 | 04:20:00 | prints do editor visual abrindo no canto direito; pedido de abrir perto do texto e de marcar a equação em edição | `src/main.js`, `src/styles.css`, `README.md` | Clicar em **Editor visual** no balão de prévia encerrava a edição do texto antes de abrir o editor; sem a equação na folha, a janela caía no canto direito, com o quadro separado. O balão agora não encerra a edição: o editor abre na própria equação e a janela vai para a coluna vizinha ou ao lado da folha. A equação em edição ganha contorno azul e a etiqueta "✎ Editando" (fora do fluxo do texto e da impressão). [Prompt 160](#prompt-160). |
| 23/12/2026 | 09:49:59 | `src/main.js` | `src/main.js`, `src/editor/`, `README.md` | O `main.js` (5.645 linhas) foi separado em 39 arquivos na pasta `src/editor/`, um por assunto (folha, faixa, equações, pedidos, banco, imagens…), sem mudar o funcionamento. O estado compartilhado ficou em `src/editor/core.js` (`ui`), e o `main.js` só liga as partes, na mesma ordem de antes. Versão antiga e nova comparadas no Chrome, passo a passo, com a mesma tela e os mesmos dados. [Prompt 161](#prompt-161). |
| 23/12/2026 | 09:54:13 | `src/editor/` | `src/editor/` | Corrigidos os botões **Copiar link** e **Copiar mensagem** dos convites, o **Colar** do menu do botão direito (questões copiadas como texto) e a cópia do texto da questão pelo mesmo menu. A função `navigator()`, que desenha o painel da esquerda, escondia o `navigator` do navegador; passou a se chamar `paintOutline()`. [Prompt 162](#prompt-162). |
| 23/12/2026 | 10:07:29 | print do editor visual; pedido de abrir assim ao clicar duas vezes em qualquer equação | `src/editor/math-inline.js`, `src/editor/inline-edit.js`, `README.md` | Dois cliques numa equação abrem direto o editor visual na própria equação: no meio do texto, centralizada, abaixo do texto e nas alternativas, com a questão já em edição ou não. Um clique continua abrindo o LaTeX, e dois cliques num LaTeX já aberto continuam selecionando a palavra. A equação solta dentro de uma alternativa, que não era editável na folha, passou a ser. [Prompt 163](#prompt-163). |
| 23/12/2026 | 10:17:21 | prints: ao clicar em outra equação da mesma questão, a edição voltava para o LaTeX; tirar a aba LaTeX e deixar o código editável abaixo dos botões | `src/editor/formula-panel.js`, `src/editor/math-inline.js`, `src/editor/math-visual-editor.js`, `src/editor/inline-edit.js`, `src/styles.css`, `README.md` | Com o editor visual aberto, clicar em outra equação da questão (um ou dois cliques) conclui a atual e abre o editor visual na outra, com o teclado já nela. As abas Visual/LaTeX saíram: o LaTeX fica num campo editável abaixo dos botões, as caixas e o código mudam juntos, e os botões inserem onde está o cursor. [Prompt 164](#prompt-164). |
| 23/12/2026 | 10:28:02 | editar outra questão com um clique durante a edição (também em equações); sair com clique no vazio ou Esc; questão nova abaixo da selecionada, ou no fim com a tela indo até ela | `src/editor/inline-edit.js`, `src/editor/actions.js`, `src/editor/check-find.js`, `src/editor/sheet.js`, `src/editor/formula-panel.js`, `src/editor/math-visual-editor.js`, `README.md` | Em edição, um clique em outra questão (folha ou lista) já a deixa em edição no ponto clicado; numa equação, abre o editor visual nela. Clique no vazio sai e tira a seleção; Esc sai; a barra de rolagem não encerra a edição. Adicionar insere abaixo do item selecionado ou, sem seleção, no fim, e a tela vai até o item novo. [Prompt 165](#prompt-165). |
| 23/12/2026 | 10:38:42 | botão de fechar edição; arrastar a questão pelo rótulo “Questão 1” durante a edição | `src/editor/inline-edit.js`, `src/editor/reorder.js`, `src/styles.css`, `README.md` | A questão ou o texto em edição mostra um × azul no canto que fecha a edição e guarda o que foi digitado (não aparece na pré-visualização nem na impressão). O rótulo “Questão 1” arrasta a questão durante a edição, que continua aberta no lugar novo. [Prompt 166](#prompt-166). |
| 23/12/2026 | 10:53:58 | equações só no editor visual; pendência com triângulo amarelo na lista e na folha; valor igual e automático na prova de múltipla escolha sem pontos à mostra | `src/editor/math-inline.js`, `src/editor/formula-panel.js`, `src/editor/math-visual-editor.js`, `src/editor/inline-edit.js`, `src/editor/outline.js`, `src/editor/sheet.js`, `src/editor/inspector.js`, `src/editor/document-tools.js`, `src/services.js`, `src/styles.css`, `tests/tools.test.js`, `README.md` | O LaTeX não aparece mais no meio do texto: clique, setas e `$` abrem o editor visual, e o código fica só na janela dele. Pendências aparecem como exclamação num triângulo amarelo na lista e ao lado do número da questão. Com todas as questões objetivas e os pontos ocultos, o valor da avaliação é repartido por igual automaticamente, e a pontuação da questão fica em cinza, sem edição. [Prompt 167](#prompt-167). |
| 23/12/2026 | 11:55:56 | janela do editor de equações à direita da equação em edição | `src/editor/formula-panel.js`, `README.md` | A janela abre logo à direita da equação, em uma ou duas colunas, e se afasta quando a equação cresce. Sem espaço à direita, fica abaixo ou acima, sem cobrir a equação. Continua podendo ser arrastada pelo título. [Prompt 168](#prompt-168). |
| 23/12/2026 | 11:58:37 | triângulo de pendência maior, fora da caixa da questão e com o motivo ao clicar | `src/editor/outline.js`, `src/styles.css`, `README.md` | O triângulo da folha ficou maior e fora da caixa: à esquerda da questão ou, na última coluna, à direita, para não cobrir o texto vizinho. Um clique nele (na folha ou na lista) abre um balão com tudo o que falta resolver, sem mudar a seleção nem a edição. [Prompt 169](#prompt-169). |
| 23/12/2026 | 11:59:39 | janela do editor de equações fora do espaço da questão, como na figura | `src/editor/formula-panel.js`, `README.md` | A janela abre à direita da caixa da questão, alinhada ao topo dela, sem cobrir o texto da questão. Sem espaço à direita, vai para a esquerda; em telas estreitas, abaixo ou acima da equação. [Prompt 170](#prompt-170). |
| 23/12/2026 | 12:14:40 | interface reorganizada conforme o modelo: menus, nomes, painéis, cores e melhorias de uso | `src/editor/view.js`, `src/editor/commands.js`, `src/editor/score-meter.js`, `src/editor/core.js`, `src/editor/ribbon.js`, `src/editor/outline.js`, `src/editor/inspector.js`, `src/editor/account.js`, `src/editor/answer-card.js`, `src/render.js`, `src/styles.css`, `README.md` | Abas Arquivo, Formatação, Inserir, Avaliação, Colaboração, Revisão e Exibir; nomes novos; barra de ícones; estrutura com pontos e situação de cada questão; propriedades em Avaliação, Questão e Página; indicador de pontuação; busca de comandos; modo foco; faixa compacta; um só indicador de salvamento; capa separada do cartão-resposta. [Prompt 171](#prompt-171). |
| 23/12/2026 | 12:33:58 | brasão vetorizado no cabeçalho, turma no cartão-resposta do simulado e assinatura do aluno | `src/assets/brasao-arnulpho-mattos.svg`, `src/render.js`, `src/header.js`, `src/editor/inspector.js`, `src/styles.css`, `README.md` | O brasão passou de imagem pequena para desenho vetorial, nítido em qualquer tamanho. No simulado, a turma fica na linha de "Cartão-resposta", com a mesma letra. Campo de assinatura abaixo do gabarito, entre os quatro marcadores. Leitura pelo celular conferida com 4, 20 e 45 questões. [Prompt 172](#prompt-172). |
| 23/12/2026 | 12:36:36 | corrigir o nome padrão da escola | `src/models.js`, `public/examples/avaliacao-final-comandos-eletricos.json` | Avaliações novas e a de exemplo saem com "EEEM Arnulpho Mattos". As já salvas não foram alteradas. [Prompt 173](#prompt-173). |
| 23/12/2026 | 14:16:10 | ferramentas ao lado da questão, seleção múltipla, central de revisão, modos de trabalho, modelos e ajustes de aparência | `src/editor/item-tools.js`, `src/editor/multi-select.js`, `src/editor/table-view.js`, `src/editor/page-thumbs.js`, `src/review.js`, `src/document-models.js`, `src/editor/outline.js`, `src/editor/check-find.js`, `src/editor/sheet.js`, `src/editor/view.js`, `src/styles.css`, `tests/`, `README.md` | Seções 2 a 6 da proposta e os itens de prioridade alta da seção 7. Ficaram de fora: biblioteca de cabeçalhos, avaliações adaptadas, comparação entre versões e tema escuro. [Prompt 174](#prompt-174). |
| 23/12/2026 | 15:16:20 | mais colunas no cartão-resposta | `src/card-layout.js`, `src/render.js`, `src/cardcode.js`, `src/editor/answer-card.js`, `src/styles.css`, `tests/card-layout.test.js`, `README.md` | Até 7 colunas, conforme a largura e o número de alternativas. Com mais colunas, o código de leitura vai para o alto do cartão. O código passou a comportar provas maiores (90 questões ou mais). [Prompt 175](#prompt-175). |
| 23/12/2026 | 15:16:20 | símbolo na borda para recolher os painéis laterais | `src/editor/core.js`, `src/editor/view.js`, `src/editor/inline-edit.js`, `src/styles.css`, `README.md` | Cada painel lateral tem uma aba com seta na borda, que recolhe e abre. [Prompt 176](#prompt-176). |
| 23/12/2026 | 21:37:33 | sistema de elaboração colaborativa de questões, com base em duas imagens e uma especificação | `supabase.sql`, `src/linking.js`, `src/question-text.js`, `src/question-editor.js`, `src/assembly.js`, `src/colaborador/`, `src/convite/boot.js`, `src/editor/sim-*.js`, `tests/`, `README.md` | Simulados com várias turmas: portal do professor em três painéis, Matriz de Cobertura, pendências, banco compartilhado, montagem e finalização das provas. Exige rodar o `supabase.sql` de novo. [Prompt 177](#prompt-177). |
| 24/12/2026 | 00:39:10 | instruções de preenchimento sempre abaixo do cartão-resposta | `src/render.js`, `src/styles.css`, `README.md` | O quadro "Preenchimento do cartão" fica sempre abaixo do cartão; com o código no alto, o título e as instruções ficam ao lado dele. [Prompt 178](#prompt-178). |
| 24/12/2026 | 00:56:21 | melhorar a organização automática das questões | `src/pack.js`, `src/organize.js`, `src/render.js`, `src/editor/organize-dialog.js`, `tests/organize.test.js`, `README.md` | Otimizar páginas passou a simular a prova inteira (milhares de arranjos), a contar a sobra de cada coluna e a dividir questões só de texto quando compensa. Em 6 provas de teste (66 páginas): método antigo 58 páginas e 2.034 mm em branco; novo, 50 páginas e 192 mm. [Prompt 179](#prompt-179). |
| 24/12/2026 | 02:13:21 | proposta em 13 imagens: central do simulado, planejamento, convites, revisão, impressão, resultados e menus | `src/central.js`, `src/editor/sim-*.js`, `src/editor/batch-print.js`, `src/editor/csv.js`, `src/assembly.js`, `src/question-text.js`, `src/cloud.js`, `src/styles.css`, `tests/central.test.js`, `README.md` | Central do simulado com oito etapas e menu em cinco módulos; reaproveitar simulado, valor por disciplina e distribuição de professores; convites e substituição; revisão com sugestão de vínculos; impressão em lote com conferência de gabaritos; notas e estatísticas do corretor. A sombra da folha saiu do PDF, que ficou menor e mais rápido. Não exige rodar o `supabase.sql` de novo. [Prompt 180](#prompt-180). |
| 24/12/2026 | 12:37:01 | diminuir as funcionalidades no início: sem estatísticas e sem nível das questões | `src/features.js`, `src/question-text.js`, `src/colaborador/`, `src/editor/sim-*.js`, `src/editor/ribbon.js`, `src/editor/commands.js`, `README.md` | Nível das questões, Análise da avaliação, Notas e estatísticas e a etapa de resultados ficaram escondidos. Os dados continuam guardados e `src/features.js` traz as telas de volta. [Prompt 181](#prompt-181). |
| 24/12/2026 | 12:47:34 | tela do professor e Central mais simples para os primeiros testes | `src/features.js`, `src/colaborador/app.js`, `src/editor/sim-area.js`, `src/editor/sim-hub.js`, `src/editor/sim-review.js`, `README.md` | Escondidos no link do professor: banco, pontuação, embaralhar e duplicar. Na Central: histórico, relatórios, categorias e conteúdos, acessos rápidos e sugestões de vínculo. "Meu progresso" ficou como estava. [Prompt 182](#prompt-182). |
| 24/12/2026 | 17:06:23 | simulado com capa e cartão-resposta: questões importadas em uma coluna | `src/document-models.js`, `src/assembly.js`, `src/editor/actions.js`, `src/editor/bank.js`, `src/editor/paste-dialog.js`, `src/editor/requests-dialog.js`, `tests/document-models.test.js`, `README.md` | Com capa e cartão, as questões que entram ficam com largura e alternativas em uma coluna. A questão nova deixou de copiar a largura inteira da capa e do cartão, e as importadas não entram mais entre o cartão e a quebra de página dele. [Prompt 183](#prompt-183). |
| 24/12/2026 | 17:21:54 | uma entrada só para os dois tipos de simulado | `src/editor/document-list.js`, `src/editor/actions.js`, `src/editor/sim-area.js`, `src/editor/sim-setup.js`, `README.md` | Em Nova avaliação, "Simulado de uma turma" cria a prova no editor e "Simulado para várias turmas" abre o planejamento na Central, com o nome já preenchido. [Prompt 184](#prompt-184). |
| 24/12/2026 | 17:43:23 | convite para colaborar no formato da imagem enviada | `src/invite-card.js`, `src/editor/invite-view.js`, `src/editor/sim-state.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/requests.js`, `src/styles.css`, `public/convite/`, `tests/requests.test.js`, `README.md` | O convite virou um cartão com o pedido, os três passos, o botão de acesso e o prazo. Um clique copia o cartão e abre o Gmail para colar. A versão em texto continua disponível. [Prompt 185](#prompt-185). |
| 24/12/2026 | 17:56:02 | Central de simulados mais simples, com próximo passo | `src/central.js`, `src/linking.js`, `src/features.js`, `src/editor/sim-area.js`, `src/editor/sim-area.css`, `src/editor/sim-hub.js`, `src/editor/sim-matrix.js`, `src/editor/sim-print.js`, `src/editor/sim-review.js`, `src/editor/sim-setup.js`, `src/editor/sim-state.js`, `src/editor/sim-views.js`, `tests/central.test.js`, `README.md` | O menu passou de 19 para 10 itens: Início, cinco passos numerados e consulta. O Início diz o que fazer agora. Pendências se juntou a Convidar professores e ao Quadro geral; os bancos e os cadastros viraram um item cada; filtros recolhidos; nomes mais claros. [Prompt 186](#prompt-186). |
| 24/12/2026 | 22:58:29 | Ferramentas do editor de provas para quem contribui com questões | `questao.html`, `vite.config.js`, `src/embed.js`, `src/questao/`, `src/question-studio.js`, `src/question-text.js`, `src/question-editor.css`, `src/requests.js`, `src/render.js`, `src/database.js`, `src/main.js`, `src/features.js`, `src/styles.css`, `src/colaborador/`, `src/convite/`, `src/editor/`, `tests/`, `README.md` | Quem contribui escreve direto na folha, com o editor de equações, imagens, tabelas e formatação do editor de provas; a formatação chega igual à prova; o texto virou opção ao lado; a pontuação saiu do link, do convite e da prévia. Mesma folha nos pedidos avulsos e na edição da Central. Questões recebidas passam a mostrar as equações desenhadas. [Prompt 187](#prompt-187). |
| 24/12/2026 | 23:21:25 | Pedido avulso: layout antigo de volta, com editor de equações e mais ferramentas de texto | `src/convite/app.js`, `src/convite/convite.css`, `src/equation-dialog.js`, `src/equation-dialog.css`, `src/equation-visual.js`, `src/editor/formula-panel.js`, `src/requests.js`, `src/question-text.js`, `README.md` | A página do pedido avulso volta ao quadro "Colar questão em texto", com os cartões e os botões + Imagem. Entram o editor visual de equações (janela que sobe de baixo no celular), sublinhado, símbolos, lista, tabela, texto de apoio, limpar formatação, desfazer e refazer. Sem pontuação. O portal do simulado continua com a folha. [Prompt 188](#prompt-188). |
| 24/12/2026 | 23:56:17 | Tipo de questão definido por quem pede; pontuação só no editor | `src/requests.js`, `src/linking.js`, `src/assembly.js`, `src/colaborador/app.js`, `src/convite/app.js`, `src/question-studio.js`, `src/editor/sim-setup.js`, `src/editor/sim-question.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `README.md` | O colaborador não muda mais o tipo de questão, no pedido avulso e no simulado. O formulário do simulado ganhou **Tipo de questão** por disciplina, no lugar do valor; o pedido avulso perdeu "Qualquer tipo" e os pontos. Os pontos do pedido e da questão não entram na prova: são definidos no editor. O tipo pedido no simulado fica nas observações da solicitação ("Tipo: Dissertativa"), sem mudança no banco. [Prompt 189](#prompt-189). |
| 25/12/2026 | 12:49:10 | Disciplinas ligadas a cursos e anos | `src/simulado.js`, `src/editor/exam-plan.js`, `src/editor/sim-setup.js`, `src/editor/actions.js`, `src/styles.css`, `tests/simulado.test.js`, `README.md` | Em Cadastros → Disciplinas, cada disciplina ganhou uma grade para marcar os cursos e anos em que é dada (`offers`). Planejar, Montar simulado e os vínculos dos professores mostram só as disciplinas do curso e ano; as sem nada marcado continuam aparecendo em todos, e uma disciplina que já tem questões pedidas não some. [Prompt 190](#prompt-190). |
| 25/12/2026 | 12:52:55 | Grupo Cadastrar no menu da Central de simulados | `src/editor/sim-area.js`, `src/editor/exam-plan.js`, `src/editor/requests-dialog.js`, `src/editor/sim-setup.js`, `src/editor/sim-state.js`, `src/icons.js`, `README.md` | O item único Cadastros saiu de Consultar. Logo abaixo entrou **Cadastrar**, com Professores, Cursos, Anos, Turmas e Disciplinas; cada item abre só o seu cadastro. [Prompt 191](#prompt-191). |
| 25/12/2026 | 12:52:55 | Filtros e ordem das turmas | `src/simulado.js`, `src/editor/sim-setup.js`, `src/editor/exam-plan.js`, `src/editor/sim-state.js`, `src/editor/sim-matrix.js`, `src/editor/sim-print.js`, `src/editor/sim-area.css`, `src/styles.css`, `tests/simulado.test.js`, `README.md` | Planejar ganhou filtros de curso e turno na lista de turmas; marcar todas vale só para as que aparecem. Em Cadastrar → Turmas, dá para mudar a ordem arrastando ou com as setas, e ela vale em Planejar, no Quadro geral e na impressão. [Prompt 192](#prompt-192). |
| 25/12/2026 | 13:05:01 | Central de simulados sem piscar ao atualizar a página | `index.html`, `src/main.js` | Com o endereço da Central, uma tela de espera cobre o editor desde o começo e sai quando a Central está desenhada (ou se ela não puder abrir). [Prompt 193](#prompt-193). |
| 25/12/2026 | 13:08:02 | Janela Cadastrar com abas | `src/editor/exam-plan.js`, `src/editor/sim-area.js`, `src/styles.css`, `README.md` | A janela aberta pelo grupo Cadastrar passa a se chamar "Cadastrar" e tem abas para alternar entre Professores, Cursos, Anos, Turmas e Disciplinas sem fechar. [Prompt 194](#prompt-194). |
| 25/12/2026 | 13:10:55 | Cadastro de professores: disciplina, ano e curso; lista recolhida | `src/simulado.js`, `src/editor/exam-plan.js`, `src/styles.css`, `tests/simulado.test.js`, `README.md` | O vínculo do professor é preenchido na ordem disciplina, ano e curso; o ano e o curso mostram só onde a disciplina é dada e se preenchem quando há uma opção só. Cada professor pode ser recolhido, e **Novo professor** recolhe os já cadastrados. [Prompt 195](#prompt-195). |
| 25/12/2026 | 13:27:19 | Disciplina do pedido de questões em lista igual às outras | `src/editor/requests-dialog.js` | No pedido avulso, o campo Disciplina era de digitar com sugestões, desenhadas pelo navegador em outro estilo. Virou uma lista com as disciplinas do cadastro e as categorias da prova; "Outra (digitar)…" abre um campo de texto. [Prompt 196](#prompt-196). |
| 25/12/2026 | 13:29:38 | Pedido de questões: curso e ano antes, filtrando as disciplinas | `src/simulado.js`, `src/editor/requests-dialog.js`, `src/styles.css`, `tests/simulado.test.js` | No pedido avulso, a ordem passa a ser prova, curso, ano e disciplina. A lista de disciplinas mostra só as marcadas para aquele curso e ano em Cadastrar → Disciplinas (e as que ainda não têm nada marcado). [Prompt 197](#prompt-197). |
| 25/12/2026 | 13:51:10 | Pedidos avulsos por turma, com página nova para quem responde | `src/request-classes.js`, `src/requests.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/editor/requests-dialog.js`, `src/editor/exam-plan.js`, `src/editor/inspector.js`, `src/editor/actions.js`, `src/cloud.js`, `src/main.js`, `src/icons.js`, `src/styles.css`, `tests/request-classes.test.js`, `README.md` | O pedido avulso passa a dizer as turmas, com a quantidade por turma. A página de quem responde segue a imagem: dados do pedido, um cartão por turma, progresso geral, dicas e Matriz de Cobertura. Pedidos em aberto sem turmas passam a valer para todas as turmas do curso (e do ano) quando o editor abre com a conta online. Questões do mesmo turno podem ser reaproveitadas e entram uma vez só na prova [Prompt 198](#prompt-198). |
| 25/12/2026 | 13:59:01 | Pedido avulso: turmas do curso pelo nome e tipo dentro da solicitação | `src/request-classes.js`, `src/editor/requests-dialog.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/request-classes.test.js`, `README.md` | Sai a faixa com curso, ano e disciplina, que repetia a solicitação; o tipo de questão fica ao lado do prazo. As turmas do curso são achadas mesmo quando o cadastro está sem curso ou ano, ou quando só aparecem em simulados. Pedido que continuar sem turmas mostra o motivo na lista de pedidos [Prompt 199](#prompt-199). |
| 25/12/2026 | 14:03:33 | Simulado novo com o layout antigo | `src/document-models.js`, `src/editor/document-list.js`, `src/editor/sim-hub.js`, `src/editor/sim-views.js`, `tests/document-models.test.js`, `README.md` | O simulado criado pelo menu (e o montado na Central) sai como o Simulado Técnico: sem a página de capa, cartão-resposta com instruções e bolinhas em quatro colunas na primeira folha, folha em duas colunas e margens de 1,27 cm. As questões continuam entrando em uma coluna de largura [Prompt 200](#prompt-200). |
| 25/12/2026 | 14:54:41 | Pedido avulso: questão atual indicada e questões prontas recolhidas | `src/convite/app.js`, `src/convite/convite.css`, `README.md` | O botão Equação só fica marcado com o cursor numa equação. O quadro mostra qual questão está sendo escrita ou editada (Questão 2 de 3) e some quando todas foram adicionadas. A questão pronta fica recolhida numa linha, com o gabarito; a incompleta fica aberta até ser resolvida [Prompt 201](#prompt-201). |
| 25/12/2026 | 15:04:50 | Pedido avulso: edição direta na prévia | `src/convite/live-preview.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/paste.js`, `tests/paste-check.test.js`, `README.md` | A prévia da questão é editável (enunciado, alternativas, gabarito, formatação, equações, tabela, texto de apoio) e fica igual ao quadro de texto. Letra sozinha na linha (“A)” com o texto embaixo) é reconhecida como alternativa [Prompt 202](#prompt-202). |
| 25/12/2026 | 15:12:19 | Pedido avulso: mesma largura ao editar uma questão pronta | `src/convite/convite.css` | O quadro de edição perdeu a moldura que estreitava o texto; a etiqueta marrom e uma linha no alto continuam indicando a edição [Prompt 203](#prompt-203). |
| 25/12/2026 | 15:20:43 | Pedido avulso: prévia na largura do quadro | `src/convite/convite.css` | A prévia perdeu a moldura tracejada e as folgas: ocupa a mesma largura do quadro de texto. A barra de rolagem dos botões não aparece mais por cima deles [Prompt 204](#prompt-204). |
| 25/12/2026 | 15:26:17 | Pedido avulso: todos os botões à vista com a prévia aberta | `src/convite/convite.css` | A barra de botões não vira mais uma linha só no celular: fica igual com a prévia aberta ou fechada [Prompt 205](#prompt-205). |
| 25/12/2026 | 15:29:07 | Pedido avulso: limpar o quadro e excluir questão pronta | `src/convite/app.js`, `src/convite/convite.css`, `README.md` | Botão Limpar no quadro (com Desfazer limpar) e Excluir também na questão recolhida, com confirmação [Prompt 206](#prompt-206). |
| 25/12/2026 | 15:34:24 | Pedido avulso: informações do pedido em linhas separadas | `src/convite/app.js`, `src/convite/convite.css` | Na tela inicial, "Pedido por" ocupa uma linha só dele. Na edição das questões, título do documento, questões solicitadas, tipo e prazo ficam cada um na sua linha [Prompt 207](#prompt-207). |
| 25/12/2026 | 15:39:52 | Pedido avulso: botão Cancelar no quadro | `src/convite/app.js`, `README.md` | Cancelar também na questão nova: volta para a página das turmas e pergunta antes se houver texto. Na edição, pergunta se algo foi mudado [Prompt 208](#prompt-208). |
| 25/12/2026 | 15:48:26 | Pedido avulso: situação da turma na linha do turno | `src/convite/convite.css` | No celular, a etiqueta da situação (Em elaboração, Pendente, Concluída) fica na mesma linha da turma e do turno [Prompt 209](#prompt-209). |
| 25/12/2026 | 16:43:58 | Pedido avulso: cinco alternativas no exemplo e na prévia em branco | `src/convite/app.js` | O exemplo do quadro de questão objetiva mostra as alternativas de a) a e), e a prévia em branco abre com cinco alternativas [Prompt 210](#prompt-210). |
| 25/12/2026 | 16:53:50 | Pedido avulso: seção Solicitações encerradas | `src/convite/app.js`, `src/convite/convite.css`, `README.md` | Abaixo do envio, os pedidos encerrados ficam recolhidos, com a etiqueta Atendida ou Expirada. Pedido com prazo vencido e sem envio deixa de poder ser respondido até o prazo ser prorrogado [Prompt 211](#prompt-211). |
| 25/12/2026 | 18:59:00 | Data nas solicitações encerradas | `src/convite/app.js`, `src/convite/convite.css`, `README.md` | O cartão de cada solicitação encerrada mostra a data sem precisar abrir: "Enviada em" nas atendidas e "Prazo terminou em" nas expiradas [Prompt 212](#prompt-212). |
| 25/12/2026 | 19:00:52 | Datas de recebimento e entrega nas solicitações encerradas | `src/convite/app.js`, `README.md` | O cartão mostra "Recebida em" e "Entregue em"; nas expiradas, "Recebida em" e "Não entregue · prazo até" [Prompt 213](#prompt-213). |
| 25/12/2026 | 19:36:53 | Otimizar páginas: divisão só dentro da mesma página | `src/pack.js`, `src/organize.js`, `src/render.js`, `src/editor/organize-dialog.js`, `src/editor/inspector.js`, `src/editor/actions.js`, `src/question-text.js`, `tests/organize.test.js`, `README.md` | Questões sem figura nem tabela podem ser divididas entre as colunas, nunca entre páginas (`layout.splitColumns`); equação e discursiva deixam de impedir [Prompt 214](#prompt-214). |
| 25/12/2026 | 19:36:53 | Zoom na barra de cima e letra alinhada ao texto | `src/editor/sheet.js`, `src/styles.css`, `README.md` | Zoom de volta ao meio da barra acima da folha; caixinha da letra da alternativa centrada na linha do texto, sem ficar mais alta que o começo da outra coluna [Prompt 215](#prompt-215). |
| 25/12/2026 | 19:52:40 | Rascunho do convite igual em todos os aparelhos | `supabase.sql`, `src/convite/draft-merge.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/draft-merge.test.js`, `tests/simulados-sql.test.js`, `README.md` | O rascunho passa a ficar também no servidor, ligado ao link, e as mudanças de dois aparelhos são juntadas. **Precisa rodar o `supabase.sql` de novo** [Prompt 216](#prompt-216). |
| 25/12/2026 | 19:56:50 | Botão da estrutura saiu da barra da esquerda | `src/editor/outline.js`, `src/editor/view.js` | A estrutura da avaliação abre e fecha pela borda do painel, pelo botão no topo dele e pela aba Exibir [Prompt 217](#prompt-217). |
| 25/12/2026 | 20:00:25 | Elementos na aba Inserir | `src/editor/ribbon.js`, `src/editor/sheet.js`, `src/editor/image-tools.js`, `src/icons.js`, `src/styles.css`, `README.md` | Cada item da janela Inserir elemento virou um botão da aba Inserir; saiu o botão azul acima da folha (a janela continua na busca de comandos) [Prompt 218](#prompt-218). |
| 25/12/2026 | 20:05:10 | Novo pedido: turma e filtros | `src/request-classes.js`, `src/editor/requests-dialog.js`, `src/editor/exam-plan.js`, `src/editor/actions.js`, `src/styles.css`, `tests/request-classes.test.js`, `README.md` | Curso, ano, disciplina e turma se filtram entre si pelas turmas cadastradas; dá para começar pela turma; botão em Cadastrar → Disciplinas exclui as que não têm turma cadastrada [Prompt 219](#prompt-219). |
| 25/12/2026 | 20:29:43 | Editor no celular | `src/editor/phone.css`, `src/editor/phone.js`, `src/editor/view.js`, `src/editor/sheet.js`, `src/editor/ribbon.js`, `src/editor/actions.js`, `src/editor/inspector.js`, `src/editor/sim-area.js`, `src/main.js`, `index.html`, `README.md` | Barras numa linha, folha ajustada à largura, painéis por cima da folha, menu embaixo, modo Questões com letra maior; banco e Central de simulados arrumados para tela pequena [Prompt 220](#prompt-220). |
| 25/12/2026 | 20:55:40 | Vínculos do professor filtrados | `src/request-classes.js`, `src/editor/exam-plan.js`, `src/editor/phone.css`, `src/styles.css`, `tests/request-classes.test.js`, `README.md` | Disciplina, ano e curso se filtram entre si e só mostram o que tem turma cadastrada; listas com o nome em cima, como no Novo pedido; botão Limpar [Prompt 221](#prompt-221). |
| 25/12/2026 | 20:56:04 | Botão Cadastros | `src/editor/ribbon.js`, `src/editor/actions.js`, `src/editor/commands.js`, `README.md` | Botão novo na aba Colaboração (e na busca de comandos) que abre os cadastros direto [Prompt 222](#prompt-222). |
| 25/12/2026 | 21:15:52 | Aba Cadastros | `src/editor/ribbon.js`, `src/editor/actions.js`, `src/editor/commands.js`, `README.md` | Cadastros virou uma aba depois de Colaboração, com botões para Professores, Cursos, Anos, Turmas e Disciplinas; saiu o botão de Colaboração [Prompt 223](#prompt-223). |
| 25/12/2026 | 21:17:53 | Vínculo mostra todos os cursos | `src/request-classes.js`, `src/editor/exam-plan.js`, `tests/request-classes.test.js`, `README.md` | O vínculo do professor só mostrava cursos com turma ligada; agora mostra todos os do cadastro e filtra pelos cursos e anos das disciplinas. Turma sem curso marcado é reconhecida pelo código do nome (AID, ELT) [Prompt 224](#prompt-224). |
| 25/12/2026 | 21:19:42 | Turnos: só Matutino e Vespertino | `src/linking.js`, `src/assembly.js`, `tests/assembly.test.js` | Noturno e Integral saíram das listas de turno (cadastro de turmas e Planejar) e do reconhecimento pelo nome da turma [Prompt 225](#prompt-225). |
| 25/12/2026 | 21:23:41 | Turmas no vínculo do professor | `src/request-classes.js`, `src/simulado.js`, `src/editor/exam-plan.js`, `src/editor/sim-setup.js`, `src/editor/sim-hub.js`, `tests/`, `README.md` | Cada vínculo tem as turmas cadastradas para marcar (nenhuma marcada = todas); marcar uma turma preenche curso e ano. O simulado sugere antes quem dá aula nas turmas da prova [Prompt 226](#prompt-226). |
| 25/12/2026 | 21:23:41 | Borda no professor em edição | `src/editor/exam-plan.js`, `src/styles.css` | O cartão do professor que está sendo editado fica com a borda mais escura [Prompt 227](#prompt-227). |
| 25/12/2026 | 21:31:32 | Convite: dicas em cima e progresso em faixa | `src/convite/app.js`, `src/convite/convite.css` | No computador, Dicas importantes ocupa toda a largura e, embaixo, Progresso geral vira uma faixa também na largura toda; no celular nada muda [Prompt 228](#prompt-228). |
| 25/12/2026 | 21:35:59 | Turmas em ordem alfabética | `src/simulado.js`, `src/editor/exam-plan.js`, `tests/simulado.test.js`, `README.md` | As turmas do cadastro ficam em ordem alfabética em todas as telas; quem mudar a ordem com as setas ou arrastando pode voltar com um botão [Prompt 229](#prompt-229). |
| 25/12/2026 | 21:37:55 | Marcar a turma preenche o vínculo | `src/request-classes.js`, `src/editor/exam-plan.js`, `tests/request-classes.test.js` | Marcar uma turma no vínculo do professor preenche os campos vazios: curso, ano e, se só uma combinar, a disciplina; se houver mais de uma, avisa para escolher [Prompt 230](#prompt-230). |
| 25/12/2026 | 21:42:31 | Turmas sempre em ordem alfabética | `src/class-order.js`, `src/simulado.js`, `src/requests.js`, `src/request-classes.js`, `src/editor/`, `src/convite/app.js`, `src/colaborador/app.js`, `src/corretor/app.js`, `src/styles.css`, `tests/`, `README.md` | Todas as listas de turmas (cadastro, pedidos, convite, simulados, colaborador e corretor) usam a ordem alfabética; saíram as setas e o arrastar do cadastro [Prompt 231](#prompt-231). |
| 25/12/2026 | 22:09:09 | Vínculo: ano e curso só ao procurar turmas | `src/editor/exam-plan.js`, `src/request-classes.js`, `src/simulado.js`, `src/styles.css`, `src/editor/phone.css`, `tests/`, `README.md` | Com as turmas escolhidas, o vínculo mostra só a disciplina e as turmas; Mudar turmas traz de volta o ano e o curso, que só servem para achar as turmas. A sugestão de professor usa o curso e o ano de cada turma marcada [Prompt 232](#prompt-232). |
| 25/12/2026 | 22:21:46 | Linha mais escura entre as turmas | `src/styles.css` | No celular, o cadastro de turmas separa uma turma da outra com uma linha mais escura e mais grossa [Prompt 233](#prompt-233). |
| 25/12/2026 | 22:25:11 | Convite no celular: dicas antes do progresso | `src/convite/convite.css` | No celular, Dicas importantes também fica acima de Progresso geral [Prompt 234](#prompt-234). |
| 26/12/2026 | 00:00:53 | Recuperação nos pedidos avulsos | `src/request-classes.js`, `src/requests.js`, `src/editor/requests-dialog.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/styles.css`, `tests/request-classes.test.js` | Cada linha do pedido escolhe Prova regular, Recuperação ou as duas; o convite mostra a etiqueta, deixa aproveitar questões entre regular e recuperação de turnos diferentes (também de pedidos já enviados) e avisa se repetir as do mesmo turno [Prompt 235](#prompt-235). |
| 26/12/2026 | 00:07:13 | Turma e turno na linha de baixo | `src/convite/app.js`, `src/convite/convite.css` | No convite, ao abrir uma turma, o nome dela e o turno ficam sempre abaixo da disciplina [Prompt 236](#prompt-236). |
| 26/12/2026 | 00:12:41 | Recuperação em vermelho | `src/convite/app.js`, `src/convite/convite.css` | No convite, a palavra Recuperação aparece em vermelho na etiqueta, nos cartões, nas abas, no título e na Matriz de Cobertura [Prompt 237](#prompt-237). |
| 26/12/2026 | 02:19:06 | Regular e recuperação lado a lado | `src/convite/app.js`, `src/convite/convite.css`, `README.md` | No convite, a prova regular e a recuperação da mesma disciplina ficam no mesmo quadro, em duas colunas, com uma turma por linha e cartões mais estreitos no celular [Prompt 238](#prompt-238). |
| 26/12/2026 | 02:26:29 | Textos alinhados entre regular e recuperação | `src/convite/app.js`, `src/convite/convite.css` | No convite, turno, situação, prova, quantidade, barra e botão ficam na mesma altura nas duas colunas; no celular, a situação fica sempre abaixo do turno [Prompt 239](#prompt-239). |
| 26/12/2026 | 14:21:03 | Questões aproveitadas no convite | `src/convite/question-sets.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/question-sets.test.js`, `README.md` | Faixa com letra e cor mostra quais turmas podem usar as mesmas questões; botão para usar as questões do conjunto direto no cartão; totais de questões solicitadas e a elaborar [Prompt 240](#prompt-240). |
| 26/12/2026 | 14:31:29 | Correção vale para as cópias da questão | `src/convite/twins.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/twins.test.js`, `README.md` | No convite, mudar uma questão usada em mais de uma turma (texto, gabarito, imagem ou resposta esperada) atualiza as outras; um aviso permite mudar só a turma atual [Prompt 241](#prompt-241). |
| 26/12/2026 | 14:37:58 | Tabelas da Matriz com o mesmo tamanho | `src/convite/app.js`, `src/convite/convite.css` | Na Matriz de Cobertura do convite, todas as tabelas têm as mesmas colunas e cabem na janela do celular; (recuperação) passou para o título da tabela [Prompt 242](#prompt-242). |
| 26/12/2026 | 14:42:43 | Turnos coloridos na Matriz | `src/convite/app.js`, `src/convite/convite.css` | Na Matriz de Cobertura do convite, Matutino e Vespertino usam as mesmas etiquetas coloridas dos cartões [Prompt 243](#prompt-243). |
| 26/12/2026 | 14:45:40 | Cartões da prova regular na cor do turno | `src/convite/app.js`, `src/convite/question-sets.js`, `src/convite/convite.css`, `tests/question-sets.test.js` | No convite com recuperação, o cartão da prova regular fica verde no matutino e azul no vespertino; a faixa das questões segue a mesma cor na recuperação que as aproveita [Prompt 244](#prompt-244). |
| 26/12/2026 | 14:48:47 | Cor do turno só na faixa das questões | `src/convite/app.js`, `src/convite/convite.css` | No convite, a cor do turno fica só na faixa Questões A, Questões B…; fundo e borda do cartão voltam ao que eram [Prompt 245](#prompt-245). |
| 26/12/2026 | 14:59:10 | Letra própria para a recuperação com questões diferentes | `src/convite/question-sets.js`, `tests/question-sets.test.js` | No convite, a recuperação com questões próprias recebe uma nova letra mesmo quando a prova regular do outro turno ainda está vazia [Prompt 246](#prompt-246). |
| 26/12/2026 | 19:46:38 | Turma nova só muda de lugar quando está completa | `src/editor/exam-plan.js`, `README.md` | No cadastro de turmas, a turma recém-adicionada fica no fim da lista até ter nome, curso, ano e turno; então vai para a ordem alfabética. O turno tirado do nome aparece na hora [Prompt 247](#prompt-247). |
| 26/12/2026 | 19:46:38 | Central de convites refeita | `src/editor/invite-center.js` (novo), `src/editor/exam-plan.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/editor/core.js`, `src/main.js`, `src/simulado.js`, `src/styles.css`, `tests/invite-center.test.js` (novo), `README.md` | Duas partes com cor (Falta avisar e Aguardando as questões), turmas na cor do turno, situação e prazo de cada professor, Marcar todos, textos mais simples; marcar não redesenha a lista; a aba carrega sozinha na primeira abertura; prazos diferentes não são trocados sem querer. Referências: tabler/tabler e satnaing/shadcn-admin [Prompt 248](#prompt-248). |
| 26/12/2026 | 20:05:56 | Pedidos e Central de convites sem repetição | `src/editor/requests-dialog.js`, `src/editor/invite-center.js`, `src/styles.css`, `README.md` | Pedidos fica só com as questões da prova (sem botão Convite, situação do convite e lista de pessoas); criar um pedido leva à Central, onde ficam todos os avisos e os Links de acesso (validade, trocar link, cancelar acesso) [Prompt 249](#prompt-249). |
| 26/12/2026 | 20:12:30 | Abas com nomes mais claros | `src/editor/exam-plan.js`, `src/editor/invite-center.js`, `src/editor/requests-dialog.js`, `src/simulado.js`, `src/styles.css`, `README.md` | "Pedidos" passa a "Questões pedidas" e "Central de convites" a "Avisar professores", nas abas, nos avisos e no README [Prompt 250](#prompt-250). |
| 26/12/2026 | 20:19:58 | Uma aba só para os pedidos | `src/editor/invite-center.js`, `src/editor/requests-dialog.js`, `src/editor/exam-plan.js`, `src/editor/actions.js`, `src/simulado.js`, `src/styles.css`, `README.md` | "Questões pedidas" e "Avisar professores" viram a aba Pedidos: Questões que chegaram, Falta avisar, Aguardando as questões, Finalizados e Links de acesso; editar, mudar prazo e cancelar ficam em cada pedido; a tela se atualiza sozinha sem perder o que estava aberto [Prompt 251](#prompt-251). |
| 26/12/2026 | 20:37:42 | Envio automático dos convites pelo Gmail | `src/mail-script.js` (novo), `src/editor/auto-mail.js` (novo), `src/cloud.js`, `src/editor/invite-center.js`, `src/editor/invite-view.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/main.js`, `src/styles.css`, `tests/mail-script.test.js` (novo), `README.md` | Script do Google Apps Script com passo a passo no editor; Enviar e-mails manda os convites marcados, um por um, e quem falhar continua em Falta avisar; o script só aceita a conta dona e só escreve para e-mails do cadastro de convites [Prompt 252](#prompt-252). |
| 26/12/2026 | 21:09:39 | Avisos no passo a passo do envio automático | `src/editor/auto-mail.js`, `src/cloud.js`, `src/styles.css`, `README.md` | Destaque para "Qualquer pessoa" (sem "com Conta do Google"), para as duas caixas da autorização e para conferir a conta; a mensagem de erro cita os mesmos pontos [Prompt 253](#prompt-253). |
| 26/12/2026 | 21:10:58 | Botão repetido fora da aba Colaboração | `src/editor/ribbon.js`, `README.md` | Conta e sincronização sai da aba Colaboração: o botão da conta, no canto superior direito, abre a mesma janela [Prompt 254](#prompt-254). |
| 26/12/2026 | 21:15:41 | Cadastros com as cores da aba Pedidos | `src/editor/exam-plan.js`, `src/styles.css` | Aba escolhida e contagens em azul, texto de ajuda com faixa azul, turmas e turnos em verde (matutino) e azul (vespertino), listas em cartões [Prompt 255](#prompt-255). |
| 26/12/2026 | 21:15:41 | Editar e Excluir em cada professor do cadastro | `src/editor/exam-plan.js`, `src/styles.css`, `src/editor/phone.css`, `README.md` | Cartão no estilo das questões do convite: faixa colorida, nome, e-mail, resumo dos vínculos, Editar/Concluir e Excluir; os professores começam recolhidos; laranja quando falta o e-mail ou o vínculo [Prompt 256](#prompt-256). |
| 26/12/2026 | 21:17:57 | Prazos no horário de Brasília | `src/clock.js` (novo), `supabase.sql`, `src/requests.js`, `src/linking.js`, `src/convite/app.js`, `src/colaborador/app.js`, `src/corretor/app.js`, `src/editor/*.js` (datas), `tests/clock.test.js` (novo), `README.md` | O banco virava o dia às 21:00 (horário de Londres) e os links venciam três horas antes; agora o dia vira à 0:00 de Brasília no banco e na tela. Precisa rodar os comandos novos do `supabase.sql` [Prompt 257](#prompt-257). |
| 26/12/2026 | 21:19:23 | Progresso da prova regular e da recuperação separados | `src/editor/exam-plan.js`, `src/styles.css`, `README.md` | No Painel do simulado, cada prova tem o seu total, barra, contadores e disciplinas; sem recuperação, continua como era [Prompt 258](#prompt-258). |
| 26/12/2026 | 21:19:23 | Cadastros fora da janela Pedidos de questões | `src/editor/exam-plan.js`, `src/editor/actions.js`, `src/editor/requests-dialog.js`, `src/editor/sim-area.js`, `README.md` | Ficam só Painel do simulado e Pedidos; os cadastros abrem pela aba Cadastros da faixa; Abrir cadastros, em Montar simulado, ganhou Voltar ao simulado, sem perder as escolhas [Prompt 259](#prompt-259). |
| 26/12/2026 | 21:33:04 | Disciplinas organizadas por curso e ano | `src/editor/disciplines-tab.js` (novo), `src/editor/exam-plan.js`, `src/simulado.js`, `src/main.js`, `src/styles.css`, `tests/simulado.test.js`, `README.md` | Em Cadastros → Disciplinas, escolhe-se o curso e o ano e adicionam-se as disciplinas dali; nome repetido usa a mesma disciplina; o X tira só daquele lugar; as sem curso e ano ficam à parte [Prompt 260](#prompt-260). |
| 26/12/2026 | 21:34:09 | Editar e Excluir em cada turma do cadastro | `src/editor/exam-plan.js`, `src/styles.css`, `README.md` | Cada turma num cartão com curso, ano e turno; Editar abre os campos, Excluir pergunta antes; faixa verde (matutino), azul (vespertino) ou laranja (falta algum campo) [Prompt 261](#prompt-261). |
| 26/12/2026 | 21:37:10 | Painel desconta a questão importada que foi excluída da prova | `src/simulado.js`, `src/editor/exam-plan.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/styles.css`, `tests/simulado.test.js`, `README.md` | Elaboradas, recebidas, aprovadas e importadas diminuem; aparecem "excluída da prova" e "Falta questão"; restaurar ou desfazer devolve a conta; em Ver questões há Importar de novo [Prompt 262](#prompt-262). |
| 26/12/2026 | 21:42:01 | Importar de novo no lugar de Importada; barras principais azuis | `src/editor/requests-dialog.js`, `src/editor/exam-plan.js`, `src/styles.css` | Na questão excluída da prova, o botão fica no lugar da etiqueta; no Painel do simulado, a barra do total é azul (recebidas) e azul-clara (em elaboração) e só as das disciplinas têm verde e amarelo [Prompt 263](#prompt-263). |
| 26/12/2026 | 21:47:32 | Editar pedidos já finalizados e avisar das questões adicionais | `src/extra-requests.js`, `src/requests.js`, `src/invite-card.js`, `src/editor/requests-dialog.js`, `src/editor/invite-center.js`, `src/editor/exam-plan.js`, `src/editor/actions.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | Editar no pedido entregue pede questões a mais num pedido adicional ligado ao original, no mesmo link; o e-mail e a página da pessoa dizem que são questões adicionais; repõe as rejeitadas ou excluídas, ou diminui o pedido [Prompt 264](#prompt-264). |
| 26/12/2026 | 21:52:14 | Disciplinas com uma coluna por ano | `src/editor/disciplines-tab.js`, `src/editor/exam-plan.js`, `src/styles.css`, `README.md` | Os cursos ficam fixos no alto; cada ano é uma coluna com as disciplinas, o campo para adicionar e a lista das já cadastradas [Prompt 265](#prompt-265). |
| 26/12/2026 | 21:52:14 | Editar e Excluir em Cursos e Anos | `src/editor/exam-plan.js`, `src/styles.css`, `README.md` | Cada curso e cada ano num cartão, como os professores e as turmas; excluir sempre pergunta antes [Prompt 266](#prompt-266). |
| 26/12/2026 | 21:52:14 | Turmas em colunas por turno | `src/editor/exam-plan.js`, `src/styles.css`, `README.md` | Uma coluna para o Matutino e outra para o Vespertino; a turma nova fica em Para completar até ter todos os campos [Prompt 267](#prompt-267). |
| 26/12/2026 | 21:53:39 | Botão Voltar embaixo na página da pessoa | `src/convite/app.js`, `src/convite/convite.css` | Sai o "Todas as turmas" do topo; "Voltar" fica embaixo do quadro da turma e dá lugar a "Voltar para enviar" quando tudo está pronto [Prompt 268](#prompt-268). |
| 26/12/2026 | 21:55:41 | Turno na sugestão de usar questões de outra turma | `src/convite/app.js`, `src/convite/convite.css` | O botão "Usar as questões da…" mostra a etiqueta Matutino ou Vespertino da turma de origem, na cor do turno [Prompt 269](#prompt-269). |
| 26/12/2026 | 23:09:56 | Recolher as partes de Pedidos; turma e recuperação ao pedir mais questões | `src/extra-requests.js`, `src/editor/requests-dialog.js`, `src/editor/invite-center.js`, `src/editor/exam-plan.js`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | Tocar no título recolhe Aguardando as questões e as outras partes; em Editar pedido entregue, escolhem-se as turmas e a avaliação das questões a mais, e a turma das já entregues quando falta [Prompt 270](#prompt-270). |
| 26/12/2026 | 23:13:07 | Etiquetas de turma na cor do turno | `src/editor/class-tags.js`, `src/editor/invite-center.js`, `src/editor/exam-plan.js`, `src/editor/requests-dialog.js`, `src/styles.css`, `README.md` | Matutino verde e Vespertino azul no Painel do simulado, nos pedidos entregues, em Editar pedido e em Novo pedido [Prompt 271](#prompt-271). |
| 26/12/2026 | 23:20:19 | Convite só com o botão de enviar pelo Gmail | `src/editor/invite-view.js`, `src/editor/invite-center.js`, `src/invite-card.js`, `src/requests.js`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | Com o envio automático ligado, saem a prévia, as cópias e o envio manual; dois pedidos da mesma prova contam como uma avaliação no convite [Prompt 272](#prompt-272). |
| 26/12/2026 | 23:33:26 | Questões já enviadas junto do pedido adicional | `src/extra-requests.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/extra-requests.test.js`, `README.md` | Na página da pessoa, o pedido adicional lista as questões já enviadas da mesma disciplina, por turma, com a situação; aparecem também na tela de escrever [Prompt 273](#prompt-273). |
| 26/12/2026 | 23:36:45 | Adicionais do mesmo curso e ano num quadro só | `src/extra-requests.js`, `src/convite/app.js`, `tests/extra-requests.test.js`, `README.md` | Na página da pessoa, pedidos adicionais da mesma prova, disciplina, curso e ano aparecem juntos; a prova repetida conta uma vez no topo e no envio [Prompt 274](#prompt-274). |
| 26/12/2026 | 23:46:43 | Questões já enviadas dentro do cartão da turma | `src/convite/app.js`, `src/convite/convite.css`, `src/icons.js`, `README.md` | No pedido adicional, a turma que já tem questões enviadas aparece com elas bloqueadas; sem nada a mais, num cartão só de consulta [Prompt 275](#prompt-275). |
| 26/12/2026 | 23:51:33 | Enviadas entram nas letras (A, B…) e cartões alinhados | `src/convite/app.js`, `src/convite/question-sets.js`, `src/convite/convite.css`, `tests/question-sets.test.js`, `README.md` | A turma que já enviou fica com a letra do conjunto e as questões dela servem para a recuperação do outro turno; todo cartão do quadro tem a faixa de cima, sem deformar [Prompt 276](#prompt-276). |
| 26/12/2026 | 23:52:49 | Progresso da turma já atendida e textos alinhados | `src/convite/app.js`, `src/convite/convite.css`, `README.md` | O cartão bloqueado mostra a contagem, a porcentagem e a barra completa em verde, com contagem, barra e botão na mesma altura do cartão ao lado [Prompt 277](#prompt-277). |
| 27/12/2026 | 00:45:43 | Barra de progresso em Pedidos e renovação do link vencido | `src/editor/class-progress.js`, `src/editor/invite-center.js`, `src/editor/exam-plan.js`, `src/editor/actions.js`, `src/styles.css`, `README.md` | Barra do conjunto e por turma, contando as já importadas; link vencido se renova no próprio cartão, com o mesmo endereço [Prompt 278](#prompt-278). |
| 27/12/2026 | 01:21:29 | Progresso e pedidos numa lista só | `src/editor/class-progress.js`, `src/editor/invite-center.js`, `src/styles.css`, `README.md` | Em Aguardando as questões, "Progresso por turma" e "O que foi pedido" viraram "Pedidos por turma"; os botões aparecem ao tocar na turma [Prompt 279](#prompt-279). |
| 27/12/2026 | 01:28:47 | Página da pessoa mostra a questão que falta | `src/extra-requests.js`, `src/editor/requests-dialog.js`, `src/editor/class-progress.js`, `src/editor/exam-plan.js`, `src/editor/invite-center.js`, `src/editor/actions.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | O editor anota no pedido a questão importada que foi excluída da prova; o cartão da turma mostra 2 / 3 e "Falta 1". Botão "Pedir a que falta" no painel e em Pedidos [Prompt 280](#prompt-280). |
| 27/12/2026 | 01:38:13 | Cópia de questão excluída da prova não conta | `src/requests.js`, `src/convite/app.js`, `tests/requests.test.js`, `README.md` | A recuperação que aproveitou uma questão depois excluída da prova volta a mostrar que falta uma; a nova questão B entra no lugar da cópia [Prompt 281](#prompt-281). |
| 27/12/2026 | 01:41:03 | Botão Voltar de novo no topo da página da turma | `src/convite/app.js`, `src/convite/convite.css` | "Voltar" fica acima do quadro da turma, sempre visível ali; "Voltar para enviar" continua embaixo quando tudo está pronto [Prompt 282](#prompt-282). |
| 27/12/2026 | 01:45:28 | Prova regular sempre antes da recuperação | `src/requests.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/requests.test.js` | Em cada disciplina, a regular vem primeiro na matriz, no resumo do envio, nos pedidos e nos e-mails; na matriz, curso e série ficam embaixo da disciplina [Prompt 283](#prompt-283). |
| 27/12/2026 | 01:51:03 | Painel do simulado e Pedidos numa tela só | `src/editor/exam-plan.js`, `src/editor/invite-center.js`, `src/editor/class-progress.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/editor/core.js`, `src/styles.css`, `README.md` | Saem as abas, os cinco contadores e a segunda lista de turmas; o resumo da prova fica no topo, com uma contagem só (enviadas); parte nova Falta questão [Prompt 284](#prompt-284). |
| 27/12/2026 | 11:46:51 | E-mail do pedido refeito para o celular e só com o que é novo | `src/invite-card.js`, `src/requests.js`, `src/simulado.js`, `src/editor/requests-dialog.js`, `src/editor/sim-state.js`, `tests/requests.test.js`, `tests/extra-requests.test.js`, `tests/request-classes.test.js`, `README.md` | Um quadro por avaliação, com uma linha por turma na cor do turno; sem a moldura lateral; com questões adicionais, o aviso leva só elas; sem nada novo, vira lembrete [Prompt 285](#prompt-285). |
| 27/12/2026 | 11:58:36 | Questões que faltam separadas das adicionais | `src/extra-requests.js`, `src/requests.js`, `src/invite-card.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/editor/invite-center.js`, `src/editor/requests-dialog.js`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | No e-mail, na página do professor e em Pedidos, as que repõem ou completam o pedido anterior aparecem à parte das questões a mais [Prompt 286](#prompt-286). |
| 27/12/2026 | 13:30:06 | Dispensar as questões que faltam sem mexer nas adicionais | `src/extra-requests.js`, `src/editor/requests-dialog.js`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | Ao editar o pedido, um campo para as que faltam e outro para as adicionais; as dispensadas saem do aviso e deixam de contar como falta no pedido original [Prompt 287](#prompt-287). |
| 27/12/2026 | 14:00:54 | Pedidos não atendidos à mostra, para pedir de novo ou dispensar | `src/editor/unmet.js`, `src/extra-requests.js`, `src/requests.js`, `src/editor/invite-center.js`, `src/editor/requests-dialog.js`, `src/editor/class-progress.js`, `src/editor/actions.js`, `src/main.js`, `src/convite/app.js`, `src/styles.css`, `tests/extra-requests.test.js`, `README.md` | Antes do aviso, o editor lista por turma o que não chegou, com **Pedir de novo** e **Não preciso mais**; o mesmo nas questões rejeitadas ou excluídas da prova [Prompt 288](#prompt-288). |
| 27/12/2026 | 14:08:04 | Página do professor acompanha o que foi dispensado, rejeitado ou pedido de novo | `src/convite/app.js`, `src/convite/convite.css`, `src/extra-requests.js`, `src/simulado.js`, `src/editor/class-progress.js`, `tests/extra-requests.test.js`, `tests/simulado.test.js`, `README.md` | A tela de escrever separa as que faltam das adicionais; rejeitada não conta como entregue; com a página aberta, aparece o aviso O pedido mudou [Prompt 289](#prompt-289). |
| 27/12/2026 | 14:29:34 | Pedidos e cadastros testados de ponta a ponta e com o mesmo estilo em todas as telas | `src/styles.css`, `src/convite/convite.css`, `src/editor/ribbon.js` | Um só azul nos botões principais do editor e um só na página do professor; um só vermelho para excluir, rejeitar e cancelar; no celular, os botões de Montar simulado não saem mais cortados, o título da revisão usa a largura toda e o Novo pedido cabe em telas de 320 px; textos cinza mais legíveis; descrição de Solicitar questões atualizada. [Prompt 290](#prompt-290). |
| 27/12/2026 | 14:49:59 | Central de simulados arrumada para o celular | `src/editor/phone.css`, `src/editor/sim-area.js`, `src/editor/sim-area.css` | No celular, as tabelas viram cartões com todos os botões à vista; os detalhes do quadro geral abrem por cima, sem espremer o quadro nem esconder a célula tocada; o Banco de questões cabe na tela; botões e campos maiores; o menu mostra sempre a etapa atual [Prompt 291](#prompt-291). |
| 27/12/2026 | 14:56:19 | PDF gerado pelo celular não sai mais em branco nem fora do formato | `src/editor/batch-print.js`, `src/editor/print-wait.js`, `src/editor/actions.js`, `src/editor/view.js` | No celular, as folhas preparadas ficam prontas até a pessoa voltar a tocar na tela, porque o navegador pode pedi-las de novo ao mudar papel ou páginas [Prompt 292](#prompt-292). |
| 27/12/2026 | 15:33:46 | Pedidos de questões mais enxutos: ícones com descrição e detalhes recolhidos | `src/editor/tips.js`, `src/editor/invite-center.js`, `src/editor/unmet.js`, `src/editor/exam-plan.js`, `src/icons.js`, `src/main.js`, `src/styles.css` | Só a ação principal tem texto; as outras são ícones com descrição ao passar o mouse, pelo teclado ou segurando o dedo; os detalhes de cada professor ficam atrás de uma seta [Prompt 293](#prompt-293). |
| 27/12/2026 | 15:38:36 | Pedidos de questões em abas: Chegaram, Falta questão, Falta avisar e Aguardando | `src/editor/invite-center.js`, `src/editor/actions.js`, `src/editor/requests-dialog.js`, `src/styles.css` | Uma aba por tarefa, com a quantidade; a janela abre na primeira com algo a fazer, aba vazia não aparece e o número fica vermelho quando há atraso [Prompt 294](#prompt-294). |
| 27/12/2026 | 16:06:11 | Links de acesso e Central de simulados mais simples | `src/editor/invite-center.js`, `src/editor/sim-*.js`, `src/editor/sim-area.css`, `src/editor/phone.css`, `src/styles.css` | Links viram aba; na Central, abas com contagem, ações secundárias em ícones com descrição, explicações e partes recolhidas [Prompt 295](#prompt-295). |
| 27/12/2026 | 16:49:49 | Botão Imagem no quadro de escrever questão | `src/convite/app.js`, `src/convite/draft-merge.js`, `src/convite/convite.css`, `tests/draft-merge.test.js` | Antes a imagem só entrava depois de adicionar a questão; agora entra enquanto se escreve, edita ou corrige [Prompt 296](#prompt-296). |
| 27/12/2026 | 20:24:26 | Botão Editor | Corretor no cabeçalho | `src/app-switch.js` e `src/app-switch.css` (novos), `src/editor/core.js`, `src/main.js`, `src/corretor/app.js`, `src/corretor/corretor.css`, `README.md` | Alterna entre o editor e o corretor na mesma aba, guardando antes o texto que está sendo escrito; no celular, o editor mostra só o ícone do corretor. [Prompt 297](#prompt-297). |
| 27/12/2026 | 20:39:46 | Simulados no botão do cabeçalho; atalhos repetidos retirados | `src/app-switch.js`, `src/app-switch.css`, `src/main.js`, `src/editor/sim-area.js`, `src/editor/phone.css`, `src/editor/outline.js`, `src/editor/ribbon.js`, `src/editor/sim-results.js`, `src/corretor/app.js`, `src/corretor/corretor.css`, `README.md` | O botão alterna entre editor, Central de simulados e corretor nas três telas (em tela estreita, abre uma lista). Saíram os atalhos da Central na barra da esquerda e na aba Colaboração, o Voltar ao editor da Central e o Abrir corretor dos resultados. [Prompt 298](#prompt-298). |
| 27/12/2026 | 20:50:59 | Corrigir pelo celular fora da aba Revisão | `src/editor/ribbon.js`, `README.md` | O corretor já está no botão do cabeçalho; a explicação continua na busca de comandos e na Central. [Prompt 299](#prompt-299). |
| 27/12/2026 | 20:58:46 | Descrição ao passar o mouse em todos os botões sem texto | `src/hover-name.js` e `src/symbol-names.js` (novos), `src/equation-visual.js`, `src/editor/insert-image.js`, `src/editor/ribbon.js`, `src/question-editor.js`, `src/convite/app.js`, `src/colaborador/app.js`, `src/corretor/app.js`, `src/main.js`, `tests/hover-name.test.js`, `README.md` | Todo botão só com ícone, × ou símbolo mostra o que faz ao passar o mouse, em todas as páginas; símbolos e equações com nome em português. [Prompt 300](#prompt-300). |
| 27/12/2026 | 22:04:01 | Corretor de texto e sublinhado vermelho | `src/spell/`, `src/editor/spell-check.js`, `public/dicionario/` | Conferir a ortografia na prova, nas questões recebidas e na página do professor. [Prompt 301](#prompt-301). |
| 27/12/2026 | 22:04:01 | Abas dos pedidos sempre à vista e aba Finalizados | `src/editor/invite-center.js`, `src/styles.css` | As abas vazias sumiam e os finalizados ficavam fora delas. [Prompt 302](#prompt-302). |
| 27/12/2026 | 22:04:01 | Recuperação liberada só com a prova regular pronta | `src/convite/app.js`, `src/convite/question-sets.js` | Ordem de elaboração na página do professor. [Prompt 303](#prompt-303). |
| 27/12/2026 | 22:04:01 | Etiquetas Pendente e Falta do pedido anterior | `src/convite/app.js`, `src/convite/convite.css` | Cores que se confundiam. [Prompt 304](#prompt-304). |
| 27/12/2026 | 22:09:23 | Barra lateral de ícones retirada | `src/editor/ribbon.js`, `src/editor/outline.js`, `src/styles.css` | Os botões foram para a barra de menus: Banco de questões e Solicitar questões em Colaboração, Lixeira e Abrir em Arquivo, Configurações em Avaliação. [Prompt 305](#prompt-305). |
| 27/12/2026 | 22:14:18 | Envio só da prova regular, com a recuperação ainda aberta | `supabase.sql`, `src/convite/app.js`, `src/convite/question-sets.js`, `src/extra-requests.js` | Entregar a prova regular sem esperar a recuperação. [Prompt 306](#prompt-306). |
| 27/12/2026 | 22:18:31 | Aviso quando a largura Uma coluna não tem efeito | `src/editor/inspector.js`, `src/styles.css` | A folha com uma coluna só ocupa a largura toda. [Prompt 307](#prompt-307). |
| 27/12/2026 | 22:32:41 | Recuperação liberada mesmo sem a prova regular pronta | `src/convite/app.js`, `src/convite/question-sets.js` | Desfaz a trava do prompt 303. [Prompt 308](#prompt-308). |
| 27/12/2026 | 22:44:26 | Quadro Enviar com uma informação por linha | `src/convite/app.js`, `src/convite/convite.css` | Leitura no celular: disciplina, curso e turma separados, sem o ano. [Prompt 309](#prompt-309). |
| 27/12/2026 | 22:53:51 | Etiquetas alinhadas no quadro Enviar | `src/convite/app.js`, `src/convite/convite.css` | Turno e recuperação em colunas, do mesmo tamanho. [Prompt 310](#prompt-310). |
| 27/12/2026 | 23:04:30 | Recuperação não conta como outra turma | `src/requests.js`, `src/convite/app.js` | O total de turmas e o de questões por turma contavam a recuperação à parte. [Prompt 311](#prompt-311). |
| 27/12/2026 | 13:23:58 | Prévia já aberta ao escrever a questão | `src/convite/app.js`, `src/convite/convite.css`, `src/convite/draft-merge.js` | A pessoa vê desde o início como a questão está ficando; dá para ocultar. [Prompt 312](#prompt-312). |
| 27/12/2026 | 13:28:16 | Texto e prévia lado a lado no computador | `src/convite/convite.css` | Aproveita a largura da tela; no celular continuam um embaixo do outro. [Prompt 313](#prompt-313). |
| 27/12/2026 | 13:36:27 | Anos fixos: 1º, 2º e 3º | `src/simulado.js`, `src/editor/exam-plan.js`, `src/editor/ribbon.js`, `src/editor/sim-area.js` | Os anos nunca mudam; o cadastro deles era uma tela a mais. [Prompt 314](#prompt-314). |
| 27/12/2026 | 14:16:50 | Painel Propriedades com resumos, botões e explicação | `src/editor/prop-fields.js`, `src/editor/props.css`, `src/editor/inspector.js` | Modelo escolhido entre as prévias: seções com resumo, botões com desenho e explicação no rodapé. [Prompt 315](#prompt-315). |
| 27/12/2026 | 14:44:28 | Aguardando: pedidos à vista | `src/editor/invite-center.js`, `src/styles.css` | Nada tinha sido apagado: os pedidos estavam recolhidos no cartão do professor. Com um só professor o cartão já vem aberto, e fechado mostra quantas questões e turmas guarda. [Prompt 316](#prompt-316). |
| 27/12/2026 | 14:54:10 | Estender prazo vencido no cartão do professor | `src/editor/invite-center.js`, `src/editor/actions.js`, `src/styles.css` | O prazo só mudava dentro de cada turma, e o link podia vencer antes do novo prazo. [Prompt 317](#prompt-317). |
| 27/12/2026 | 14:58:56 | Editar pedido em cartões no celular | `src/editor/requests-dialog.js`, `src/editor/request-rows.css`, `src/editor/actions.js` | Cada disciplina ocupava quase uma tela inteira e todas ficavam abertas. [Prompt 318](#prompt-318). |
| 27/12/2026 | 15:08:33 | Botões do pedido uma vez só em Aguardando | `src/editor/class-progress.js`, `src/editor/invite-center.js`, `src/styles.css` | O aviso e os botões valiam para o pedido inteiro e se repetiam em cada turma. [Prompt 319](#prompt-319). |
| 27/12/2026 | 15:16:00 | Aguardando: um quadro por disciplina | `src/editor/class-progress.js`, `src/editor/invite-center.js`, `src/styles.css` | Com um pedido por turma, cada um virava um quadro repetindo disciplina, curso e prazo. [Prompt 320](#prompt-320). |
| 27/12/2026 | 15:27:07 | Editar pedido quebrado só no site publicado | `css-order.js`, `vite.config.js`, `src/colaborador/base.js`, `src/convite/boot.js`, `src/styles.css`, `tests/css-order.test.js` | No site pronto, os estilos gerais eram ligados depois dos do editor e anulavam os do celular; na versão de teste a ordem era outra. [Prompt 321](#prompt-321). |
| 27/12/2026 | 16:10:06 | Seta de voltar no alto das janelas | `src/editor/sheet.js`, `src/editor/requests-dialog.js`, `src/editor/exam-plan.js`, `src/editor/auto-mail.js`, `src/editor/invite-view.js`, `src/icons.js`, `src/styles.css` | O Voltar ficava só no fim, e várias janelas abertas a partir de outra não tinham como voltar. [Prompt 322](#prompt-322). |
| 27/12/2026 | 16:32:41 | Aguardando: uma linha por turma, com os botões nela | `src/editor/invite-center.js`, `src/editor/class-progress.js`, `src/styles.css` | O lápis abria uma segunda lista com as mesmas turmas. [Prompt 323](#prompt-323). |
| 27/12/2026 | 16:32:41 | Editar pedido mais compacto no celular | `src/editor/request-rows.css`, `src/editor/requests-dialog.js` | O cartão aberto passava de uma tela; o nome do campo foi para dentro da caixa e o resumo repetido saiu. [Prompt 324](#prompt-324). |
| 27/12/2026 | 16:39:29 | Pedir mais questões compacta no celular | `src/editor/request-rows.css`, `src/editor/requests-dialog.js` | A tela mostrava turma e avaliação mesmo sem questão a pedir, e o texto do começo era longo. [Prompt 325](#prompt-325). |
| 27/12/2026 | 16:41:00 | Voltar no mesmo ponto da tela anterior | `src/editor/sheet.js`, `src/editor/request-rows.css` | Trocar de tela dentro da janela perdia a posição da rolagem. [Prompt 326](#prompt-326). |
| 27/12/2026 | 17:34:48 | Curso e Ano somem quando a turma já diz | `src/editor/requests-dialog.js`, `src/editor/request-rows.css` | A turma cadastrada já tem curso e ano; repetir ocupava uma linha e meia. [Prompt 327](#prompt-327). |
| 27/12/2026 | 17:46:02 | Aguardando sem curso e ano quando a turma já diz | `src/editor/class-progress.js`, `src/styles.css` | A turma já identifica o curso e o ano. [Prompt 328](#prompt-328). |
| 27/12/2026 | 18:01:09 | Editar e cancelar iguais em todas as disciplinas de Aguardando | `src/request-group.js`, `src/editor/request-cancel.js`, `src/editor/requests-dialog.js`, `src/editor/invite-center.js`, `src/editor/class-progress.js`, `src/editor/actions.js`, `src/main.js`, `src/styles.css` | Com vários pedidos por dentro, os botões ficavam em cada turma; com um só, no alto. Agora a tela junta os pedidos e grava cada linha no pedido dela; pedido sem mudança não é gravado. [Prompt 329](#prompt-329). |
| 27/12/2026 | 20:55:08 | Questões prontas podem ser entregues a qualquer hora | `supabase.sql`, `src/convite/app.js`, `src/convite/question-sets.js`, `src/convite/convite.css`, `src/extra-requests.js`, `src/editor/exam-plan.js`, `tests/partial-send.test.js`, `README.md` | Envio de parte das questões de uma turma; precisa rodar o supabase.sql. [Prompt 330](#prompt-330). |
| 27/12/2026 | 20:55:08 | Editar e Excluir viram ícones em Cadastros | `src/editor/exam-plan.js`, `src/editor/phone.css`, `src/styles.css` | Cartões mais baixos no celular. [Prompt 331](#prompt-331). |
| 27/12/2026 | 21:31:51 | Envio só em blocos completos: regulares ou recuperações, da prova ou de um ano | `src/convite/app.js`, `src/convite/question-sets.js`, `src/convite/convite.css`, `supabase.sql`, `tests/partial-send.test.js`, `README.md` | Substitui o envio de questões soltas do prompt 330; o supabase.sql volta ao que era. [Prompt 332](#prompt-332). |
| 27/12/2026 | 21:31:51 | Telas internas só com a seta de voltar | `src/editor/sheet.js` | O X fica só na tela inicial. [Prompt 333](#prompt-333). |
| 27/12/2026 | 22:05:23 | Corretor com o mesmo estilo do editor | `src/corretor/corretor.css`, `src/corretor/app.js`, `corretor.html`, `public/corretor.webmanifest` | Letra, cores, cantos, botões, ícones e cabeçalho iguais; a leitura dos cartões não mudou. [Prompt 334](#prompt-334). |
| 27/12/2026 | 22:17:52 | Página do professor com o mesmo estilo do editor | `src/convite/convite.css`, `src/convite/app.js`, `convite.html`, `src/equation-dialog.css`, `src/equation-dialog.js` | Letra, cores, cantos, botões, ícones e cabeçalho iguais, também na janela de equação; o funcionamento não mudou. [Prompt 335](#prompt-335). |
| 27/12/2026 | 22:30:30 | Página do professor: editar e excluir viram lápis e lixeira | `src/convite/app.js`, `src/convite/convite.css` | Mesmos ícones de Cadastros, com descrição ao passar o mouse; a Ajuda agora fala no lápis. [Prompt 336](#prompt-336). |
| 27/12/2026 | 22:42:10 | Simulados do professor: lápis e lixeira nas questões | `src/colaborador/app.js`, `src/colaborador/colaborador.css` | Mesmos ícones dos pedidos avulsos; a lista ganhou a lixeira, que fica apagada em questão já enviada. No celular a lista virou fichas (os botões ficavam fora da tela) e o menu do topo não estica mais. [Prompt 337](#prompt-337). |
| 27/12/2026 | 23:01:13 | Central de simulados: lápis e lixeira | `src/editor/sim-area.css`, `src/editor/sim-question.js`, `src/editor/sim-matrix.js`, `src/editor/sim-views.js` | Lápis azul e lixeira vermelha sem moldura, como nas outras páginas; o Editar da janela Ver questão também virou ícone. [Prompt 338](#prompt-338). |
| 27/12/2026 | 23:01:13 | Instruções dentro do quadro do cartão-resposta | `src/render.js`, `src/styles.css`, `src/editor/answer-card.js`, `src/editor/item-tools.js`, `src/editor/selection.js`, `src/editor/organize-dialog.js` | Capa logo antes do cartão, sem quebra de página: as instruções saem dentro do quadro do cartão, abaixo do título. Se não couber na folha, ficam separados. Clicar nas instruções abre as propriedades da capa. [Prompt 339](#prompt-339). |
| 27/12/2026 | 23:05:31 | Capa sem pontuação | `src/render.js`, `src/editor/answer-card.js`, `README.md` | A frase da capa mostra só o número de questões; os pontos continuam no campo Valor do cabeçalho e nas questões. [Prompt 340](#prompt-340). |
| 27/12/2026 | 16:43:46 | Central de simulados no celular: questão legível e outros quatro ajustes | `src/question-editor.js`, `src/question-editor.css`, `src/editor/invite-view.js`, `src/editor/sim-matrix.js`, `src/editor/sim-area.css`, `src/editor/phone.css` | No celular a folha da prévia estreita e a letra fica no tamanho normal; equação larga diminui sozinha. Convite ensina a colar com o dedo. Banco sem o vazio abaixo das abas. Quadro geral sem a coluna Entregues (o total vai para baixo do nome da disciplina). Botões dos Cadastros com 40px. No computador nada muda. [Prompt 341](#prompt-341). |
| 27/12/2026 | 17:27:57 | Página de simulados do professor no celular: seis ajustes | `src/colaborador/app.js`, `src/colaborador/colaborador.css`, `src/question-studio.js`, `src/questao/main.js`, `src/questao/questao.css`, `src/editor/view.js` | Menu com nomes; a folha tem só a altura que precisa e as turmas vêm logo abaixo; solicitações em fichas; folha mais estreita com letra maior; campos com letra de 16px e botões de 40px; lixeira na linha dos botões e ajuda escrita para o celular. O quadro de símbolos, que ficava escondido atrás da barra, aparece, e a tela rola até a folha ao abrir a equação. [Prompt 342](#prompt-342). |
| 27/12/2026 | 17:36:38 | Corretor no celular: quatro ajustes | `src/corretor/app.js`, `src/corretor/corretor.css` | A lista de alunos fica onde estava ao escolher alguém; o quadro de correção abre logo abaixo da questão tocada, inteiro à vista, com a linha dela no cartão; desistir de compartilhar a planilha não baixa mais o arquivo. [Prompt 343](#prompt-343). |
| 27/12/2026 | 18:07:42 | Corretor: aviso quando há uma segunda marca clara | `src/corretor/omr.js`, `src/corretor/app.js`, `tests/corretor-faint.test.js` | Uma bolinha pintada a lápis claro ao lado da cheia deixa a questão em laranja; compara com as vazias próximas e com o papel em volta, para sombra e lápis apagado não gerarem aviso. [Prompt 344](#prompt-344). |
| 27/12/2026 | 18:59:50 | Editor no celular: sete ajustes | `src/editor/phone.css`, `src/editor/touch-text.js`, `src/editor/view.js`, `src/editor/item-tools.js`, `src/editor/account.js`, `src/editor/table-view.js`, `src/editor/insert-image.js`, `tests/touch-text.test.js` | Abre no modo Questões; aviso de imagem some; botão de inserir não cobre o texto; barra da alternativa cabe na tela; avisos inteiros, sem atalhos de teclado, e somem sozinhos; tabela em fichas; campos com letra de 16px. [Prompt 345](#prompt-345). |
| 29/12/2026 | 19:26:17 | Celular: aviso de questões recebidas inteiro, revisão com botões maiores, colar imagem pelo menu e pedidos mais compactos  | `src/editor/phone.css`, `src/editor/clipboard.js`, `src/editor/insert-image.js`, `src/styles.css` | No celular, o botão “Questões recebidas” aparecia cortado, os botões da revisão eram baixos demais para o dedo, colar uma imagem com a questão só selecionada não funcionava, a janela de pedidos mudava de altura a cada aba e os botões só com desenho não tinham nome. [Prompt 346](#prompt-346). |
| 29/12/2026 | 20:10:07 | Convite: linhas ligando as turmas que usam as mesmas questões | `src/convite/set-links.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/set-links.test.js` | Mostrar de relance quais provas e turmas dividem as mesmas questões: linha cheia quando já usam as mesmas, tracejada quando ainda podem usar [Prompt 347](#prompt-347). |
| 29/12/2026 | 20:15:43 | Convite: linha só entre turmas que já aproveitaram as mesmas questões | `src/convite/set-links.js`, `src/convite/app.js`, `src/convite/convite.css`, `tests/set-links.test.js` | A linha tracejada, antes de as questões serem aproveitadas, podia confundir; saiu junto com a legenda [Prompt 348](#prompt-348). |
| 29/12/2026 | 20:35:06 | Modo questões: capa dentro do cartão-resposta e cartão inteiro na folha do celular | `src/render.js`, `src/editor/answer-card.js`, `src/editor/sheet.js`, `src/editor/phone.css` | No modo questões as instruções apareciam duas vezes e, no celular, o cartão passava da borda da folha estreita [Prompt 349](#prompt-349). |
| 29/12/2026 | 20:42:58 | Cadastros: marcar uma turma não muda disciplina, ano nem curso | `src/request-classes.js`, `src/editor/exam-plan.js`, `src/editor/requests-dialog.js`, `tests/request-classes.test.js` | Escolher turmas de cursos diferentes no mesmo vínculo sem a lista se fechar no curso da primeira [Prompt 350](#prompt-350). |
| 29/12/2026 | 20:42:58 | Novo pedido: turmas de cursos diferentes na mesma linha | `src/request-classes.js`, `src/editor/exam-plan.js`, `src/editor/requests-dialog.js`, `tests/request-classes.test.js` | Marcar uma turma não esconde as outras; cada turma leva o seu curso e ano [Prompt 351](#prompt-351). |
| 29/12/2026 | 20:42:58 | Novo pedido: professores cadastrados em Para quem | `src/editor/requests-dialog.js` | A lista mostrava só quem já tinha convite [Prompt 352](#prompt-352). |
| 29/12/2026 | 20:51:16 | Editar pedido: turmas de todos os cursos | `src/request-group.js`, `src/extra-requests.js`, `src/editor/requests-dialog.js`, `tests/request-group.test.js`, `tests/extra-requests.test.js` | Igual ao pedido novo; cada turma guarda o seu curso e ano [Prompt 353](#prompt-353). |
| 29/12/2026 | 20:51:16 | Novo pedido abre no topo | `src/editor/requests-dialog.js` | A tela rolava sozinha até a primeira disciplina [Prompt 354](#prompt-354). |
| 29/12/2026 | 20:51:17 | Para quem: professores cadastrados primeiro e e-mail em cinza embaixo | `src/editor/requests-dialog.js`, `src/editor/request-rows.css` | Só os nomes na lista; o e-mail aparece ao escolher [Prompt 355](#prompt-355). |
| 29/12/2026 | 20:56:05 | Hifens ficam parados enquanto se digita | `src/editor/math-inline.js`, `src/editor/inline-edit.js` | A cada tecla os hifens do parágrafo saíam e voltavam, mudando as linhas; no celular podia repetir letras [Prompt 356](#prompt-356). |
| 29/12/2026 | 20:56:05 | Novo pedido: campo Pessoa no estilo das outras listas | `src/editor/requests-dialog.js`, `src/editor/request-rows.css` | Lista sem títulos de grupo e nome do campo dentro da caixa [Prompt 357](#prompt-357). |
| 29/12/2026 | 21:01:13 | Aguardando: botão Editar no cartão fechado | `src/editor/invite-center.js`, `src/editor/class-progress.js`, `src/editor/requests-dialog.js`, `src/editor/request-rows.css`, `src/editor/phone.css` | Abre todos os pedidos do professor; provas diferentes aparecem separadas pelo nome [Prompt 358](#prompt-358). |
| 29/12/2026 | 21:01:13 | Novo pedido: quantidade começa vazia | `src/editor/requests-dialog.js` | Evitar pedir 1 questão sem querer; 0 em cinza [Prompt 359](#prompt-359). |
| 29/12/2026 | 21:01:14 | Novo pedido: pergunta sobre a recuperação antes de criar | `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/editor/request-rows.css` | Só quando a recuperação não foi pedida [Prompt 360](#prompt-360). |
| 29/12/2026 | 21:06:19 | Convite: cursos diferentes com a mesma disciplina num quadro só | `src/convite/question-sets.js`, `src/convite/app.js`, `tests/question-sets.test.js` | Turmas do mesmo turno e ano usam as mesmas questões, seja qual for o curso [Prompt 361](#prompt-361). |
| 29/12/2026 | 21:06:20 | Convite: dá para começar por qualquer turma do conjunto | `src/convite/question-sets.js`, `src/convite/app.js`, `tests/question-sets.test.js` | O que for escrito numa turma vale para a outra do mesmo turno [Prompt 362](#prompt-362). |
| 29/12/2026 | 21:09:55 | Falta avisar: botão Editar no cartão fechado | `src/editor/invite-center.js`, `src/editor/requests-dialog.js`, `src/styles.css`, `src/editor/phone.css` | Igual à aba Aguardando; provas em ordem alfabética na edição [Prompt 363](#prompt-363). |
| 29/12/2026 | 21:11:37 | Pedidos: um bloco por professor | `src/styles.css` | Vale para todas as abas da janela [Prompt 364](#prompt-364). |
| 29/12/2026 | 21:24:26 | Aviso de versão nova do site | `src/new-version.js`, `src/new-version.css`, `src/main.js`, `src/corretor/app.js`, `src/convite/app.js`, `src/colaborador/app.js`, `tests/new-version.test.js` | Compara os nomes dos arquivos do site com os da página aberta; salva antes de recarregar e não recarrega se não conseguir [Prompt 365](#prompt-365). |
| 29/12/2026 | 21:39:03 | Aviso de versão nova: não recarrega com edição aberta na Central | `src/main.js`, `src/editor/sim-area.js`, `src/editor/sim-question.js` | A edição só é salva pelo botão da Central e se perdia ao atualizar; agora o aviso pede para salvar ou cancelar antes [Prompt 366](#prompt-366). |
| 29/12/2026 | 22:17:18 | Aguardando: sem caixa dentro do cartão do professor | `src/styles.css`, `src/editor/class-progress.js` | Só uma linha fina separa; o nome da disciplina não se repete quando as turmas são de cursos diferentes [Prompt 367](#prompt-367). |
| 29/12/2026 | 23:17:18 | Editar pedido: campo Prova e aviso de turma de outro ano | `src/request-group.js`, `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/editor/request-rows.css`, `tests/request-group.test.js` | O pedido inteiro muda de prova com o mesmo código e o rascunho; parte dele vira outro pedido; aviso também no Novo pedido [Prompt 368](#prompt-368). |
| 29/12/2026 | 23:17:18 | Falta avisar: disciplina uma vez só | `src/editor/invite-center.js`, `src/styles.css` | Cursos diferentes na mesma linha, como em Aguardando [Prompt 369](#prompt-369). |
| 29/12/2026 | 23:27:57 | Pedidos: cada cartão diz a prova, e o título do alto troca de prova | `src/editor/invite-center.js`, `src/editor/exam-plan.js`, `src/styles.css` | A contagem do alto é só da prova aberta; os cartões mostram os pedidos de todas [Prompt 370](#prompt-370). |
| 29/12/2026 | 23:39:44 | Central: provas de cada professor em Convidar professores | `src/editor/sim-hub.js`, `src/editor/sim-area.css`, `src/editor/phone.css` | Turmas na cor do turno, regular e recuperação; na lista aberta, a disciplina aparece uma vez [Prompt 371](#prompt-371). |
| 29/12/2026 | 23:39:45 | Pedidos: borda azul nos pedidos da prova escolhida | `src/editor/invite-center.js`, `src/editor/tips.js`, `src/styles.css` | O botão de expandir ficou: funciona para todas as provas nos testes; área de toque maior e toque rápido nunca ignorado [Prompt 372](#prompt-372). |
| 29/12/2026 | 23:42:55 | Ao expandir, a tela rola até o conteúdo aberto | `src/reveal.js`, `src/main.js`, `src/editor/sim-area.js` | O conteúdo abria abaixo da parte visível e parecia que nada tinha acontecido [Prompt 373](#prompt-373). |
| 29/12/2026 | 23:54:29 | Cadastros no celular: a tela vai até o que acabou de ser criado | `src/reveal.js`, `src/editor/exam-plan.js`, `src/editor/phone.css` | Vínculo, professor e turma novos ficavam fora da vista; abas e caixas de turma maiores para o dedo [Prompt 374](#prompt-374). |
| 30/12/2026 | 00:03:29 | Central no celular: mensagens sempre à vista e o que abre aparece | `src/editor/sim-area.js`, `src/editor/sim-area.css`, `src/editor/sim-setup.js` | A mensagem (inclusive a de erro) ficava no alto da página, fora da vista; ajuste, troca de professor e questão do banco abriam abaixo da tela [Prompt 375](#prompt-375). |
| 30/12/2026 | 03:06:59 | Pedido de questões: Prova regular e Recuperação viram chaves, as duas ligadas num pedido novo | `src/editor/requests-dialog.js`, `src/editor/actions.js`, `src/editor/request-rows.css`, `src/styles.css` | A lista Avaliação virou duas chaves. A pergunta que oferecia a recuperação antes de criar saiu, porque ela já vem ligada; com as duas desligadas, o formulário avisa. [Prompt 376](#prompt-376). |
| 30/12/2026 | 14:36:45 | Pedido de questões: listas abrem no menu branco do site | `src/editor/select-menu.css`, `src/main.js` | No celular as listas abriam na janela escura do Android; navegador sem suporte continua com a lista dele. [Prompt 377](#prompt-377). |
| 30/12/2026 | 14:36:45 | Chaves Prova regular e Recuperação: bolinha centralizada | `src/styles.css` | As chaves herdavam a borda dos campos de texto, e a bolinha descia 1 px. [Prompt 378](#prompt-378). |
| 30/12/2026 | 14:41:48 | Barras de progresso só em azul e azul-claro | `src/styles.css`, `src/editor/exam-plan.js`, `src/editor/class-progress.js`, `src/editor/sim-area.css`, `src/colaborador/colaborador.css`, `src/convite/convite.css` | Azul é o que chegou e azul-claro o que está em elaboração, em todas as telas. [Prompt 379](#prompt-379). |
| 30/12/2026 | 14:41:48 | Pedido de questões: escolher o curso só filtra as turmas | `src/editor/requests-dialog.js` | Antes marcava todas as turmas do curso. [Prompt 380](#prompt-380). |
| 30/12/2026 | 14:52:23 | Listas de escolha: menu branco em todas as páginas | `src/select-menu.css`, `src/select-menu.js`, `src/main.js`, `src/corretor/app.js`, `src/convite/app.js`, `src/convite/convite.css`, `src/colaborador/app.js`, `src/editor/invite-center.js`, `src/editor/sim-area.js`, `src/editor/sim-area.css` | Um estilo só no editor, na Central, no Corretor, no convite e na página do professor. A atualização automática espera a lista fechar. Navegador sem suporte mostra a lista dele. [Prompt 381](#prompt-381). |
| 30/12/2026 | 15:12:24 | Lista comprida cabe na tela baixa do celular | `src/select-menu.css` | No Corretor, com muitas turmas, o fim da lista passava da borda de baixo em tela pequena. [Prompt 382](#prompt-382). |
| 30/12/2026 | 15:12:24 | Listas vazias mostram só o traço | `src/editor/requests-dialog.js`, `src/editor/exam-plan.js`, `src/editor/sim-hub.js` | O nome do campo já diz o que escolher. [Prompt 383](#prompt-383). |
| 30/12/2026 | 15:28:10 | Olho cortado sai da visualização | `src/editor/sheet.js`, `src/icons.js`, `src/styles.css`, `src/editor/phone.css`, `README.md` | O mesmo botão, no mesmo lugar, entra e sai; o Voltar a editar saiu por ficar repetido. [Prompt 384](#prompt-384). |
| 30/12/2026 | 15:28:10 | Nome da prova centralizado na lista de Pedidos | `src/styles.css` | O texto ficava encostado no alto do campo. [Prompt 385](#prompt-385). |
| 30/12/2026 | 15:28:10 | Questões enviadas sem caixa dentro de caixa | `src/convite/app.js`, `src/convite/convite.css` | Linhas finas separam as solicitações e as questões. [Prompt 386](#prompt-386). |
| 30/12/2026 | 15:40:35 | Lista de provas do convite não se fecha sozinha | `src/convite/app.js` | Um pedido novo chegando fechava a lista aberta; e uma prova com espaço duplo no nome não podia ser escolhida. [Prompt 387](#prompt-387). |
| 30/12/2026 | 15:40:35 | Linha pontilhada até terminar as questões | `src/convite/set-links.js`, `src/convite/app.js`, `src/convite/convite.css` | Linha cheia só com tudo pronto e aproveitado nas duas turmas. [Prompt 388](#prompt-388). |
| 31/12/2026 | 01:22:29 | Central de simulados: a lista aberta não se fecha sozinha | `src/select-menu.js`, `src/editor/sim-area.js`, `src/editor/sim-state.js` | A atualização automática e o fim de um salvamento redesenhavam a tela e fechavam a lista aberta; a escolha feita enquanto a anterior ainda salvava se perdia; Esc fechava também o painel ou a questão por baixo. Agora a tela espera a lista fechar e a segunda escolha espera a vez. [Prompt 389](#prompt-389). |
| 31/12/2026 | 01:22:29 | Planejar simulado: filtros de turmas não somem no meio | `src/editor/sim-setup.js` | Quando todas as turmas ficavam no mesmo turno, os filtros sumiam e a tela pulava. [Prompt 390](#prompt-390). |

## Prompts usados

Os prompts aparecem na ordem do histórico. As duas especificações iniciais estão resumidas.

### Prompt 1

> Especificação inicial anexada — desenvolver um editor web local de avaliações e materiais didáticos.

### Prompt 2

> “vou atualizar o prompt. verifique os arquivos que já foram criados antes de prosseguir” + especificação revisada anexada.

### Prompt 3

> “quero o cabeçalho nesse formato” + imagem de referência.

### Prompt 4

> “não consigo mudar o valor final da avaliação” e “quero que atualize em tempo real, sem ter que pressionar o botão de aplicar alterações”.

### Prompt 5

> “os botões de aplicar alterações ainda existem”.

### Prompt 6

> “eu quero que abra automaticamente as opções de "Dados da avaliação" quando eu clicar em cima do campo”.

### Prompt 7

> “quero poder trocar a imagem do cabeçalho arrastando a imagem para o campo”.

### Prompt 8

> “permita redimensionar a imagem no cabeçalho da prova”.

### Prompt 9

> “importe essa prova pro editor” + imagem `Avaliação Final de Comandos Elétricos.png`.

### Prompt 10

> “no cabeçalho, alinhe Nome e Data na parte de cima. Coloque abaixo de data um campo pra preencher a data no formato ___ / ___  / 2026”.

### Prompt 11

> “alinhe o texto Turma do cabeçalho na parte de cima”.

### Prompt 12

> “permita fazer blocos com uma coluna apenas”.

### Prompt 13

> “permita incluir imagem em cada uma das questões”.

### Prompt 14

> “a barra lateral está ficando presa na parte de cima”.

### Prompt 15

> “texto da questão precisa de hifenização automática e texto justificado”.

### Prompt 16

> “a pontuação de cada questão deve aparecer na frente da questão. o texto da questão deve ser no formato: Questão 1. (em negrito)” e “a pontuação de cada questão deve aparecer na frente do texto Questão 1.”

### Prompt 17

> “use apenas uma casa decimal pra mostrar o valor”.

### Prompt 18

> “reduza o espaço entre as questões”.

### Prompt 19

> “movi o projeto pra pasta C:\Users\phili\Dropbox\\[000] EEEM Arnulho Mattos\2027”.

### Prompt 20

> gere um arquivo log.md para fazer tracking das atualizações e prompts usados

### Prompt 21

> coloque também a data e horário no log

### Prompt 22

> use esse modelo

Modelo anexado: `2026/Conselho de Classe/log.md`.

### Prompt 23

> quero sugestões para meu editor de prova

### Prompt 24

> faça como sugerido então

### Prompt 25

> como eu rodo a página?

### Prompt 26

> faça um bat pra isso

### Prompt 27

> Captura de tela: “Node.js nao encontrado. Instale o Node.js 22 ou superior”.

### Prompt 28

> deixe mais bonito na hora de arrastar as questões pra mudar de ordem

### Prompt 29

> mude o cabeçalho pra esse formato. gere as formas vetorialmente

Imagem de referência anexada.

### Prompt 30

> deixe os campos "disciplina", "professores" e Nome com a mesma altura

### Prompt 31

> adicione o recurso de alterar o tamanho das margens conforme o exemplo da figura

Imagem de referência anexada: menu Margens do Word.

### Prompt 32

> no painel da esquerda, coloque um x pra deletar a questão. Peça confirmação antes

### Prompt 33

> quero a possibilidade de mandar uma questão pra lixeira

### Prompt 34

> quero poder ver a questão inteira ao clicar na lixeira

### Prompt 35

> preciso que no rodapé mostre Pagina x de total de páginas

### Prompt 36

> que tal uma funcionalidade ajustar automaticamente a ordem das questões, para evitar espaços em branco? No final pra completar o espaço em branco pode existir um bloco de rascunho

### Prompt 37

> Quero poder arrastar os painéis laterais

### Prompt 38

> Ao adicionar um questão, quero uma tela nova com mais espaço de visualização. Tem alguma outra sugestão pra melhorar a edição?

### Prompt 39

> ao usar o editor de questão, abra em uma janela, mas permita ver o documento ainda

### Prompt 40

> não preciso de linhas de respostas nas questões de múltipla escolha. na edição da questão, não é necessário o campo 'Como fica na folha", já que é possível ver como está na folha

Captura de tela anexada: janela do editor de questão.

### Prompt 41

> faça Barra de formatação, Colar imagem com Ctrl+V e Mais de um parágrafo ou bloco no enunciado

### Prompt 42

> largura da questão e tipo de questão podem estar lado a lado

### Prompt 43

> não preciso do editor de questão na barra esquerda, já que é possível editar a questão clicando para abrir no editor ampliado

### Prompt 44

> quero que fique em negrito no editor

Captura de tela anexada: enunciado com as marcações `<b>` visíveis.

### Prompt 45

> quero poder colocar categorias nas questões, caso tenha uma prova multidisciplinar. Pra cada categoria, deve aparecer do lado do texto da questão uma bolinha com uma cor pra cada disciplina. A ferramenta de organizar para economizar espaço deve agora organizar apenas dentro de cada categoria e não misturar questões de categorias diferentes

### Prompt 46

> quero a possibilidade de adicionar o campo de rascunho para uma coluna

### Prompt 47

> Na aba de propriedades das questões, quero poder editar a categoria da questão e o gabarito. Em todas as questões, a passar o mouse por cima (hover over), deve ser possível ver o gabarito

Captura de tela anexada: painel de propriedades da questão.

### Prompt 48

> só destacar já tá bom. não preciso desse quadro azul com a mesma informação

Captura de tela anexada: balão do gabarito sobre uma questão objetiva.

### Prompt 49

> ao clicar na letra de uma alternativa, deve aparecer a pergunta se desejo trocar o gabarito. Ao fazer hover, mude a cor de destaque do quadradinho

### Prompt 50

> aqui nas propriedades eu não preciso do texto de cada alternativa. Adicione nas alternativas uma opção de shuffle das alternativas

Captura de tela anexada: gabarito no painel de propriedades.

### Prompt 51

> acho melhor na edição, deixar em negrito a opção correta. Apenas na pré visualização e na hora de exportar o negrito some

### Prompt 52

> deixe a cor verde de destaque permanente na opção correta. Não é necessário mais a opção de mudar o gabarito ao clicar na questão. O hover na alternativa não deve fazer nada

Captura de tela anexada: questão com a alternativa correta em negrito.

### Prompt 53

> não preciso do destaque em azul claro

### Prompt 54

> o gabarito correto não precisa de destaque de fundo azuil

Captura de tela anexada: alternativa correta com fundo destacado.

### Prompt 55

> agrupe algumas dessa opções em categorias

Captura de tela anexada: menu Adicionar ao documento.

### Prompt 56

> ao adicionar um novo bloco, adicione com a mesma largura do bloco anterior. Em propriedades da questão, permita alterar a largura do bloco

### Prompt 57

> coloque largura em cima de categoria em propriedades da questão. Não mostre o enunciado da questão nas propriedades. Diga quais outras propriedades seriam interessantes de aparecer

### Prompt 58

> faça 1, 5,7,8

Itens escolhidos da lista de sugestões: pontuação, manter a questão inteira na mesma página, linhas de resposta e disposição das alternativas em colunas.

### Prompt 59

> o que é "Manter esta pontuação ao distribuir pontos"?

### Prompt 60

> coloque uma descrição ao fazer hover em "Manter esta pontuação ao distribuir pontos". como padrão, mantenha "Manter a questão inteira na mesma página" desativado

### Prompt 61

> por padrão, mantenha ativado Manter a questão inteira na mesma página

### Prompt 62

> qual o tamanho da letra tá sendo usado?

### Prompt 63

> diminua a distância entre a caixa de destaque e o enunciado da questão

Captura de tela anexada: caixa de destaque antes da Questão 10.

### Prompt 64

> pras propriedades do texto de apoio, faça parecido com isso

Captura de tela anexada: barra de formatação e enunciado do editor de questão.

### Prompt 65

> quero poder formatar o texto da caixa de destaque como alinha à direira, centralizado e justificado, além da possibilidade de hifenização automática

### Prompt 66

> por padrão, Hifenização automática deve estar habilitado. Em propriedades da questão, adicione as os alinhamentos e a opção de hifenização

### Prompt 67

> quero poder editar o nome do arquivo aqui

Captura de tela anexada: janela Avaliações salvas.

### Prompt 68

> remova isso aqui: "Em propriedades da questão, adicione as os alinhamentos e a opção de hifenização". Quero isso ao editar a questão

### Prompt 69

> preciso gerar uma capa com cartão de resposta pra preencher. adicione essa opção

### Prompt 70

> coloque o que achar que falta baseado nesse modelo

Imagem de referência anexada: capa de simulado com cartão-resposta.

### Prompt 71

> prefiro com círculos os espaços e dividido em mais de uma coluna

### Prompt 72

> quando tiver mais de 10 questões, utilize dois dígitos nos números das questões

### Prompt 73

> permita mudar o número de colunas no cartão resposta

### Prompt 74

> o cartão resposta não deve contar o número de páginas

### Prompt 75

> permita desabilitar o nome da disciplina e do professor

### Prompt 76

> quero fazer isso online pra meu amigo poder editar provas também

### Prompt 77

> (captura de tela: erro "A tabela de avaliações não foi encontrada" ao entrar)

### Prompt 78

> quero que a edição da questão seja feita direta na janela principal. ao clicar duas vezes, eu quero editar o texto da questão. Coloque as ferramentas de edição de texto em uma barra superior ao documento, igual no word

### Prompt 79

> ao selecionar o texto pra edição, preciso saber no editor na parte de cima, qual o tamanho da letra atual. Só está mostrando Auto

### Prompt 80

> tire o aviso de "Dê dois cliques no texto para editar.". Remova o editor completo. coloque o que está "sobrando" no editor completo e coloque na barra de edição no topo da página

### Prompt 81

> faça 1,2,3,4,5,6,7,8,9,11,13,14,15,16

### Prompt 82

> resolva isso (erro Cannot find module ...\node_modules\vite\bin\vite.js ao abrir o editor em outro computador)

### Prompt 83

> o número de páginas deve começar a contar a partir da página da primeira questão; remova o botão de exportar pro word. Adicione uma transição suave ao clicar em pré visualizar

### Prompt 84

> não consigo copiar e colar a questão

### Prompt 85

> remova isso do painel se já estiver implementado em outro lugar (captura: grupo Questão da faixa com Múltipla escolha, + Alternativa, ×, embaralhar, Correta, Pts)

### Prompt 86

> para entrar no painel de pré-visualizar, faça um fade dos paineis laterais e tome cuidado para não mover a página de lugar. Na edição, quero mudar o painel de propriedades. O novo painel de propriedades deve possuir duas colunas: a da esquerda com o nome da propriedade e a da direita com o valor. O gabarito pode aparecer do jeito que está no final das colunas. A resolução do professor e comentários podem ser mantidos como estão

### Prompt 87

> divida as propriedades em categorias, se possível

### Prompt 88

> no gabarito, retire o botão + alternativa. Deixe fixo o número de questões e permita escolher o número

### Prompt 89

> coloque a opção de número de alternativas dentro da seção do gabarito

### Prompt 90

> permita mudar o tipo de questão diretamente aqui. retire a opção de mudar com o botao direito. mude o texto abaixo para "Manter pontuação ao distribuir pontos automaticamente"

### Prompt 91

> se eu mudar o tipo de questão, quero poder desfazer apertando ctrl z sem ter que clicar na questão. Coloque Manter pontuação ao distribuir pontos automaticamente como uma drop list com opção ativado e desativado (padrão desativado)

### Prompt 92

> no cabeçalho, quero o mesmo comportamento de quando clico em uma questão

### Prompt 93

> Faça 4, 5, 7, 8

### Prompt 94

> Faça 1 e 2, mas eu quero que o x apareça alinhado à direita no final da alternativa

### Prompt 95

> Quero poder trocar a ordem das alternativas arrastando assim como eu faço com as questões

### Prompt 96

> Eu não consigo arrastar segurando pelo texto não?

### Prompt 97

> Quero poder usar as setas do teclado pra poder movimentar pra cima e pra baixo no texto. A caixa de redimensionamento da imagem deve permitir modificar largura e altura como no word. Adicione uma ferramenta de cortar quando a imagem estiver selecionada. A hifenização deve estar ativa enquanto a edição do texto está sendo feita. No momento, a hifenização só aparece quando o texto não está mais sendo editado

### Prompt 98

> Faça 4,5,6,7

### Prompt 99

> Agora eu preciso usar o cabeçalho pra configurar o tipo de documento. Simulado não mostra disciplina nem professor. Prova mostra disciplina e professor, é possível também fazer roteiro de laboratório e lista de exercícios. Permita fazer roteiro de laboratório e lista de exercícios sem o campo de pontuação, somente nota. Permita ocultar o rótulo nota, mas deixar o espaço disponível. Sugira mais melhorias que podem ser implementadas

### Prompt 100

> Quero também poder ocultar o valor das questões. No cartão de resposta, mostre somente o número da questão, sem a letra Q na frente

### Prompt 101

> (imagem da seleção de imagem com borda laranja) Não preciso dessa borda laranja na imagem, No cabeçalho, o nome da instituição deve estar centralizado com o título

### Prompt 102

> quero poder escolher o gabarito da questão clicando na alternativa

### Prompt 103

> Permita alternativas usando figuras em questões de múltipla escolha

### Prompt 104

> para indicar que há algum problema na questão, use uma exclamação vermelha no painel esquerdo

### Prompt 105

> para inserir imagem na alternativa, permita arrastar a imagem para a questão

### Prompt 106

> quero poder colocar o texto motivador dentro da questão. Permita isso. Permita colocar o texto motivador logo depois do título Questão 1

### Prompt 107

> (imagem de questão com alternativas em 2 colunas, A B / C D / E) aqui eu quero que conte de cima pra baixo, da esquerda pra direita

### Prompt 108

> na edição, o cartão resposta deve ser preenchido com as alternativas corretas. O preenchimento deve ser ocultado quando for imprimir ou pré-visualizar

### Prompt 109

> o cartão reposta deve ser preenchido na cor preta

### Prompt 110

> retire a opção de gerar gabarito do menu à esquerda. o cartão resposta preenchido já é suficiente

### Prompt 111

> (imagem de um editor de equações online) o botão de fórmula deve permitir escrever a fórmula direto no meio do texto ou gerar uma equação logo abaixo. Abra uma janela de edição de fórmula ao lado da questão enquanto a equação estiver sendo editada. pode ser algo parecido com a imagem, porém mais simples

### Prompt 112

> a equação deve ter uma pré visualização em tempo real. Troque fórmula por equação na barra de edição. No menu da esquerda, mova a página para a questão quando ela for selecionada

### Prompt 113

> o cartão resposta deve ser seguido sempre de uma folha em branco não numerada. quero mover a equação ao pressionar o mouse em cima dela e arrastar. quero poder mexer também nas tabelas para arrastar

### Prompt 114

> agora eu consigo arrastar a equação, mas ela não fica em destaque com o hover do mesmo jeito que as alternativas. Além disso, ao clicar duas vezes em cima dela, não consigo mais editar a equação. Organime as ferramentas do menu da esquerda em categorias

### Prompt 115

> ao Colar questões de texto, mostre o enunciado e as alternativar reconhecidas. Importe como texto sem formatação

### Prompt 116

> na hora que eu clicar pra editar a equação, permita usar o cursor como na edição de texto. Eu quero clicar duas vezes pra abrir o editor de equações.  Diminua a caixa de seleção da equação prara ficar justa ao texto. O símbolo de mover a equação deve ficar o mais próximo possível da equação, à esquerda

### Prompt 117

> Guarde a parte de publicar online pra mais tarde. Quero fazer agora um aplicativo pra celular que permita corrigir o cartão resposta e atribuir a nota pra um aluno de uma lista

Respostas: app web instalável; gabarito por código no cartão; aluno escolhido na lista depois da leitura; notas exportadas em planilha (CSV).

### Prompt 118

> E se eu quiser usar um marcador tipo o aruco, no lugar do qr code?

> Quero o b

### Prompt 119

> faça a borda arredondada do cartão resposta se estender até o limite da margem inferior da página

### Prompt 120

> quero a possibilidade de agrupar no painel esquerdo por categoria, além da opção de agrupar por página. faça que seja possível escolher entre essas duas opções

### Prompt 121

> coloque a folha do cartão reposta no topo ao organizar por categoria. faça os "outros blocos" estarem em alguma das categorias, na ordem que aparecem

### Prompt 122

> coloque o texto Página 1 de 4 na mesmo tamanho da fonte do texto

### Prompt 123

> (imagem do topo de uma página com o título "Simulado Técnico - 2º Trimestre" e a Questão 01) diminua a distância entre o cabeçalho e o início do texto da questão

### Prompt 124

> o tamanho dos círculos do cartão resposta devem ter o mesmo tamanho usado no enem

(Não há medida oficial publicada pelo Inep.)

> use o diâmetro de 4mm

### Prompt 125

> eu tirei a foto com uma orientação diferente e não foi possível identificar o cartão pelo qr code. Além disso, mesmo que a orientação seja diferente, gire a imagem na hora de mostrar os acertos

> use primeiro o aruco pra definir a orientação e depois leia o qr code

### Prompt 126

> Teste com essas imagens. Mesmo quando ele conseguiu ler, o programa mostrou por um breve momento a correção e depois voltou pra tela inicial

### Prompt 127

> coloque o qr code na direita do gabarito para facilitar visualização do código na foto

### Prompt 128

> por que não consigo ver as notas do corretor quando acesso o mesmo endereço pelo navegador do computador?

> sim

### Prompt 129

> (imagem do corretor no computador: "Não sincronizou: A tabela de avaliações não foi encontrada. Rode o arquivo supabase.sql no Supabase.")

### Prompt 130

> deixe o qr code alinhado no centro com relação as bolinhas

### Prompt 131

> vamos voltar ao procedimento para publicar a página web

### Prompt 132

> tem como não visualizar o documento antes de colocar a senha, ou colocar uma interface fake por trás da tela de login?

### Prompt 133

> quero a possibilidade de alternar a visualização do banco de questões entre lista e quadro

### Prompt 134

> quando eu clico na questão, o texto deixa de ficar justificado

### Prompt 135

> ao quebrar a questão, não é necessário escrever o número da questão e continuação

### Prompt 136

> o x da questão está do lado de fora. Coloque ele do lado de dentro como estava antes

### Prompt 137

> o x da questão deve estar alinhado com a última linha de cada alternativa

### Prompt 138

> Agora quero fazer o seguinte. Quero convidar uma pessoa a adicionar questões na minha prova. Por exemplo, tem uma pessoa que eu gostaria que escrevesse uma questão de determinada disciplina pra um curso e outra disciplina pra outro curso. O professor vai receber por email um link com chave de acesso. Essa chave vai levar uma interface parecida com o "colar questão em texto". Quando ele preencher todas as questões que foram solicitadas, ele pode enviar as questões para a base de dados. A partir daí, eu vou receber uma notificação na minha prova avisando que as questões foram enviadas. A partir daí, eu posso importar as questões para a prova. Tenha em mente que a mesma pessoa pode ser requisitada a fazer questões pra mais de uma prova e mais de uma disciplina por prova. O editor da prova que manda o convite dizendo quais questões estão sendo solicitadas. O que acha da ideia?

> Um link por pessoa e a primeira versão deve incluir imagens também. Deixe o envio do email pra ser feito manualmente por enquanto

### Prompt 139

> coloque uma dropdown list com os cursos: Eletrotécnica, Automação Industrial, Sistemas de Energia Renovável

### Prompt 140

> (texto colado com uma especificação completa de contribuições de professores, 3 prints de exemplo) Tente aproveitar ideias desse outro prompt:

> (escolha) Revisão por questão

### Prompt 141

> O que mais falta? Enumere

> Faça 2,4,5,6,8,9,12,14

### Prompt 142

> troque "Manter pontuação ao distribuir pontos automaticamente" por "Fixar pontuação". Mostrar valor na questão é uma propriedade do documento todo, então não precisa ter essa propriedade em cada questão individual. O texto que indica Multipla escolha e pontuação está aparecendo duas vezes.Coloque o botão de zoom no meio, centralizado com a página. No cabeçalho, Valor deve estar alinhado na parte de cima, na mesma altura da nota. Centralize a pontuação da prova no espaço vertical que sobrar. Quando tiver editando o texto de uma questão, eu quero usar as setas para poder editar o texto de questões adjacentes. Na hora de organizar para economizar espaço, permita alterar a ordem que as categorias aparecem, mas sem misturar duas categorias distintas.

### Prompt 143

> consegue organizar automaticamente a ordem para ocupar o menor espaço possível? gere o summary e descrição pro commit no final de cada modificação

### Prompt 144

> adicione espaço depois de um parágrafo

### Prompt 145

> o método de organizar as questões automaticamente ainda não está bom. que outra possibilidade podemos usar para preencher o máximo possível do espaço da página?

> faça 1,2,3 juntas

### Prompt 146

> melhore a visualização quando estiver na opção de pré-visualizar

### Prompt 147

> ao dividir a questão, eu imagido que a alternativa b caberia nesse espaço na parte de baixo da folha. Estou errado?

### Prompt 148

> (especificação com 10 prints) Sistema de elaboração colaborativa de simulados — 1. Configuração dos simulados; 2. Cadastro de professores; 3. Gerenciamento de convites; 4. Portal de contribuição; 5. Recebimento e revisão; 6. Importação e finalização; 7. Segurança e armazenamento.
>
> faça 1, 2, 4, 5, 3, depois 6, 9, 10 e por fim 7, 8, 11, 12, 13

### Prompt 149

> quero que as equações se comportem como parte do texto, assim como as alternativas. quero poder escrever equações e usar símbolos matemáticos de forma mais direta, assim como no latex. Talvez seja interessante poder escrever em latex e o editor atualizar automaticamente sem precisar de uma interface extra. Quais as possibilidades que temos?

### Prompt 150

> faça 1,2 e 3

### Prompt 151

> Quero poder navegar por equações centralizadas como no texto. Consegue criar também um editor de equações parecido com o do word, para que não tem experiência em latex? As equações montadas nessa ferramenta são convertidas em latex. Além disso, ao editar uma equação em latex pelo teclado, deve aparecer a prévia da equação no editor

### Prompt 152

> Em modificações futuras, você consegue alterar os arquivos no computador e depois mandar pro GitHub? Assim eu não preciso fazer fetch manualmente...

### Prompt 153

> Quero

### Prompt 154

> (print do instalador: `fatal: unrecognized argument: --format %h %s`)

### Prompt 155

> estou pensando em trocar as ferramentas que estão na esquerda do editor, logo abaixo da lista de questões, por um menu estilo word. O que acha disso?

### Prompt 156

> me mostre uma prévia

### Prompt 157

> pode fazer as modificações sem me mostrar a prévia

### Prompt 158

> (print do Google Docs) o menu tem que ficar acima de tudo, como aparece aqui no google docs. As equações no texto, como as centralizadas, devem ser possíveis de editar usando latex e a navegação é direto no teclado. Uma prévia da equação pronta deve aparecer enquanto se escreve o texto em latex. O editor visual deve aparecer próximo da equação que está sendo editada e deve atualizar automaticamente, sem precisar apertar o botão de atualizar

### Prompt 159

> (print do quadro do editor visual) esse quadro do editor visual pode ser na própria equação. Coloque o editor visual na coluna adjacente à coluna que tem a equação que está sendo editada. Faça o editor de equações ser flutuante, para eu arrastar ele caso seja necessário. Ao organizar as questões por categoria, mantenha as questões na ordem que aparecem na prova no painel esquerdo

### Prompt 160

> (dois prints) quando clico no editor visual, ele aparece lá na direita da página. Acerte para aparecer próximo do texto que está sendo editado. Preciso também de uma indicação de qual equação está sendo editada (coloque um marcador ou texto do lado da equação quando eu estiver editando ela no editor visual).

### Prompt 161

> Organizar o código: separar o arquivo principal, que está muito grande, em partes menores, sem mudar nada para quem usa.

### Prompt 162

> Corrigir e enviar

### Prompt 163

> (print do editor visual) ao editar equações, por padrão eu quero que a interface seja assim ao clicar duas vezes, inclusive para equações no meio do texto

### Prompt 164

> (dois prints) na primeira vez que clico duas vezes, abre corretamente as opções de edição. se eu clico em outra equação na mesma questão a edição volta pro jeito antigo. Além disso, o editor visual não precisa de uma aba escrito latex. Coloque a equação editável em látex editável abaixo dos botões do editor visual

### Prompt 165

> se eu estiver editando uma questão, quero que ao clicar em outra questão o modo de edição seja ativo automaticamente. Isso deve valer também quando estou editando uma equação em uma questão e clico na equação de outra questão. Para sair da edição de texto, basta clicar em um espaço vazio fora da questão ou apertar a tecla esc. Ao inserir uma nova questão, insira abaixo da questão selecionada e não no final. Caso não tenha nenhuma questão selecionada ao clicar para inserir nova questão, insira uma questão no final da prova e leve a tela para onde a questão foi inserida

### Prompt 166

> quero também um botão de fechar edição. Mesmo durante a edição, ao clicar no texto "Questão 1" e segurar, deve ser possível mover a questão pela página

### Prompt 167

> (dois prints) O editor de equações ainda tá abrindo o texto em latex. Quero o texto em latex apenas no editor visual. A exclamação que indica pendência na questão, deve ser mostrada como uma exclamação dentro de um triângulo amarelo. Mostre também essa pendência ao lado do texto da questão usando o mesmo símbolo. Caso a prova seja de múltipla escolha e a opção de mostrar o valor não esteja habilitada, assuma que o valor de cada questão é o mesmo e desative a opção de escolher o valor de cada questão (mesmo assim, atualize automaticamente o valor e deixe em cinza o valor no editor de questão)

### Prompt 168

> faça o editor de equações aparecer no lado direito da equação ques está sendo editada

### Prompt 169

> (print da questão com o aviso) A exclamação que indica erro na questão deve ser maior. Faça ela aparecer fora da caixa que mostra a questão. Ao clicar nesse símbolo, deve aparecer a informação explicando o motivo do warning

### Prompt 170

> (figura com a janela ao lado da questão) o editor de equações deve aparecer fora do espaço da questão, conforme indicado na figura

### Prompt 171

> (nove imagens: modelo da tela, reorganização dos menus, agrupamento, nomes, painéis laterais, identidade visual e melhorias de usabilidade) Modifique a prancheta senguindo esse modelo. Edite conforme as instruções:

### Prompt 172

> (imagem do símbolo da escola) gere uma versão vetorizada desse símbolo e coloque no cabeçalho da prova. No simulado, insira na mesma altura e fonte do texto "cartão resposta" o nome da turma
>
> Inserir, abaixo do gabarito, um campo de assinatura do aluno, dentro da área delimitada pelos quatro quadrados do aruco

### Prompt 173

> Corrigir o nome

### Prompt 174

> (seis imagens, sem texto: seções 2 a 7 de uma proposta de melhorias — edição contextual na folha, estrutura das questões, central de revisão, modos de trabalho, ajustes estéticos e funcionalidades por prioridade)

### Prompt 175

> permita dividir cartão resposta em mais colunas. Mude o qr code de lugar caso necessário

### Prompt 176

> permita colapsar os paines laterais clicando num s[imbolo nas bordas deles

### Prompt 177

> (duas imagens: Matriz de Cobertura do organizador e Gestão de Questões do colaborador)
>
> Prancheta — Sistema de elaboração colaborativa de questões
>
> Implemente e aperfeiçoe o sistema de elaboração colaborativa de questões da Prancheta, mantendo a identidade visual, os componentes, a arquitetura e as funcionalidades existentes no projeto.
>
> 1. Layout do editor do colaborador
>
> Organize a interface em três painéis principais.
>
> Painel esquerdo — Editor de texto
>
> - Área para escrever ou colar o texto completo da questão.
> - Reconhecimento automático de enunciado, alternativas e gabarito.
> - Suporte a imagens, tabelas, equações e formatação de texto.
> - Ferramentas de edição compatíveis com o editor principal.
> - Salvamento automático durante a elaboração.
>
> Painel central — Prévia da questão
>
> - Renderização em tempo real do conteúdo do editor de texto.
> - Qualquer alteração no texto deve atualizar automaticamente a prévia, sem necessidade de clicar em um botão.
> - Utilizar o mesmo mecanismo de renderização do editor principal de avaliações.
> - Exibir a questão com a formatação que será utilizada na avaliação final.
> - Permitir ajustar o zoom.
>
> Painel direito — Vinculação às turmas
>
> Manter um painel permanentemente visível no canto direito do editor, contendo:
>
> - Disciplina da questão atual.
> - Turmas da mesma disciplina para as quais o professor possui solicitações.
> - Agrupamento das turmas por turno.
> - Identificação das avaliações regulares e de recuperação.
> - Barras de progresso individuais.
> - Botões para atribuir e desvincular a questão atual.
> - Indicadores de questões já atribuídas.
> - Bloqueio visual de atribuições incompatíveis, informando o motivo.
> - Opção de buscar questões no banco de questões.
> - Resumo das regras de vinculação.
> - Botão para finalizar e vincular a questão.
>
> Os três painéis devem possuir divisórias redimensionáveis.
>
> 2. Navegação entre questões
>
> Disponibilizar os seguintes comandos:
>
> - Questão anterior;
> - Próxima questão;
> - Nova questão;
> - Duplicar questão;
> - Salvar rascunho;
> - Finalizar e vincular.
>
> Cada questão deve possuir uma disciplina associada. Ao navegar entre questões de disciplinas diferentes, atualizar automaticamente o painel de turmas compatíveis.
>
> Preservar o conteúdo em elaboração durante a navegação.
>
> 3. Solicitações de questões
>
> O organizador define quais questões cada professor deverá elaborar, considerando:
>
> - Disciplina;
> - Curso;
> - Ano;
> - Turma;
> - Turno;
> - Quantidade de questões;
> - Modalidade: regular ou recuperação;
> - Prazo de entrega.
>
> Normalmente, será solicitada uma questão regular por disciplina e turma, além de uma questão de recuperação, quando necessário.
>
> O professor poderá atender múltiplas solicitações utilizando uma única questão, desde que respeite as regras de vinculação.
>
> 4. Regras de vinculação
>
> Uma questão somente poderá ser atribuída a turmas da mesma disciplina e para as quais o professor possui uma solicitação válida.
>
> Combinação de avaliações| Permitido
> Regular + regular do mesmo turno| Sim
> Recuperação + recuperação do mesmo turno| Sim
> Regular + recuperação de turnos diferentes| Sim
> Regular + regular de turnos diferentes| Não
> Recuperação + recuperação de turnos diferentes| Não
> Regular + recuperação do mesmo turno| Não
> Avaliações de disciplinas diferentes| Não
>
> O compartilhamento entre cursos diferentes é permitido, desde que sejam respeitadas as regras de disciplina, turno e modalidade.
>
> Validar cada nova atribuição considerando todos os vínculos existentes da questão no simulado.
>
> Não permitir que uma mesma questão ocupe duas vagas na mesma avaliação.
>
> 5. Exemplos de vinculação
>
> Exemplo 1 — Controle Automático
>
> Um professor responsável pelas turmas 3M1AID e 3V1AID pode elaborar duas questões para atender quatro solicitações:
>
> Questão A:
>
> - Regular da 3M1AID;
> - Recuperação da 3V1AID.
>
> Questão B:
>
> - Regular da 3V1AID;
> - Recuperação da 3M1AID.
>
> Assim, não será necessário elaborar quatro questões independentes.
>
> Exemplo 2 — Circuitos de Corrente Contínua
>
> Um professor responsável pela mesma disciplina nas turmas 1M1ELT, 1M1AID e 1M1SER poderá elaborar uma única questão regular e atribuí-la às três turmas, pois pertencem ao mesmo turno.
>
> Essa questão não poderá ser utilizada em avaliações regulares do vespertino, mas poderá ser utilizada nas recuperações desse turno, caso existam solicitações compatíveis.
>
> 6. Banco de questões
>
> Ao selecionar uma turma ou solicitação, permitir que o professor escolha entre:
>
> - Elaborar uma nova questão;
> - Atribuir a questão atualmente aberta;
> - Buscar uma questão no banco de questões.
>
> A busca deve filtrar automaticamente as questões pela disciplina da solicitação.
>
> Disponibilizar filtros adicionais por conteúdo, dificuldade, tipo de questão e histórico de utilização.
>
> Questões reutilizadas do banco devem respeitar todas as regras de vinculação.
>
> Antes de atribuir uma questão do banco, permitir sua pré-visualização e informar eventuais incompatibilidades.
>
> 7. Duplicação e prevenção de compartilhamento indevido
>
> Diferenciar claramente as operações de vincular e duplicar.
>
> Vincular questão: utilizar a mesma questão em múltiplas avaliações compatíveis, mantendo uma única versão durante a elaboração.
>
> Duplicar questão: criar uma questão independente, com identificador próprio, permitindo modificar seu conteúdo sem alterar a original.
>
> Entretanto, duplicar uma questão não deve permitir contornar as restrições de vinculação.
>
> Uma cópia com conteúdo idêntico deve continuar sujeita às mesmas regras de compartilhamento, mesmo possuindo outro identificador.
>
> Para isso:
>
> - Registrar a origem das questões duplicadas.
> - Manter uma referência à questão original.
> - Comparar o conteúdo normalizado das questões.
> - Utilizar assinaturas de conteúdo (hashes) para identificar duplicações exatas.
> - Desconsiderar alterações exclusivamente estéticas, como espaçamento, formatação e numeração.
> - Considerar enunciado, alternativas, imagens e demais elementos relevantes.
> - Não considerar o simples embaralhamento das alternativas como uma nova questão.
> - Revalidar todos os vínculos quando uma questão for modificada.
> - Alertar sobre questões muito semelhantes, encaminhando casos duvidosos para revisão do organizador.
>
> Uma questão duplicada somente poderá ser utilizada em avaliações incompatíveis com a original quando seu conteúdo tiver sido efetivamente modificado e não representar apenas uma reprodução da mesma questão.
>
> A identificação automática de similaridade deve funcionar como auxílio à revisão, pois não garante, isoladamente, que duas questões sejam pedagogicamente diferentes.
>
> 8. Gestão do progresso do colaborador
>
> Exibir o progresso individual de cada turma e o progresso geral da contribuição do professor.
>
> Diferenciar os seguintes indicadores:
>
> - Questões únicas elaboradas;
> - Solicitações recebidas;
> - Solicitações atendidas;
> - Solicitações pendentes;
> - Questões em elaboração;
> - Questões enviadas;
> - Questões aprovadas;
> - Questões devolvidas para ajustes.
>
> Uma única questão vinculada a três avaliações representa uma questão elaborada e três solicitações atendidas.
>
> Atualizar os indicadores automaticamente após atribuições, desvinculações e alterações de status.
>
> 9. Matriz de Cobertura das Avaliações
>
> Criar uma página destinada ao organizador denominada Matriz de Cobertura, permitindo acompanhar simultaneamente todas as avaliações de um simulado.
>
> O objetivo é identificar rapidamente:
>
> - Quais avaliações estão completas;
> - Quais disciplinas possuem pendências;
> - Quais professores ainda precisam contribuir;
> - Quais questões estão sendo reutilizadas;
> - Quais avaliações estão prontas para finalização;
> - Quais questões apresentam incompatibilidades.
>
> 9.1. Estrutura da matriz
>
> Organizar a matriz como uma tabela dinâmica.
>
> Linhas: disciplinas participantes do simulado.
>
> Colunas: turmas participantes, subdivididas por modalidade regular e recuperação.
>
> Agrupar as colunas por turno, curso e ano, conforme os filtros selecionados.
>
> Cada célula representa a cobertura de uma determinada disciplina em uma determinada avaliação.
>
> Exemplo ilustrativo:
>
> Disciplina| 3M1AID Regular| 3M1AID Rec.| 3V1AID Regular| 3V1AID Rec.
> Controle Automático| Q-A| Q-B| Q-B| Q-A
> Sistemas Digitais| Q-C| Pendente| Pendente| Q-C
> Comandos Elétricos| Q-D| Q-E| Q-E| Q-D
> Eletrônica de Potência| Pendente| Q-F| Q-F| Pendente
> Cobertura| 75%| 75%| 75%| 75%
>
> Identificadores iguais representam a utilização da mesma questão em avaliações diferentes.
>
> Não utilizar células vazias para representar disciplinas que não fazem parte de uma avaliação. Diferenciar explicitamente uma solicitação pendente de uma solicitação inexistente.
>
> 9.2. Indicadores visuais
>
> Utilizar os seguintes estados nas células:
>
> - Cinza claro: solicitação inexistente ou não aplicável.
> - Vermelho: questão pendente.
> - Azul: questão em elaboração.
> - Amarelo: questão enviada e aguardando revisão.
> - Laranja: ajustes solicitados.
> - Verde: questão aprovada.
> - Ícone de alerta: incompatibilidade ou conflito de vinculação.
> - Ícone de vínculo: questão compartilhada com outras avaliações.
>
> Complementar as cores com ícones e textos para garantir acessibilidade.
>
> 9.3. Quantidade de questões por disciplina
>
> A matriz deve suportar mais de uma questão solicitada por disciplina.
>
> Nesse caso, apresentar em cada célula:
>
> - Quantidade solicitada;
> - Quantidade atribuída;
> - Quantidade aprovada;
> - Identificadores das questões;
> - Barra de progresso.
>
> Exemplo:
>
> Controle Automático — 3M1AID Regular:
>
> - Solicitadas: 3;
> - Atribuídas: 2;
> - Aprovadas: 1;
> - Questões: Q-A e Q-B;
> - Cobertura: 66,7%;
> - Aprovação: 33,3%.
>
> 9.4. Cálculo da cobertura
>
> Calcular dois indicadores independentes.
>
> Cobertura de elaboração:
>
> Cobertura = solicitações com questões válidas atribuídas / total de solicitações × 100.
>
> Cobertura de aprovação:
>
> Aprovação = solicitações com questões aprovadas / total de solicitações × 100.
>
> Cada vínculo válido atende uma solicitação, independentemente de a questão também estar vinculada a outras avaliações.
>
> Não contabilizar solicitações inexistentes ou não aplicáveis.
>
> Questões com vínculos incompatíveis não devem ser contabilizadas como cobertura válida.
>
> Uma avaliação somente deverá ser considerada pronta quando possuir 100% de cobertura de aprovação e nenhuma incompatibilidade impeditiva.
>
> 9.5. Interação com as células
>
> Ao clicar em uma célula, abrir um painel lateral contendo:
>
> - Disciplina;
> - Turma;
> - Curso;
> - Ano;
> - Turno;
> - Modalidade;
> - Professor responsável;
> - Prazo de entrega;
> - Quantidade solicitada;
> - Questões vinculadas;
> - Prévia das questões;
> - Situação de revisão;
> - Histórico de alterações;
> - Outras avaliações que utilizam as mesmas questões.
>
> Disponibilizar ações conforme as permissões do organizador:
>
> - Visualizar questão;
> - Editar questão;
> - Aprovar questão;
> - Solicitar ajustes;
> - Substituir questão;
> - Desvincular questão;
> - Buscar questão no banco;
> - Alterar professor responsável;
> - Enviar lembrete ao colaborador.
>
> Evitar sair da matriz para executar ações simples.
>
> 9.6. Visualização dos compartilhamentos
>
> Ao selecionar uma questão na matriz, destacar todas as células que utilizam aquela mesma questão.
>
> Exemplo:
>
> Ao selecionar Q-A em Controle Automático, destacar simultaneamente:
>
> - 3M1AID — Regular;
> - 3V1AID — Recuperação.
>
> Permitir identificar visualmente o cruzamento de questões entre turnos e modalidades.
>
> Quando houver compartilhamento indevido, destacar todas as células envolvidas no conflito e apresentar o motivo.
>
> 9.7. Filtros da matriz
>
> Disponibilizar filtros por:
>
> - Simulado;
> - Curso;
> - Ano;
> - Turma;
> - Turno;
> - Disciplina;
> - Professor;
> - Modalidade;
> - Situação da questão;
> - Prazo de entrega.
>
> Incluir filtros rápidos:
>
> - Todas as solicitações;
> - Apenas pendências;
> - Aguardando revisão;
> - Ajustes solicitados;
> - Questões compartilhadas;
> - Incompatibilidades;
> - Avaliações completas.
>
> Permitir agrupar ou reorganizar as colunas por curso, turno ou ano.
>
> Manter os cabeçalhos e a coluna de disciplinas fixos durante a rolagem.
>
> 9.8. Resumo geral
>
> Na parte superior da página, apresentar indicadores consolidados:
>
> - Total de avaliações;
> - Avaliações regulares;
> - Avaliações de recuperação;
> - Avaliações prontas;
> - Avaliações pendentes;
> - Total de solicitações;
> - Solicitações atendidas;
> - Solicitações aprovadas;
> - Questões únicas elaboradas;
> - Questões aguardando revisão;
> - Conflitos de vinculação;
> - Cobertura geral de elaboração;
> - Cobertura geral de aprovação.
>
> Os indicadores devem acompanhar os filtros aplicados.
>
> 9.9. Integração com a gestão de pendências
>
> A Matriz de Cobertura e a página de Gestão de Pendências devem utilizar a mesma fonte de dados, mas apresentar perspectivas diferentes.
>
> Gestão de Pendências: acompanhamento centrado nos professores e nas entregas.
>
> Matriz de Cobertura: acompanhamento centrado nas avaliações, disciplinas e turmas.
>
> Não duplicar registros ou criar controles de progresso independentes.
>
> 9.10. Integração com a montagem das avaliações
>
> Ao concluir uma coluna da matriz, permitir abrir a avaliação correspondente no editor principal.
>
> Disponibilizar os comandos:
>
> - Abrir avaliação;
> - Montar avaliação;
> - Atualizar questões;
> - Verificar avaliação;
> - Finalizar avaliação;
> - Gerar PDF.
>
> A montagem deve utilizar as questões aprovadas e vinculadas àquela avaliação.
>
> Não incluir automaticamente questões pendentes, rejeitadas ou incompatíveis.
>
> Permitir montar simultaneamente várias avaliações completas.
>
> 10. Armazenamento e consistência
>
> Não criar cópias independentes de uma questão apenas para atribuí-la a outras turmas.
>
> Manter uma questão original com múltiplos vínculos de aplicação.
>
> Utilizar entidades ou estruturas equivalentes para representar:
>
> - Simulados;
> - Avaliações;
> - Cursos;
> - Turmas;
> - Disciplinas;
> - Professores;
> - Atribuições docentes;
> - Solicitações;
> - Questões;
> - Versões das questões;
> - Vínculos entre questões e avaliações;
> - Histórico de revisão.
>
> Alterações na questão devem ser refletidas em todas as avaliações vinculadas que ainda estejam em elaboração.
>
> Alterações no conteúdo de uma questão aprovada devem exigir nova revisão.
>
> Avaliações finalizadas devem preservar a versão da questão utilizada no momento da finalização.
>
> Implementar as validações tanto na interface quanto no backend, evitando que atribuições inválidas sejam realizadas por outros meios.
>
> Garantir que alterações simultâneas não permitam vínculos duplicados, incompatíveis ou acima da quantidade solicitada.
>
> 11. Permissões de acesso
>
> Colaborador
>
> - Visualizar suas próprias solicitações.
> - Elaborar e editar suas questões.
> - Consultar questões autorizadas do banco.
> - Vincular questões às suas turmas compatíveis.
> - Acompanhar seu progresso.
> - Enviar questões para revisão.
> - Corrigir questões devolvidas.
>
> Organizador
>
> - Visualizar todas as solicitações.
> - Acessar a Matriz de Cobertura.
> - Gerenciar pendências.
> - Revisar e aprovar questões.
> - Solicitar ajustes.
> - Gerenciar vínculos.
> - Montar e finalizar avaliações.
> - Gerar arquivos para aplicação.
>
> As permissões devem ser verificadas no backend, não apenas na interface.
>
> 12. Diretrizes visuais
>
> - Manter a identidade visual azul-petróleo da Prancheta.
> - Utilizar uma interface compacta, limpa e profissional.
> - Priorizar o espaço destinado ao editor e à prévia.
> - Manter o painel de vinculação visível no canto direito.
> - Utilizar cores consistentes para os estados das solicitações.
> - Implementar salvamento automático.
> - Evitar janelas modais desnecessárias.
> - Utilizar tabelas compactas na Matriz de Cobertura.
> - Permitir recolher grupos de turmas e disciplinas.
> - Exibir informações complementares por meio de tooltips e painéis laterais.
>
> 13. Orientações para implementação
>
> Antes de implementar:
>
> 1. Analise a arquitetura e o código existente.
> 2. Identifique quais funcionalidades já estão implementadas.
> 3. Reutilize os componentes e estruturas de dados disponíveis.
> 4. Centralize as regras de compatibilidade em um único módulo reutilizável.
> 5. Preserve a compatibilidade com o editor principal e o banco de questões.
> 6. Evite substituir funcionalidades existentes sem necessidade.
> 7. Planeje eventuais migrações de banco de dados sem perda de informações.
> 8. Implemente testes automatizados para as combinações permitidas e proibidas.
> 9. Teste a duplicação de questões e possíveis tentativas de contornar as restrições.
> 10. Teste os cálculos de cobertura, aprovação e compartilhamento.
> 11. Garanta a sincronização entre o editor do colaborador, a Gestão de Pendências e a Matriz de Cobertura.
>
> O objetivo principal é reduzir o trabalho repetitivo dos professores, garantir a integridade das avaliações e permitir que o organizador acompanhe e finalize múltiplos simulados de maneira centralizada.

### Prompt 178

> (imagem do quadro "Preenchimento do cartão") coloque essas instruções de preenchimento sempre abaixo do cartão resposta

### Prompt 179

> Procure na internet, literatura e GitHub métodos para melhorar a organização automática das questões. Ainda não está bom pois está sobrando espaço. Teste a possibilidade de desativar a opção "manter questão inteira" caso ela possua somente texto

### Prompt 180

> (13 capturas de tela, sem texto, com uma proposta: "2. Interfaces que ainda precisamos detalhar" — planejamento do simulado, cadastro acadêmico, gestão de convites, central de revisão, central de montagem, central de impressão e central de resultados; "3. Central de gerenciamento do simulado"; "4. Funcionalidades adicionais interessantes"; "5. Organização geral dos menus")

### Prompt 181

> Quero diminuir a quantidade de funcionalidades no início. Estou pensando em remover a parte de estatísticas e nível das questões

> Sim (para esconder, mantendo os dados guardados, e publicar)

### Prompt 182

> O que mais dá pra remover pra diminuir a complexidade enquanto os professores fazem os primeiros testes?

> Esconda 1 e 2, com exceção de Detalhes de Meu progresso. Detalhes de Meu progresso eu decido depois

### Prompt 183

> por padrão, simulado com capa e cartão resposta deve importar as questões com diagramação em uma coluna

### Prompt 184

> E explica a diferença entre criar um simulado na página de edição da prancheta e um na central de simulados

> Faz sentido deixar separado ou é melhor colocar o simulado só na central?

> Sim (para colocar as duas opções em Nova avaliação e publicar)

### Prompt 185

> (imagem de um convite em formato de cartão azul: "Olá, Professor!", nome do simulado, ano, disciplina e quantidade, três passos, botão "Acessar e começar" e prazo) Faça o convite para colaborar ter esse formato. O formato anterior é pouco apelativo

### Prompt 186

> A central de simulados tem muitos botões e eu não sei por onde começar. Resolva esse problema na interface, remova o que não for necessário, renomeie pra ficar mais claro o que for preciso e agrupe o que puder. Procure na internet programas com funcionalidades parecidas

### Prompt 187

> Na interface de contribuir com questões, quando vou editar as questões, está faltando o editor de equações e outras ferramentas do editor de provas. Também gostaria de poder editar direto na prévia assim como no editor. Coloque as funcionalidades do editor na interface de contribuir com questões. Retire a parte da pontuação da questão. Isso é definido direto no editor depois

### Prompt 188

> Eu gostava do layout do pedido de questão avulsa. Só acho que faltaram algumas ferramentas essenciais como o editor de equações e algumas funcionalidades do editor de texto. Inclusive, eu queria manter o modelo antigo sem alterar muito, pois fica muito mais fácil de usar no celular

### Prompt 189

> Modificação ao responder a um pedido de colaboração: quem decide o tipo de questão é quem está solicitando as questões. Não é possível que o colaborador altere o tipo de questão. A pontuação é definida no editor de prova, após as questões serem aprovadas

### Prompt 190

> (imagem da janela Cadastros → Disciplinas) em cadastro, eu preciso atribuir cada disciplina pra um curso e pra um ano também

### Prompt 191

> Na barra da esquerda, onde tem cadastro, coloque uma catergoria "Cadastrar" logo abaixo de consultar. Separe o cadastro de professores, cursos, anos, disciplinas, turmas e disciplinas

### Prompt 192

> (imagens do Novo simulado e de Cadastros → Turmas) permita filtrar curso e turno na hora de listar as turmas que farão a prova. Em cadastros, permita alterar a ordem que as turmas aparecem

### Prompt 193

> quando eu atualizo a página na central de simulados, a página pisca mostrando o editor por um breve momento. pq isso?

> Corrigir e publicar

### Prompt 194

> (imagem da janela Cadastro de professores) Mude o título pra "Cadastrar". Permita alternar entre categorias sem precisar sair dessa tela

### Prompt 195

> ao casdastrar professores, coloque primeiro a disciplina, depois o ano, depois o curso. Ao adicionar novo professor, colapse as informações dos professores que já estão cadastrados

### Prompt 196

> (imagem do Novo pedido de questões com a lista de Disciplina aberta) a drop down list aqui tá com o estilo diferente das outras

### Prompt 197

> se o curso e o ano aparecerem antes, fica mais fácil filtrar quais as disciplina possíveis

### Prompt 198

> (imagem da página do pedido de questões com um cartão por turma) vamos alterar os pedidos avulsos pra ficar mais claro o que está sendo pedido. tente fazer a interface baseada na imagem. Caso exista algum pedido pendende que não especifique as turmas, atualize para todas as turmas de determinado curso

### Prompt 199

> (imagem da faixa com curso, ano, disciplina e tipo) quando eu digo todas as turmas, eu quis dizer todas as turmas de sistemas de energia renovável (3M1SER e 3V1SER). Com excessão do tipo de questão, as outras informações estão repetidas. Coloque a informação do tipo de questão dentro da solicitação

### Prompt 200

> (imagem do Simulado Técnico - 2º Trimestre no editor) ao criar um novo simulado pelo menu, siga o layout antigo

### Prompt 201

> (imagem do quadro de questões no celular) Equação por padrão já está selecionado mesmo sem eu estar editando uma equação. Tem que ter um indicativo que eu estou editando agora a questão 2. Colapse uma questão depois que ela for editada pela primeira vez.

### Prompt 202

> (imagem da prévia no celular) Quero poder editar direto na prévia, assim como no editor de texto

### Prompt 203

> (imagem do quadro no celular) Não gostei da largura do espaço da edição de texto ter ficado menor quando vou editar uma questão já pronta

### Prompt 204

> (imagem da prévia no celular) A prévia também diminuiu de tamanho.

### Prompt 205

> (imagem do quadro no celular) Os ícones colapsaram pra um linha só

### Prompt 206

> Permita limpar o texto já digitado na questão. Coloque a opção de excluir uma questão já criada

### Prompt 207

> (imagem da tela inicial no celular) Nessa tela, coloque "pedido por ..." em uma linha só. Na edição de questões, coloque título do documento; questões solicitadas: 3; tipo: múltipla escolha (definido por quem pediu), cada um em uma linha separada

### Prompt 208

> (imagem do quadro no celular) Adicione um botão de cancelar que volta pra página anterior. Pergunte se realmente deseja cancelar, caso a questão não esteja vazia

### Prompt 209

> (imagem da tela inicial no celular) A tag "em elaboração" deve se movida pra altura da tag "matutino"

### Prompt 210

> (imagem do quadro no celular) Nessa prévia de questão objetiva, coloque 5 alternativas

### Prompt 211

> (imagem da tela inicial no celular) Coloque abaixo do botão de enviar as questões uma seção de "Solicitações encerradas", indique se foi atendida ou expirada

### Prompt 212

> Coloque a data também na solicitação encerrada

### Prompt 213

> Coloque a data que  a solicitação foi recebida e a data que foi entregue

### Prompt 214

> ao organizar automaticamente, permita quebrar as questões que não possuem figuras e tabelas automaticamente. Permita a quebra apenas se a questão inteira continuar na mesma página

### Prompt 215

> (imagem de uma questão dividida) coloque a ferramenta de zoom na parte de cima do editor, como estava anteriormente. Ao quebrar a questão o texto tem que alinhar na mesma altura do início da primeira coluna. Na imagem em anexo, a alternativa C está mais alta que o início do texto da questão 1

### Prompt 216

> as questões que estou editando no celular a partir de um convite não aparecem atualizadas no computador, mesmo eu usando o mesmo link

### Prompt 217

> (imagem do botão da barra da esquerda) já é possível colapsar a estrutura da avaliação por outro lugar. retire esse botão que está redundante

### Prompt 218

> (imagem da janela Inserir elemento) separe o que está no botão de inserir elementos e coloque na barra de menu: nova questão, novo texto, etc...

### Prompt 219

> no novo pedido de questões, quero poder escolher a turma cadastrada também. A medida que vou escolhendo um campo, filtre as opções dos outros com base nas turmas cadastradas. Delete disciplinas de turmas que não estão cadastradas atualmente

### Prompt 220

> (imagem do editor no celular) Verifique como o editor está implementado e adapte a interface para funcionar no celular também

### Prompt 221

> (imagem de Cadastros → Professores no celular) Existem cursos além dos cadastrados como escolha nessa tela. A medida que vou escolhendo os campos, os outros devem ser filtrados. Coloque a drop down list no mesmo estilo das outras usadas na página

### Prompt 222

> Coloque cadastro como um botão novo dentro da aba colaboração

### Prompt 223

> coloque cadastros em um menu depois de colaboração

### Prompt 224

> (imagem de Cadastrar → Professores com a lista Curso aberta) aqui não está aparecendo os cursos cadastrados

### Prompt 225

> (imagem de Cadastrar → Turmas) os turnos possíveis são matutino e vespertino

### Prompt 226

> ao cadastrar professores, preciso vinculá-lo às turmas existentes também

### Prompt 227

> coloque uma borda mais escura no professor que está sendo editado atualmente

### Prompt 228

> (imagem do convite) no computador, coloque o progresso geral como uma barra ocupando toda a largura. Coloque dicas importantes ocupando toda largura em cima de progresso geral

### Prompt 229

> organize a lista de turmas em ordem alfabética

### Prompt 230

> nos vínculos acadêmicos, preencha os outros campos caso seja selecionada a turma pela checkbox

### Prompt 231

> exiba as turmas sempre em ordem alfabética

### Prompt 232

> (imagem do cadastro de professor no celular) Já entende-se que as turmas 3m1ser é do terceiro ano matutino do curso de sistemas de energias renováveis. Após escolher as turmas, as outras informações sobre ano e curso não são mais relevantes. Dê um jeito dessas informações aparecerem só quando eu estiver buscando as turmas e depois não é necessário mais

### Prompt 233

> (imagem do cadastro de turmas no celular) Coloque uma linha mais escura pra separar as turmas

### Prompt 234

> (imagem do convite no celular) No celular, dicas importantes também deve estar acima de progresso geral

### Prompt 235

> Eu queria a opção de incluir recuperação nos pedidos avulsos

### Prompt 236

> (imagem do convite no celular) Coloque a turma e matutino na linha de baixo, assim como está no vespertino

### Prompt 237

> (imagem do convite no celular) Coloque o texto recuperação em vermelho

### Prompt 238

> Consegue colocar os pedidos lado a lado caso haja recuperação? Tente diminuir a largura do card pra isso

### Prompt 239

> (imagem do convite no celular) Alinhe os textos da prova regular e recuperação nas mesmas linhas

### Prompt 240

> (imagem de um diagrama com as questões A e B cruzadas entre turnos) Como eu poderia mostrar as questões aproveitadas modificando o design atual?
>
> Sim (aplicar o modelo da prévia)

### Prompt 241

> Ao corrigir uma questão, atualize também na outra turma

### Prompt 242

> (imagem da Matriz de Cobertura no celular) Faça as tabelas terem o mesmo tamanho

### Prompt 243

> Use o mesmo esquema de cor pra destacar as palavras matutino e vespertino

### Prompt 244

> (imagem dos cartões do convite no celular) Nessa tela, na prova regular, use as cores do turno para colorir o card

### Prompt 245

> Eu queria só onde aparece questões a, questões b, etc com a cor do turno. O resto é pra deixar como estava

### Prompt 246

> (imagem dos cartões do convite no celular) Escrevi questões diferentes para 3m1ser recuperação e não mudou pra questões d

### Prompt 247

> Ao adicionar uma turma na hora de cadastrar turma, só mude a posição se todos os campos estiverem preenchidos.

### Prompt 248

> A central de convites está confusa. Melhore a interface e o texto. Use cores pra destaque quando necessário. Pesquise no GitHub estilos visuais pra melhorar a interface

### Prompt 249

> Retire o que está repetido entre pedidos e central de convites

### Prompt 250

> Consegue mudar o nome de pedidos e central de convites pra ficar mais fácil de entender a diferença?

### Prompt 251

> Não tem como juntar os dois não?

### Prompt 252

> É possível mandar o email automaticamente?
>
> Sim, prepare o envio automático pelo meu Gmail. Por enquanto vou usar minha conta pessoal para testar

### Prompt 253

> Acrescente os avisos

### Prompt 254

> o botão de conta e sincronização pode ser excluído de dentro de colaboração pois já existe um botão no canto superior direito da tela  pra isso

### Prompt 255

> em cadastros, mude a cor da interface para o que estamos usando em Pedido de questões

### Prompt 256

> nos cadastros de professores, adicioce a opção de editar e excluir no estilo desse card

### Prompt 257

> acerte o relógio da aplicação para usar o fuso horário gmt -3. O link que deveria valer até 23:59 de hoje já está espirado. Acerte também o prazo desse link pra expirar 0:00 do dia 27/12/26

### Prompt 258

> no simulado compartilhado quero que separe o progresso da prova regular e recuperação

### Prompt 259

> cadastros não precisa aparecer nessa tela já que existem botões específicos pra isso

### Prompt 260

> na aba de disciplinas, vamos organizar por curso e ano. Depois de escolher curso e ano, eu posso colocar as disciplinas

### Prompt 261

> na aba de turmas, também adicionar os botões de editar e excluir

### Prompt 262

> ao deletar uma questão que foi importada, quero que ela seja subtraída no painel do simulado também

### Prompt 263

> coloque o botão importar de novo no lugar de importada. A barra de progresso principal de painel do simulado da prova regular e recuperação devem ser azuis. Deixe apenas as barras de progresso por disciplina com cor

### Prompt 264

> quero poder editar pedidos que já foram finalizados. Caso eu peça mais questões, a pessoa que respondeu ao pedido deve ser avisado que foram pedidas questões adicionais

### Prompt 265

> na tela de disciplinas, deixe fixo os cursos e use uma coluna pra cada um dos anos. Dentro de cada coluna eu posso adicionar as disciplinas

### Prompt 266

> cursos e anos também deve utilizar os botões de editar e excluir

### Prompt 267

> em turmas, coloque uma coluna pra matutino e uma pro vespertino

### Prompt 268

> troque o botão todas as turmas do topo por um botão voltar na parte de baixo

### Prompt 269

> na sugestão de usar questões de outra turma, informe o turno

### Prompt 270

> Não consigo colapsar aguardando questões. O pedido que vou concluído não tem turma atribuída (coloque a turma 3V1ELT pra resolver). Na hora de pedir mais questões, quero a possibilidade de escolher a turma e se precisa de recuperação

### Prompt 271

> Lebre de usar as cores pra matutino e vespertino nas tags

### Prompt 272

> Não preciso mais ver a prévia do convite e nem a opção de mandar email. Deixe apenas o botão enviar agora pelo meu gmail

### Prompt 273

> Aqui eu pedi questões adicionais, mas gostaria que aparecesse também as questões que já foram enviadas pra essa mesma disciplina

### Prompt 274

> Junte o que for pro mesmo curso e mesmo ano nas questões adicionais

### Prompt 275

> E se eu já tenho questões enviadas de uma turma e peço adicionais? Ela não deveria aparecer no card, mesmo que bloqueada para edição?

### Prompt 276

> O card das questões a da 3v1elt estão deformados. As questões já enviadas da prova regular da 3v1elt deveria ser questões b, não?

### Prompt 277

> Coloque a barra de progresso da solicitação já atendida e os textos alinhas corretamente

### Prompt 278

> A turma 3V1ELT já tinha 2 questões importadas e só faltava uma. Não seria interessante aparecer a barra de progresso com as questões que já foram importadas? Como eu gero um link depois que o atual venceu?

### Prompt 279

> Essas duas informações não são redundantes?

### Prompt 280

> Em pedidos fala que falta questão (2/3), mas essa informação não aparece na hora de editar questões

### Prompt 281

> Falta 1 questão pra 3v1elt, mas a recuperação da 3m1elt diz que já está completa, mesmo que uma das questões não tenha sido importada

### Prompt 282

> Coloque o botão de voltar de volta na parte de cima

### Prompt 283

> Sempre liste primeiro a prova regular, depois a recuperação. Coloque o nome do curso e série abaixo do nome da disciplina

### Prompt 284

> Essas duas telas separadas são necessárias?
>
> Sim (juntar o Painel do simulado e os Pedidos numa tela só)

### Prompt 285

> Olha o email que tá sendo enviado. O pedido está todo quebrado. Quando tiver questões adicionais, mande um aviso apenas com as adicionais. Não precisa repetir o que já foi pedido. Além disso, está sobrando espaço na borda da moldura (vídeo)

### Prompt 286

> Consegue separar as questões adicionais das questões que não foram entregues de um pedido anterior?

### Prompt 287

> Vamos supor que eu não precise mais de uma questão que não foi entregue. Como fica o próximo aviso?
>
> Sim (separar as que faltam das adicionais na tela de editar pedido)

### Prompt 288

> Não seria interessante me mostrar quais pedidos não foram atendidos pra eu decidir se quero pedir elas novamente ou não?

### Prompt 289

> E como ficam essas situações na tela de edição de questões?

### Prompt 290

> Teste tudo relacionado ao envio de pedido de questões e cadastro e verifique se o estilo visual é coerente

### Prompt 291

> Teste também a central de simulados no celular

### Prompt 292

> Teste também gerar o PDF pelo celular

### Prompt 293

> Analize a central de pedidos. Veja se não está confuso e se é possível simplificar a interface, substituindo texto por ícones por exemplo. Os ícones precisam mostrar a descrição da função com mouse hover. Verifique a possibilidade de colapsar em partes a interface que está muito carregada

### Prompt 294

> Que tal criar uma aba para questões que chegaram, uma pra falta questão é uma pra falta avisar? Acha que fica melhor ou vai aumentar a complexidade?

### Prompt 295

> Faça o mesmo com links de acesso e a central de simulados

### Prompt 296

> Olha nessas imagens. Só aparece o botão de adicionar imagem em uma. Na outra só aparece botão de equação, tabela, etc

### Prompt 297

> No cabeçalho da prancheta, coloque um botão pra alternar entre o editor e o corretor

### Prompt 298

> Crie um botão pra central de simulados também / Remova esses atalhos de outros lugares

### Prompt 299

> Remova também o Corrigir pelo celular da aba Revisão

### Prompt 300

> Todos os botões que não tem texto, coloque a descrição para mouse hover

### Prompt 301

> Sim, pode baixar e criar o botão. Também mostre o texto errado sublinhado em vermelho automaticamente / Ao analisar uma questão pedida, permita mostrar o texto com sublinhado vermelho. Na edição das questões no link compartilhado também quero o sublinhado em vermelho

### Prompt 302

> aqui deveriam ter outras abas, não? Inclusive, coloque Finalizados em uma nova aba, na mesma altura da aba Aguardando

### Prompt 303

> só libere as provas de recupeção da disciplina se as questões da prova regular estiverem prontas. Caso a disciplina do pedido tenha só tenha questões de recuração, permita editar normalmente

### Prompt 304

> Pendente precisa ficar com o ícone vermelho. A tag Falta do pedido anterior deve ter outra cor. Questões que faltam devem tem o ícone Faltam do pedido anterior

### Prompt 305

> retire essa barra lateral e coloque o que estiver nela na barra de menus. Banco de questões deve ir para a aba Colaboração

### Prompt 306

> Permita enviar o pedido de questões parcialmente, ou seja, quero poder enviar as questões da prova regular enquanto ainda preparo a prova de recuperação

### Prompt 307

> por que a questão não tá aparecendo em uma coluna?

### Prompt 308

> Permita editar a recuperação mesmo que a prova regular não esteja pronta

### Prompt 309

> Aqui, organize uma informação por linha: nome da disciplina, nome do curso, turma. O ano não é necessário porque a turma já indica o ano

### Prompt 310

> dê um jeito de alinhar a esquerda dos botões matutino e vespertino. Faça recuperação também ficar alinhada depois disso, mesmo que tenha que aumentar o tamanho do botão do matutino

### Prompt 311

> Você não deve contar a recuperação como uma turma nova. Considere somente o número de turmas independente de ter recuperação ou não

### Prompt 312

> Será que não é melhor já deixar ativada a pré visualização na hora de editar a questão?

### Prompt 313

> No computador, faça a prévia lado a lado para aproveitar o espaço

### Prompt 314

> Em cadastros, vamos remover a opção de editar os anos. Sempre será 1°, 2° e 3° ano

### Prompt 315

> 3+1+2

### Prompt 316

> Parte das minhas solicitações de questões sumiram

### Prompt 317

> Quero poder estender o prazo depois que o prazo expirou

### Prompt 318

> Nessa tela tem que organizar melhor pra ficar mais fácil de editar no celular

### Prompt 319

> Precisa repetir essas informações?

### Prompt 320

> Tente juntar isso

### Prompt 321

> O layout tá quebrando

### Prompt 322

> Coloque uma seta de voltar, à esquerda do botão de fechar. Veja se em outro lugares isso também é necessário

### Prompt 323

> É necessária essa informação toda?

### Prompt 324

> Consegue deixar isso mais compacto?

### Prompt 325

> Deixe a tela de pedir mais questões compacta também

### Prompt 326

> Ao voltar dessa tela, não role para o todo a tela anterior

### Prompt 327

> A turma 3M1SER já quer dizer que é o terceiro ano de Sistemas de energia renovável. Dá pra diminuir baseado nisso quando a turma específica já estiver selecionada?

### Prompt 328

> Faça o mesmo na tela de Aguardando

### Prompt 329

> Por que em comandos elétricos a edição é para o conjunto e eletrônica de potência é separado? / Sim, deixe iguais nas duas disciplinas

### Prompt 330

> Permita entregar parcialmente as questões pedidas. As questões prontas podem ser entregues a qualquer hora

### Prompt 331

> Troque editar e excluir por ícones

### Prompt 332

> Vamos limitar os envios. É possível enviar todas as regulares de uma prova e todas as recuperações. É possível também enviar por ano. Por exemplo, eu posso enviar todas as regulares do primeiro ano quando ficarem prontas

### Prompt 333

> Nessas telas, deixe somente o botão de voltar. O botão de fechar fica só na tela inicial de Pedido de questões

### Prompt 334

> Deixe o Corretor com o mesmo estilo do editor

### Prompt 335

> Sim, faça o mesmo na página do professor

### Prompt 336

> Troque editar e excluir por ícones na página do professor

### Prompt 337

> Faça o mesmo na página de simulados do professor

### Prompt 338

> Faça o mesmo na central de simulados

### Prompt 339

> As instruções e cartão resposta devem ficar dentro do mesmo quadro como na prova anterior.

### Prompt 340

> Não mostre a pontuação de cada questão na capa

### Prompt 341

> Sim, corrija os cinco pontos e publique no site

### Prompt 342

> Sim, corrija os seis pontos e publique no site

### Prompt 343

> Sim, corrija os quatro pontos e publique no site

### Prompt 344

> Sim, corrija essa falha e publique no site

### Prompt 345

> Sim (corrigir os sete pontos no editor e publicar no site)

### Prompt 346

> Sim, corrija os sete pontos e publique no site

### Prompt 347

> Consegue mostrar essas linhas conectando as questões quando elas forem compartilhadas pra mais de uma prova/turma?

### Prompt 348

> Mostre as linhas apenas quando as questões já tiverem sido aproveitadas

### Prompt 349

> Por que no modo de visualização de questões, a página da capa quebra?

### Prompt 350

> Nessa tela, não mude o campo dos filtros quando eu escolher a turma. Se eu quiser escolher duas turmas de cursos diferentes fica mais complicado se filtrar assim

### Prompt 351

> Mesma coisa aqui / Verifique os filtros em todos os lugares

### Prompt 352

> Na hora de escolher pra quem, quero ver os professores cadastrados

### Prompt 353

> Faça o mesmo ao editar um pedido já feito

### Prompt 354

> pra um novo pedido, essa tela não está abrindo no topo

### Prompt 355

> quero que mostre os professores cadastrados. Abaixo deve mostrar automaticamente o email do professor em cinza

### Prompt 356

> Enquanto estou digitando a questão, a formatação fica mudando

### Prompt 357

> Coloque no mesmo estilo das outras drop down lists

### Prompt 358

> O botão de editar pedido deve aparecer aqui e não somente quando eu expandir

### Prompt 359

> Deixe o número de questões vazio por enquanto pra pessoa lembrar de alterar ou deixe em cinza como sugestão

### Prompt 360

> Caso não seja pedido recuperação junto, pergunte antes de fechar o pedido

### Prompt 361

> Por que está separado? Eu posso usar as mesmas questões pra todas as turmas do mesmo turno

### Prompt 362

> 1M1ELT deve valer também pra 1M1AID

### Prompt 363

> Faça o mesmo botão Editar na aba Falta avisar

### Prompt 364

> Separe os professores em dois blocos e coloque um botão de editar visível quando o bloco estiver fechado

### Prompt 365

> Sim, crie o aviso de versão nova

### Prompt 366

> Teste também na Central de simulados com uma edição aberta

### Prompt 367

> Não precisa colocar outra caixa na hora de estender a solicitação

### Prompt 368

> Sim, coloque o campo Prova no Editar e o aviso

### Prompt 369

> Faça o mesmo na aba Falta avisar

### Prompt 370

> Agora o pedido tem que avisar pra qual prova ele é. Talvez se interessante poder mudar a prova ali na parte de cima, não?

### Prompt 371

> Faça o mesmo na central de simulados

### Prompt 372

> Não consigo estender o que não faz parte do documento atual. Tem como mudar a cor da borda dos pedidos que fazem parte do documento selecionado?

### Prompt 373

> O problema é que a tela não rola quando Clico no botão, então parece que não abriu

### Prompt 374

> Teste também os Cadastros no celular

### Prompt 375

> Teste também a Central de simulados no celular

### Prompt 376

> Na hora de fazer a solicitação de colaboração, coloque prova regular e recuperação como toggle switch. Por padrão, deixe habilitado regular e recuperação

### Prompt 377

> Coloque essas drop down lists no estilo usado nas outras partes da api

### Prompt 378

> Os toggle buttons ficaram tortos

### Prompt 379

> Para as barras de progresso, use apenas o estilo de cor azul/azul claro

### Prompt 380

> Quando eu escolher o curso, não marque as turmas, só filtre

### Prompt 381

> Em todas as drop down lists da aplicação, verifique se o estilo usado é o branco. Troque pro branco caso seja necessário

### Prompt 382

> Teste também as listas no Corretor pelo celular

### Prompt 383

> Não precisa do texto escrito escolha. Pode ser só o traço. Acerte isso em todas as telas

### Prompt 384

> O ícone para sair de visualizar impressão deve ser um olho cortado no mesmo lugar

### Prompt 385

> O nome da prova deveria estar centralizado verticalmente na drop down list

### Prompt 386

> Esse monte de caixa uma dentro da outra fica estranho

### Prompt 387

> Teste também as listas na página do convite pelo celular

### Prompt 388

> Deixe a linha cheia apenas quando todas as questões estiverem prontas e forem aproveitadas. Caso não tenha terminado tudo, deixe pontilhada a linha

### Prompt 389

> Teste também as listas na Central de simulados pelo celular

### Prompt 390

> Teste também as listas na Central de simulados pelo celular
