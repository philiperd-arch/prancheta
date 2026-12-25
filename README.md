# Prancheta

Editor local de avaliações e materiais didáticos. A primeira abertura inclui uma avaliação de Comandos Elétricos com duas questões objetivas e uma discursiva.

## Instalação e execução

Requer Node.js 22.12 ou superior e pnpm.

```sh
pnpm install
pnpm dev
```

Abra o endereço mostrado pelo Vite. Use sempre o mesmo navegador e endereço para reencontrar as avaliações salvas no IndexedDB. Os campos válidos de **Propriedades** atualizam a folha e são salvos automaticamente, assim como as ações de adicionar ou mover blocos. **Salvar** grava novamente o estado atual.

```sh
pnpm test
pnpm build
pnpm preview
```

A prévia da compilação pode usar outra porta e, portanto, um armazenamento local diferente.

## Atualização automática a partir do GitHub

As mudanças também podem ser enviadas direto ao GitHub (sem passar por esta pasta). Para a pasta do computador acompanhar sozinha:

1. Uma vez, no GitHub Desktop: **Fetch origin** e **Pull origin** (para estes arquivos chegarem aqui).
2. Dê dois cliques em **Instalar atualizacao automatica.bat**. Ele cria duas tarefas no Agendador de Tarefas do Windows (ao entrar no Windows e a cada 10 minutos) e já faz a primeira atualização.
3. Daí em diante, **Atualizar do GitHub.bat** roda escondido (por `atualizar-oculto.vbs`) e faz o `git pull` com o Git do GitHub Desktop. Ele só atualiza a branch `main` e **não faz nada se houver alterações suas sem commit** — nada é sobrescrito; tenta de novo na próxima vez.

O que aconteceu em cada rodada fica em `%LOCALAPPDATA%\Prancheta\atualizar.log`. Para desligar: abra um terminal nesta pasta e rode `"Instalar atualizacao automatica.bat" remover` (ou apague as tarefas "Prancheta - atualizar do GitHub" no Agendador de Tarefas). Também dá para rodar **Atualizar do GitHub.bat** à mão quando quiser.

## Atalhos e produtividade

- **Atalhos:**
  - Ctrl+S salva.
  - Ctrl+Z e Ctrl+Y desfazem e refazem a última alteração na prova, mesmo com o foco numa lista do painel (ex.: logo depois de trocar o tipo da questão), e a questão continua selecionada. Dentro de um campo de texto, desfazem a digitação.
  - Ctrl+C, Ctrl+X e Ctrl+V copiam, recortam e colam a questão ou o bloco selecionado. A cópia entra logo depois do item selecionado e pode ser colada em outra avaliação, levando imagens e categoria. Com o cursor dentro do texto, os atalhos copiam e colam só o texto.
  - Ctrl+D duplica a questão.
  - Alt+↑ e Alt+↓ movem a questão.
  - Delete manda a questão para a lixeira e Enter começa a editar (com o foco na folha ou na lista).
  - Ctrl+F e Ctrl+H abrem Localizar e substituir.
  - Esc conclui a edição.
- **Menu do botão direito** numa questão ou bloco (na folha ou na lista): editar texto, comentar, copiar, recortar, colar depois desta, duplicar, subir, descer e mover para a lixeira. Dentro do texto em edição, o botão direito continua mostrando o menu normal, com o corretor ortográfico.
- **Páginas ao vivo:** enquanto você digita, a quebra das páginas é refeita a cada pausa, sem perder o cursor.
- **Números de página:** a contagem "Página X de Y" começa na folha da primeira questão. Capa, cartão-resposta e textos antes dela ficam sem número e fora do total.
- **Pré-visualizar:** os painéis laterais e a faixa somem com um esmaecimento suave, sem tirar a folha do lugar.
- **Painel de propriedades** (à direita), com três abas que acompanham o que está selecionado: **Avaliação** (nada ou o cabeçalho selecionado), **Questão** ou **Bloco**, e **Página** (clique num espaço vazio da folha). Também dá para trocar de aba à mão. As opções ficam em seções que abrem e fecham, e o editor lembra quais você deixou abertas.
  - **Avaliação:** Identificação (tipo, título, instituição, subtítulo), Cabeçalho e rodapé, Curso e turmas, Pontuação (meta, soma e Distribuir pontos), Capa e cartão-resposta, e Aparência (legenda e disciplinas).
  - **Questão:** tipo, **título curto** (opcional, aparece só na lista da esquerda), disciplina ou categoria, pontuação, **Fixar pontuação** (a distribuição automática não mexe nela), diagramação, gabarito, resolução do professor e comentários. Com uma imagem, tabela ou equação selecionada, as opções dela aparecem no alto.
  - **Página:** colunas, orientação e margens.
- **Setas entre questões:** editando o texto de uma questão, ↓ na última linha passa para o começo do texto da questão (ou bloco de texto) seguinte, e ↑ na primeira linha volta para o fim da anterior.
- **Imagens:**
  - Arraste uma imagem do computador para cima de uma questão na folha; ela entra depois do bloco onde foi solta.
  - Na questão em edição, clique na imagem: aparecem 8 alças, como no Word. Os cantos mudam o tamanho mantendo a proporção; as laterais mudam só a largura e as de cima/baixo só a altura. Na faixa, **Largura** e **Altura** em centímetros, com a opção **Proporção** (ligada: uma acompanha a outra). **Restaurar** desfaz corte e distorção.
  - **Cortar:** com a imagem selecionada, clique em Cortar na faixa. A imagem inteira aparece esmaecida e a parte que fica, clara, com alças pretas. Arraste as alças (ou o meio, para mover o recorte). Enter ou clicar fora conclui; Esc cancela; Ctrl+Z desfaz. O tamanho visível da imagem se mantém.
- **Tabelas:** na questão em edição, as células são editadas direto na folha. Enter desce para a célula de baixo. A faixa insere ou exclui linhas e colunas.
- **Matemática direto no texto** (enunciado, alternativas, subitens e blocos de texto):
  - Digite `$V = R \cdot I$`: assim que vem o primeiro caractere depois do `$`, abre o editor visual com o cursor no campo **LaTeX** da janela, e a fórmula pronta aparece na folha a cada tecla; ao digitar o `$` do fim, ela é concluída e o cursor segue no texto. Uma linha com `$$P = V \cdot I$$` vira fórmula centralizada, dentro do mesmo texto. `R$ 10` e `R$10,00` continuam sendo dinheiro (o `$` de abertura não pode vir logo depois de letra ou algarismo, nem antes de espaço).
  - **Um clique em qualquer fórmula** da questão em edição (no meio do texto, centralizada, abaixo do texto ou numa alternativa) abre o editor visual na própria equação, com a janela ao lado; se a questão ainda não estiver em edição, dê dois cliques. Com o editor visual aberto, **um clique em outra fórmula** da questão conclui a atual e passa o editor para ela.
  - Pelo teclado, ← →, Backspace ou Delete encostados numa fórmula também abrem o editor visual nela; ← → nas pontas saem e devolvem o cursor ao texto. O código LaTeX aparece só na janela do editor visual, nunca no meio do texto.
  - **Atalhos de símbolos** fora das fórmulas: `\alpha` + espaço → α (também `\theta`, `\Omega`, `\pi`, `\mu`, `\Delta`, `\deg` → °, `\pm`, `\approx`, `\leq`, `\infty`…), `->` → →, `<-` → ←, `=>` → ⇒, `<=` → ≤, `>=` → ≥, `!=` → ≠, `+-` → ±, `~=` → ≈, `x^2` → x², `H_2O` → H₂O. **Ctrl+Z** logo depois desfaz a troca. Dentro de uma fórmula nada é trocado (é LaTeX).
  - **Sugestões ao digitar `\`:** aparece uma lista com a prévia (fração, raiz, somatório, integral, limite, vetor, letras gregas, operadores, setas…). ↑ ↓ escolhem, Enter ou Tab inserem, Esc fecha. Dentro de uma fórmula entra o comando LaTeX (com o cursor no primeiro `{}`); fora dela, símbolos entram como caractere e estruturas (fração, raiz…) entram como fórmula já aberta para preencher.
  - **Equações centralizadas navegáveis:** ↑ e ↓ entram na fórmula centralizada que está na linha de cima/de baixo (abrindo o editor visual) e saem dela para a linha seguinte, como no texto. A **equação abaixo do texto** (bloco próprio) também virou um campo: as setas chegam nela vindas do enunciado ou das alternativas, e o editor visual abre nela. Escrever texto ao lado dela transforma o bloco em texto com a equação centralizada dentro; apagar tudo remove o bloco.
  - **Editor visual (como o do Word), para quem não conhece LaTeX** — a própria equação na folha vira o quadro de edição (contorno azul): você digita nela e vê o resultado ali mesmo; clicar dentro dela posiciona o cursor. A janela com os botões abre fora da caixa da questão, à direita e na altura do topo dela (numa questão comprida, na altura da equação; sem espaço à direita, vai para a esquerda e, em telas estreitas, abaixo ou acima da equação), e pode ser **arrastada pelo título** para qualquer lugar (fica onde você deixou até fechar); a equação aberta fica com contorno azul e a etiqueta **✎ Editando** ao lado (não sai na impressão). Enter ou clicar fora conclui, Esc cancela: botão **ƒx**, **Inserir → Equação**, ou **Alt+=** no texto. A equação aparece montada, com caixas tracejadas para preencher: digite normalmente; `^` abre a potência, `_` o índice, `/` transforma o que vem antes em fração (como no Word), `\nome` + espaço vira símbolo ou estrutura (`\alpha`, `\sqrt`, `\sum`, `\vec`…). Setas, **Tab** e ↑ ↓ andam entre as caixas (numerador/denominador, limites); Backspace numa caixa vazia desfaz a estrutura; Ctrl+Z desfaz; **Enter** conclui. Os botões da janela (fração, raiz, potência, somatório, integral, limite, parênteses, vetor, gregas, operadores, setas, elétrica) inserem a estrutura com as caixas vazias. Tudo é guardado em LaTeX: o campo **LaTeX**, embaixo dos botões, mostra o código e pode ser editado; as caixas e o código mudam juntos, e os botões inserem onde o cursor estiver. Trechos que o editor visual não monta (matrizes, sistemas) aparecem prontos e são mantidos como estão.
- **Fórmulas:** o campo LaTeX da faixa mostra a prévia na folha enquanto você digita. O botão √x insere fração, raiz, potência, índice e símbolos (Ω, µ, Δ, π, ≤, ≈…); com um trecho selecionado, ele entra dentro da estrutura.
- **Importar questões** (aba **Inserir**): cole questões do Word, de um PDF ou de outra prova. Abaixo do texto aparece cada questão reconhecida com o **enunciado completo e as alternativas com a letra** (a correta em verde), o tipo, os pontos e o gabarito, para conferir antes de adicionar. Tudo entra como **texto sem formatação** (caracteres invisíveis do Word e do PDF são removidos). O editor reconhece:
  - questões numeradas: 1), 2., Questão 3;
  - alternativas: a) b) ou (A) (B), inclusive na mesma linha;
  - pontuação: (2,0 pts);
  - gabarito: "Resposta: B" ou um * depois da alternativa correta.

  Ao colar esse tipo de texto no enunciado de uma questão, o editor oferece fazer a separação automaticamente.
- **Banco de questões** (na lista da esquerda, abaixo da Lixeira):
  - Os botões **Lista** e **Quadro** alternam a visualização: em lista, uma linha por questão; em quadro, cartões com o enunciado, as alternativas e o gabarito destacado, com a cor da categoria no topo. A escolha fica guardada.
  - Para guardar, clique com o botão direito numa questão e escolha "Guardar no banco de questões". A cópia leva gabarito, imagens e categoria.
  - Na janela do banco: busca por palavras (ignora acentos), filtros por categoria e tipo, e "Inserir" (uma ou várias selecionadas), que coloca as questões depois da questão selecionada. A categoria é criada na prova se ainda não existir.
  - O banco é compartilhado online junto com as avaliações.
- **Localizar e substituir** (aba **Formatação** ou Ctrl+H): busca em enunciados, alternativas, subitens, textos e resoluções, com as opções de diferenciar maiúsculas e de palavra inteira. Substitui sem mexer na formatação.
- **Verificar avaliação** (aba **Revisão**) abre a central de revisão: questões, pontuação e folhas; uma lista de conferência (pontuação, numeração, textos, gabaritos, repetições, disciplinas, imagens, conteúdo que não cabe na folha e cartão-resposta); e o gráfico com quantas vezes cada letra é a resposta certa, com aviso quando a distribuição é desigual. Clique numa pendência para ir até a questão; **Voltar à revisão**, na barra de baixo, reabre a lista. Clicar numa barra do gráfico mostra as questões daquela letra. Ao gerar o PDF, a revisão aparece se houver erros.
- **Comentários:** pelo menu do botão direito ou no painel de propriedades da questão. Questões com comentários abertos mostram um balão 💬 na folha e na lista. Os comentários podem ser resolvidos ou apagados e não saem na impressão.
- **Histórico de versões** (aba **Arquivo**): restaura uma versão anterior da avaliação (dá para desfazer) ou abre a versão como cópia.
  - Neste navegador, uma versão é guardada a cada 10 minutos de trabalho, até 40 por avaliação.
  - Online, o Supabase guarda uma versão a cada 10 minutos por 180 dias.

## Uso online e compartilhado

O editor pode ser publicado no GitHub Pages, com as avaliações guardadas no Supabase. Assim, mais de uma pessoa pode ver e editar as mesmas provas, cada uma com seu e-mail e sua senha. O passo a passo está em [PUBLICAR ONLINE.md](PUBLICAR%20ONLINE.md).

- **Tela de entrada:** com `src/cloud-config.js` preenchido, o editor e o corretor abrem numa tela de login e não mostram nenhuma avaliação, turma ou nota antes de entrar. Ao sair da conta, a tela volta. O login fica guardado no navegador, então não é preciso entrar toda vez.
- Com `src/cloud-config.js` preenchido, aparece o botão da conta no topo. A barra de status mostra se está **Sincronizado online** e avisa quando outra pessoa está editando a mesma avaliação.
- O editor sincroniza logo depois de cada alteração e verifica alterações dos outros a cada 15 segundos. Quando duas pessoas alteram a mesma avaliação, as mudanças são juntadas questão por questão.
- **Presença:** a questão que outra pessoa está editando aparece com uma etiqueta roxa (✎ nome) na folha e na lista.
- Sem internet, tudo continua salvo no navegador e é enviado quando a conexão volta. Alterações recebidas de outra pessoa limpam o histórico de Desfazer.
- Com `src/cloud-config.js` em branco, o editor funciona como antes, só no navegador.

## Central de simulados (várias turmas)

Em **Colaboração → Central de simulados** (ou no ícone da barra da esquerda), com a conta online ligada. Serve para pedir questões para muitas provas de uma vez e usar a mesma questão em várias turmas, sem copiar. **Antes do primeiro uso, rode o `supabase.sql` de novo no Supabase** (veja [PUBLICAR ONLINE.md](PUBLICAR%20ONLINE.md)). O pedido de uma prova só, descrito na seção seguinte, continua como era.

O menu tem o **Início**, os **cinco passos** numerados e o que é só para **consultar** (Quadro geral, Banco de questões, Cadastros e Todos os simulados). O **Início** mostra o que fazer agora, com um botão que leva direto para lá, o que mais dá para adiantar e a situação de cada passo. No fim de cada passo há um botão para o seguinte. Os filtros ficam recolhidos em **Filtrar**.

1. **Planejar:** em **Criar simulado** (ou **Todos os simulados → Novo simulado**), marque as turmas (prova regular e recuperação), confira o turno, diga quantas questões cada disciplina precisa, o valor de cada questão (opcional), o professor e o prazo. **Copiar de um simulado anterior** traz turmas, disciplinas, quantidades, valores e professores de um simulado anterior (sem questões nem prazo). **Preencher professores automaticamente** completa as disciplinas sem professor pelos vínculos e equilibra a quantidade entre os que dão a mesma disciplina. O turno vem do nome da turma (3**M**1AID, 3**V**1AID) e também fica em Cadastros → Turmas.
2. **Convidar professores:** mostra quem ainda não foi convidado, não abriu o link, não começou, está fazendo ou já entregou. **Convidar** e **Lembrar** montam um convite em formato de cartão, com o que foi pedido, os passos, o prazo e o botão com o link pessoal. **Copiar e abrir o Gmail** copia o cartão e abre o e-mail com destinatário e assunto; cole com Ctrl+V e envie. Há também a versão só em texto, para WhatsApp. Nada é enviado sozinho. **Trocar professor** passa para outra pessoa só os pedidos com questão faltando. Clique no nome para ver os pedidos de cada um.
   Enquanto isso, **o professor escreve** no link dele, direto na folha, com as ferramentas do editor de provas (formatação, equações, imagens com corte, tabelas, texto de apoio, colunas das alternativas, resolução e desfazer). À direita ficam as turmas em que a questão pode ser usada. **Colar ou editar como texto** abre a mesma questão em texto simples, ao lado da folha. Os pontos não aparecem para o professor: são definidos no planejamento ou no editor. Tudo é salvo sozinho.
3. **Revisar questões:** aprove ou devolva com um comentário. Questão aprovada que for editada volta para revisão. **Aproveitar em outras turmas** (escondida) sugere vínculos para as vagas abertas de provas do mesmo ano, dentro das regras.
4. **Montar as provas:** **Montar as prontas** monta ou atualiza de uma vez todas as provas com as questões aprovadas; **Finalizar** trava a prova. Para verificar ou gerar o PDF de uma só, abra no editor. Na montagem, a digitação é padronizada (espaços repetidos, espaço antes da pontuação e ponto no fim das alternativas quando só algumas têm).
5. **Imprimir:** as provas ainda não impressas já vêm marcadas. Gere um PDF só, com provas, cartões-resposta separados e gabaritos, organizado por turno, curso, turma ou modalidade. A **conferência do gabarito** aponta questão sem resposta, resposta diferente da questão aprovada, letra repetida demais e quatro respostas iguais seguidas.

**Partes escondidas por enquanto:** o nível (dificuldade) das questões, a **Análise da avaliação** e as **Notas e estatísticas** (com a etapa de resultados); no link do professor, o banco de questões, embaralhar alternativas (continua ligado) e duplicar; na Central, **Histórico**, **Relatórios**, **Categorias e conteúdos** e as sugestões **Aproveitar em outras turmas**. Os dados continuam guardados. Para trazer de volta, troque `false` por `true` na linha correspondente de `src/features.js`.

- **Notas e estatísticas** (escondida): usa as notas do corretor do celular (mesma conta): média, acerto por disciplina, por questão, por aluno e por turma, o que os alunos marcaram em cada questão e avisos de possível erro de gabarito. **Baixar planilha** gera o `.csv`. Também funciona com avaliações fora de um simulado.

**Regras de vinculação** (mesma disciplina, no mesmo simulado). O servidor confere de novo cada vínculo:

| | Mesmo turno | Turnos diferentes |
|---|---|---|
| Regular + Regular | pode | não pode |
| Recuperação + Recuperação | pode | não pode |
| Regular + Recuperação | não pode | pode |

- **Cópias:** uma cópia com o mesmo conteúdo segue as regras da original, mesmo com as alternativas em outra ordem ou mudanças só de formatação. Se duas questões forem muito parecidas e estiverem em provas que não podem repetir questão, a aprovação pede confirmação, com as duas lado a lado.
- **Quadro geral:** disciplinas nas linhas e provas nas colunas, com cor, ícone e texto em cada célula. Clique numa célula para ver a questão, trocar o professor ou o prazo, aprovar, trocar, tirar da prova ou escolher outra questão. As outras células com a mesma questão ficam contornadas de roxo e as em conflito, de vermelho.
- **Avaliação pronta:** só com todas as questões aprovadas e nenhum conflito. Ao **finalizar**, a versão de cada questão fica guardada: editar a questão depois não muda essa avaliação.
- **Banco de questões:** em **Compartilhadas com os professores** ficam as questões aprovadas; marque **Liberada aos professores** nas que eles podem reutilizar. As suas, em **Minhas questões do editor**, podem ser publicadas ali (menos as que têm circuito, gráfico, subitens ou mais de uma resposta).
- **Histórico** (escondido): quem mudou o quê no simulado; em **Versões**, o texto de cada questão ao longo do tempo.
- **Relatórios** (escondidos): planilhas `.csv` de solicitações, avaliações, professores e questões.

## Solicitar questões a outros professores

Na aba **Colaboração → Solicitar questões** (com a conta online ligada). A janela tem quatro abas: **Painel do simulado**, **Pedidos**, **Central de convites** e **Cadastros**.

### Simulado colaborativo

- **Cadastros** (compartilhados entre os editores, funcionam mesmo sem entrar na conta): **Professores** (nome, e-mail e **vínculos acadêmicos**: curso, ano e disciplina em que cada um dá aula), **Cursos**, **Anos**, **Turmas** (de cada curso e ano) e **Disciplinas** (com cor). **Trazer as pessoas já convidadas** cria os professores a partir dos convites antigos.
- **Curso e ano da avaliação:** em **Avaliação → Curso e turmas**, ao lado da **Turma** (que sugere as turmas cadastradas daquele curso e ano). Nos pedidos avulsos, cada linha também tem **Ano**.
- **Montar simulado** (no Painel): escolha curso e ano; **Usar as disciplinas vinculadas a este curso e ano** traz as disciplinas dos vínculos. Para cada disciplina, diga quantas questões; o **total** é calculado na hora. O **professor é sugerido automaticamente** (★ = vínculo exato de curso, ano e disciplina; depois quem dá a disciplina no mesmo curso; depois em outro curso) e pode ser trocado. **Salvar e criar pedidos** transforma cada disciplina numa categoria da prova (com a cor da disciplina) e cria um pedido por professor. Disciplina já pedida aparece como *Pedido criado*; mudar a quantidade dela (antes do envio) atualiza o pedido.
- **Central de convites:** os pedidos ainda não avisados, **agrupados por professor** — inclusive de outros simulados, cursos e anos —, com o número de solicitações e de questões. Marque os professores, escolha o **Prazo de entrega** (vale para todos os pedidos deles) e clique em **Enviar convites**: abre-se um convite por vez, já preenchido (tabela com curso, ano, disciplina e quantidade, total e o link), e **Próximo convite** passa para o seguinte. O envio continua sendo pelo seu e-mail (Gmail, outro programa ou copiar).
- **Painel do simulado:** curso, ano e total; a barra geral (*13/20 questões*: verde = recebidas, amarelo = em elaboração, que ainda são rascunho até o envio); os contadores **Solicitadas, Elaboradas, Recebidas, Aprovadas e Importadas**; e uma linha por disciplina com o professor, a situação (*Pendente*, *Em elaboração*, *Recebido*, *Correção pedida*, *Importado*) e o botão **Revisar**. O portal do professor informa ao servidor quantas questões já estão prontas (sem mandar o conteúdo antes do envio).
- **Importar contribuições** (no Painel): uma linha por disciplina com as questões **aprovadas**; escolha a organização — **Agrupar por disciplina** (cada questão entra depois das outras da mesma disciplina), **Intercalar disciplinas** ou **Organizar manualmente** (no fim, na ordem em que chegaram) — e clique em **Importar para o simulado**. Questão já importada não entra de novo.
- **Revisão coletiva e edição:** na revisão, **Aprovar todas as pendentes** ou **Aprovar todas desta disciplina**; **Editar** corrige o texto de uma questão recebida antes de aprovar/importar (alternativas com `*` na correta). O original enviado pelo professor continua guardado (**Voltar ao original** desfaz).
- **Autoria:** a questão importada guarda quem a escreveu; aparece nas propriedades da questão (*Autoria: nome, e-mail, data do envio*), não na prova impressa. Vai junto para o banco de questões.
- **Portal do professor:** progresso geral grande (*7/15*, *Pendente / Em elaboração / Pronto para enviar*), **cartões** por curso · ano · disciplina com a contagem (*2/5*); ao tocar num cartão aparecem as **Questões adicionadas** e a folha do editor de provas, com **Adicionar questão**. Cada questão adicionada tem **Editar** (volta para a folha; imagens e resposta esperada continuam) e **Excluir questão**. **Enviar todas as questões** libera quando tudo estiver completo.

Para ativar o painel com as questões em elaboração, rode o `supabase.sql` de novo no Supabase (colunas `progress` e `received` e função `invite_progress`).

### Pedido avulso

1. **Novo pedido** (aba **Pedidos**, ou **Pedido avulso** no Painel): escolha a pessoa (ou cadastre nome e e-mail) e diga o que precisa, em uma ou mais linhas: **prova**, disciplina, curso, ano, quantidade, tipo (múltipla escolha, discursiva ou qualquer), pontos de cada questão, categoria da prova e observações. Cada linha pode ser de uma prova diferente: vira um pedido por prova, todos no mesmo link da pessoa, e cada prova recebe só as suas questões. Mensagem e prazo são opcionais. Enquanto a pessoa não enviou, o pedido pode ser **editado** (o link continua o mesmo); o **prazo** pode ser prorrogado a qualquer momento antes de finalizar.
2. **Convite:** o editor monta o e-mail com o link pessoal da pessoa (`…/convite.html#chave`). Abra no Gmail (ou em outro programa) e envie, ou copie a mensagem ou o link para mandar por WhatsApp. **O link é um só por pessoa** e mostra todos os pedidos em aberto feitos a ela, de todas as provas; um pedido novo para a mesma pessoa aparece no mesmo link.
3. **A pessoa responde sem criar conta:** na página do link, escreve ou cola a questão na folha, que é a mesma do editor de provas (equações, imagens, tabelas e formatação), marca a letra correta e toca em **Adicionar questão**. Se colar várias questões numeradas, todas entram de uma vez. Fotos grandes são reduzidas. Nas discursivas, pode escrever a resposta esperada. Cada questão tem **Editar** e **Excluir questão**. Os pontos do pedido não aparecem para ela, nem no convite. Barras de progresso mostram quantas questões estão prontas no total, em cada prova e em cada disciplina. O rascunho fica no navegador dela. No fim da página, **Enviar todas as questões** mostra o resumo (ex.: Eletrônica de Potência 3/3, Controle Automático 2/2, Comandos Elétricos 1/1, Total 6/6), só libera quando tudo está completo e com gabarito, pede confirmação e envia todas as provas de uma vez (no servidor é tudo ou nada). **Depois do envio, as questões ficam travadas.**
4. **Aviso na prova:** quando chegam questões, aparece o botão vermelho **Questões recebidas** ao lado do título, um número em **Solicitar questões** e um aviso na barra de baixo (o editor confere a cada minuto e quando você volta para a janela).
5. **Revisar questão por questão:** cada questão recebida aparece com a sua situação (*Para revisar*, *Aprovada*, *Rejeitada*, *Correção pedida*, *Corrigida*, *Importada*) e os botões:
   - **Importar** (uma) ou marque várias e clique em **Importar selecionadas**. Elas entram depois da questão selecionada (ou no fim), com os pontos e a categoria do pedido; marque **Guardar também no banco de questões** se quiser. A contribuição original continua guardada no pedido. **Uma questão já importada não pode ser importada de novo** (aparece **Ir para a questão na prova**).
   - **Aprovar** ou **Rejeitar** (questão rejeitada não é importada).
   - **Pedir correção:** escreva o que precisa mudar e clique em **Devolver para correção**. Depois use **Escrever e-mail** para avisar a pessoa (Gmail ou outro programa), com a sua observação e o link.
6. **Correção:** no link da pessoa, só as questões devolvidas reabrem, com a sua observação ao lado; as outras continuam travadas (o servidor recusa qualquer mudança nelas e no número de questões). Ela reenvia, você recebe o aviso de novo e a questão aparece como **Corrigida**, com **Versão anterior** para comparar. A versão anterior de cada envio fica guardada.
7. **Situação do pedido:** *Aguardando* → *Recebido* (há questões para revisar) → *Em revisão* → *Correção pedida* (se houver) → *Finalizado* (todas importadas ou rejeitadas). Um pedido em aberto pode ser cancelado.

**Pessoas convidadas** (no fim da janela de pedidos): cada pessoa mostra a situação do convite — *Criado*, *Enviado* (você abriu o e-mail ou copiou o link), *Acessado*, *Em elaboração*, *Concluído*, *Expirado* ou *Revogado* — e o último acesso. Dá para definir **Link vale até** (depois dessa data o link só mostra o aviso de vencido), **Revogar acesso** (o link para na hora; o que já foi enviado continua) e gerar **Link novo** (o antigo deixa de funcionar e os pedidos continuam os mesmos).

Segurança: quem tem o link só consegue ler os próprios pedidos e enviar questões para eles (funções `invite_get` e `invite_submit` do banco, que conferem a chave de 43 caracteres). As tabelas `question_invites` e `question_requests` só abrem para os editores. Para ativar, rode o `supabase.sql` de novo no Supabase. O link usa o endereço de onde o editor está aberto: crie os pedidos pelo site publicado (GitHub Pages), não pelo `localhost`.

## Backup, impressão e ferramentas

- **Exportar** grava a avaliação atual, com as imagens e os diagramas usados, em um arquivo `.json`. No Chrome e no Edge é possível escolher a pasta, por exemplo no Dropbox. **Importar** abre esse arquivo como uma nova avaliação. A barra de status avisa quando há alterações sem backup em arquivo.
- **PDF / Imprimir** usa a folha A4 na orientação da avaliação. Para gerar PDF, escolha "Salvar como PDF" no destino da impressão.
- **Barra superior:** título da avaliação (o lápis muda), desfazer e refazer, **busca de comandos** (Ctrl+K: digite "gabarito", "margens", "distribuir pontos"…), **pontuação** (soma e meta, em laranja quando não batem; o clique abre o ajuste), **situação do salvamento** (um só indicador; o clique mostra navegador, online e cópia em arquivo), Visualizar e Gerar PDF.
- **Barra de ícones** (à esquerda): Estrutura da avaliação, Minhas avaliações, Banco de questões, Solicitar questões, Lixeira e Configurações da avaliação.
- **Recolher os painéis:** clique na seta na borda do painel da esquerda ou da direita; clique de novo para abrir. A escolha fica guardada neste navegador.
- **Estrutura da avaliação:** busca, agrupamento por **Disciplinas** ou **Páginas** (cada grupo abre e fecha) e, em cada questão, o título curto, os pontos e a situação: ✓ verde (sem pendências), círculo cinza (falta escrever a resposta esperada) ou triângulo amarelo (pendência).
  - **Exibir conteúdo das questões** mostra o título curto ou o começo do enunciado. O funil filtra por disciplina e por pendências.
  - **Várias questões de uma vez:** marque as caixinhas, ou use Ctrl+clique e Shift+clique. A barra que aparece move, duplica, exclui ou muda a disciplina do grupo. Arrastar uma das marcadas leva todas. Esc desmarca.
- **Modos de trabalho** (acima da folha ou aba Exibir): **Página** (a folha como será impressa), **Questões** (edição contínua, sem quebras), **Páginas** (miniaturas; as setas trocam a folha de lugar e dois cliques abrem) e **Tabela** (disciplina, pontos e gabarito em massa). O PDF sai igual em qualquer modo.
- **Ferramentas ao lado do elemento:** a questão selecionada mostra arrastar, editar, duplicar, subir, descer, excluir e mais opções, além de **Inserir questão aqui**. Alternativas, imagens, tabelas, equações e o cabeçalho têm as suas. Nada disso sai no PDF.
- **Modelos de avaliação:** **Arquivo → Salvar como modelo** guarda a estrutura (com ou sem as questões). Em **Novo**, escolha em **Começar com** um modelo seu ou um tipo pronto. **Simulado de uma turma** cria a prova no editor, com capa e cartão-resposta; **Simulado para várias turmas** abre o planejamento na Central de simulados, já com o nome digitado. Para excluir um modelo, abra **Abrir → Modelos**.
- **Barra de baixo:** página atual, quantidade de folhas e zoom.
- **Faixa com abas, como no Word**, com a mesma altura em todas: **Arquivo** (Novo, Abrir, Salvar, Importar, Exportar, Gerar PDF, Histórico de versões), **Formatação** (Fonte, Parágrafo, Editar/Concluir, Localizar), **Inserir** (blocos da questão, Nova questão, Inserir elemento, Importar questões, Banco de questões), **Avaliação** (Capa, Cartão-resposta, Otimizar páginas, Gerar versões, Disciplinas, Distribuir pontos), **Colaboração** (Solicitar questões, com o número de entregas novas na própria aba, e Conta e sincronização), **Revisão** (Verificar avaliação, Pré-visualizar, Corrigir pelo celular) e **Exibir** (painéis, modo foco, zoom, faixa compacta, guias de margem). Com uma questão selecionada, o fim da faixa mostra **Duplicar, Excluir, Pontos e Gabarito**. Ao selecionar uma equação, tabela, imagem ou texto de apoio do enunciado, aparece uma aba laranja com as ferramentas dele. Ao começar a digitar, a faixa volta para **Formatação** se estiver numa aba de ferramentas. **Duplo clique** numa aba (ou a setinha à direita) recolhe a faixa; um clique numa aba mostra de novo.
- **Modo foco** (Ctrl+Shift+F, ou o botão acima da folha): esconde os painéis e deixa só a faixa e a folha.
- Na aba **Avaliação**: **Gerar versões**, que embaralha as questões e as alternativas a partir de um código reproduzível e cria um gabarito único das versões; **Distribuir pontos**, igualmente ou proporcionalmente, em décimos ou centésimos, sem alterar as questões marcadas com "Manter esta pontuação". Cada ferramenta cria uma nova avaliação ou pode ser desfeita, e a avaliação original fica preservada.
- **Valor igual e automático:** se todas as questões são objetivas (múltipla escolha ou verdadeiro/falso) e **Pontos ao lado das questões** está desativado, o valor da avaliação é repartido por igual e refeito sozinho ao incluir ou tirar questões ou mudar o valor da avaliação. A pontuação aparece em cinza nas propriedades da questão e não pode ser mudada. Quando a divisão não é exata, algumas questões ficam com 0,01 a mais, para a soma fechar.
- **Capa** e **Cartão-resposta** (aba **Avaliação** ou Inserir elemento → Página) são blocos independentes: use um, outro ou os dois. A **capa** tem título, instruções e, se quiser, o número de questões e pontos. O **cartão** é gerado a partir das questões objetivas, na mesma numeração, e as instruções dele podem ser mudadas ou escondidas. Os dois se configuram na aba Bloco das propriedades. Abaixo das bolinhas, dentro da área dos quatro marcadores, há um campo para a **assinatura do aluno**. Em avaliações do tipo **Simulado**, a **turma** aparece na linha do título do cartão, com a mesma letra (dois cliques nela para mudar).
- **Otimizar páginas**, na aba **Avaliação**, procura a arrumação que usa menos folhas e deixa menos espaço em branco (leva alguns segundos, com barra de progresso):
  1. Mede cada questão uma vez, com as **colunas das alternativas** (1, 2 ou 4, só quando o texto é curto) e os **tamanhos de imagem do enunciado** (100%, 85% ou 70%) permitidos.
  2. Simula milhares de arranjos da prova inteira: ordem das questões e das categorias, colunas, imagens e questões divididas. Conta a sobra de cada coluna, e não só a da mais comprida. As melhores são conferidas na folha de verdade.
  3. **Dividir questões só de texto** (ligado por padrão): desativa o “Inteira na mesma página” apenas nas questões objetivas ou com subitens que não têm imagem, tabela ou equação em bloco, e só quando isso economiza espaço. Continuar na coluna ao lado é preferido a continuar em outra página, e nunca fica uma alternativa sozinha. As discursivas não são divididas.
  4. Se permitido, a **sobra no fim de cada página** vira linhas de resposta na última discursiva da página (só se nada mudar de página), e a sobra da última página vira **Rascunho**.
  Quebras de página, cartão-resposta e títulos do início ficam no lugar, textos de apoio continuam junto da questão seguinte e questões de categorias diferentes nunca se misturam. A nova arrumação só é aplicada se não aumentar o número de páginas; o aviso final mostra páginas antes/depois, espaço em branco, os ajustes e o número das questões divididas. Dá para desfazer.
- **Prova com capa e cartão-resposta:** as questões que entram (banco, texto colado, pedidos a professores e Central de simulados) chegam com **Largura** e **Alternativas** em *Uma coluna*, sem trazer a diagramação da prova de origem. Dá para mudar depois em cada questão ou com Otimizar páginas. As questões que já estavam na prova não mudam.
- O bloco **Rascunho** (em Inserir elemento) ocupa todo o espaço restante da página em que está e nunca cria uma página nova. Em folhas com 2 ou 3 colunas, **Rascunho (uma coluna)** (ou Largura do bloco = Uma coluna) ocupa só o resto da coluna.
- **Edição direta na folha:** dois cliques no texto de uma questão ou de um bloco de texto (na folha ou na lista da esquerda) deixam o texto editável ali mesmo, com o cursor onde você clicou. Enunciado, alternativas e subitens viram campos de texto. Enter numa alternativa cria a próxima, e Backspace numa alternativa vazia a apaga. Durante a edição, **um clique em outra questão** (na folha ou na lista) passa a edição para ela, no ponto clicado; se o clique for numa equação, abre o editor visual nela. Para sair, clique no **×** azul no canto da questão (Fechar edição), num espaço vazio fora dela (também tira a seleção) ou aperte Esc; o que foi digitado fica salvo. Segurando o rótulo **Questão 1** dá para arrastar a questão pela página sem sair da edição; rolar a folha não encerra a edição. Questões e textos novos já abrem assim.
- **Onde entra o que é novo:** em **Adicionar**, a questão ou o bloco entra logo abaixo do que está selecionado; sem nada selecionado, entra no fim da prova. A tela vai até ele.
- **Cabeçalho** funciona como as questões:
  - Um clique o destaca e mostra a aba Avaliação no painel.
  - Dois cliques num campo editam o texto direto na folha: instituição, título, valor, disciplina, professor(a), turma e subtítulo. Enter ou um clique fora gravam, Esc cancela e Ctrl+Z desfaz.
  - Dois cliques na data abrem o calendário do painel.
- **Tipo de avaliação** (Avaliação → Identificação): **Prova** mostra disciplina, professor, campo Valor e pontos das questões; **Simulado** esconde disciplina e professor; **Roteiro de laboratório** e **Lista de exercícios** tiram o campo Valor e os pontos das questões, deixando só a Nota (sem os avisos de pontuação no Verificar avaliação). Depois de escolher o tipo, cada item pode ser ligado ou desligado à parte: disciplina, professor, campo Valor, pontos ao lado das questões e o **rótulo "Nota:"**. Desligado, o rótulo some, mas a caixa continua para o professor escrever a nota. Para esconder o valor de **uma questão só**, selecione-a e use **Mostrar valor na questão** (grupo Questão, no painel de propriedades); a pontuação continua contando no total. A borda arredondada do cartão-resposta desce até a margem de baixo da página quando ele é o último bloco da folha. O **cartão-resposta** é sempre seguido de uma **folha em branco**, sem número, cabeçalho ou rodapé (o verso do cartão); na edição ela mostra só um aviso discreto, que não sai na impressão. Na edição, o cartão-resposta aparece com as bolinhas corretas preenchidas em preto (gabarito); o preenchimento some na pré-visualização e na impressão. No cartão-resposta, as linhas mostram só o número da questão (1, 2, 3…), sem o "Q.".
- **Painel da estrutura (esquerda):** em **Agrupar:** escolha **Página** (as questões agrupadas pela página em que começam, o mesmo número do rodapé) ou **Categoria** (o cartão-resposta no topo; depois as questões agrupadas pela categoria, os grupos na ordem em que a primeira questão de cada um aparece na prova e, dentro de cada grupo, as questões na mesma ordem da prova; textos e outros blocos entram na categoria da questão que vem logo depois deles, na ordem em que aparecem na prova). O editor lembra a escolha. Uma **exclamação vermelha (!)** na linha mostra problemas como falta de gabarito, alternativa vazia, enunciado repetido ou questão sem pontos; passe o mouse para ler. Clicar numa questão no painel **leva a folha até ela**. Ao rolar a folha, a questão **à vista** fica marcada com uma barra azul e o painel acompanha. A **busca** no topo filtra pelo texto do enunciado, alternativas e subitens (sem diferenciar acentos); Enter vai para a primeira encontrada e Esc limpa.
- **Pendências:** a questão com algo a resolver (enunciado de exemplo, alternativa vazia, sem gabarito…) mostra uma exclamação num **triângulo amarelo** na lista e na folha, fora da caixa da questão (à esquerda; na última coluna, à direita). **Clique no triângulo** para ver o que falta; outro clique, Esc ou um clique fora fecham. Não sai na pré-visualização nem na impressão.
- **Pré-visualizar** mostra só a prova, em fundo escuro, sem painéis e sem marcas de edição. Na barra: **Folha X de N** com ‹ ›, zoom, **Largura** (folha na largura da tela) e **Folha inteira** (a folha toda cabe na tela, padrão), **Imprimir / PDF** e **Voltar a editar**. Atalhos: Page Down/Page Up (ou espaço/Shift+espaço) trocam de folha, Home/End vão ao começo/fim e Esc volta a editar. A folha que estava na tela continua na tela ao entrar e sair.
- **Faixa de ferramentas** acima do documento, como no Word, com abas (veja acima) e altura fixa (em telas estreitas, role a faixa para o lado). **Fonte:** negrito, itálico, sublinhado, subscrito, sobrescrito, fórmula, símbolos e limpar formatação. **Parágrafo:** alinhamentos, hifenização automática e tamanho da letra do item. Em "Auto", o seletor mostra entre parênteses o tamanho real da letra no ponto do cursor. **Inserir:** texto, imagem, tabela e fórmula no enunciado, depois do bloco atual. Imagens também podem ser coladas com Ctrl+V no texto. **Edição:** editar e concluir. O tipo da questão é escolhido no painel de propriedades (grupo Questão). Ao trocar para discursiva e depois voltar para múltipla escolha, as alternativas e o gabarito voltam como estavam. Gabarito, pontos, linhas, embaralhar e o **número de alternativas** (fixo, de 2 a 8, no topo da seção Gabarito) ficam no painel de propriedades. Ao reduzir o número, o editor avisa se alguma alternativa preenchida vai ser apagada. Para excluir uma alternativa específica, passe o mouse sobre ela, com a questão selecionada ou em edição, e clique no **×** no fim da linha, à direita. Também dá pelo botão direito: "Excluir alternativa C". As letras e o gabarito se ajustam, o Ctrl+Z desfaz e a questão mantém no mínimo 2 alternativas. **Equações:** com a questão em edição, o botão **ƒx** (grupo Fonte) ou **Inserir → Equação** abre a **janela de equação ao lado da questão**: escolha **No texto** (a fórmula entra no meio da frase, onde estava o cursor) ou **Equação abaixo** (linha própria, centralizada, depois do parágrafo). A equação aparece **na própria folha enquanto você digita** (prévia em tempo real, com contorno tracejado), além da prévia na janela. A janela tem botões de estruturas (fração, raiz, potência, índice, somatório, integral, limite, matriz…), letras gregas, operadores, setas/lógica e símbolos de elétrica, e o campo LaTeX. Ctrl+Enter conclui, Esc cancela, clicar fora também conclui. Na edição, a fórmula no texto aparece pronta (fundo azul claro). **Um clique** nela (ou chegar nela com ← →, Backspace ou Delete) mostra o LaTeX ali mesmo, em fundo amarelo, para editar; ao sair, ela é desenhada de novo. Na equação abaixo do texto, um clique seleciona (a caixa fica justa à equação, com a alça ⠿ colada à esquerda) e dois cliques abrem o editor. **Para mover**, segure e arraste: a equação no meio do texto vai para onde o mouse soltar (no mesmo texto ou em outro campo da questão); equações e figuras do enunciado mudam de posição (uma linha azul mostra onde vão entrar) ou vão para uma alternativa. Equações e tabelas ficam destacadas ao passar o mouse, como as alternativas, e o **duplo clique** numa equação abaixo do texto abre direto a janela de edição (no meio do texto, abre o LaTeX no lugar). **Tabelas** se movem pela alça ⠿ que aparece à esquerda ao passar o mouse (com a questão em edição); com a questão só selecionada, dá para segurar em qualquer parte da tabela. Esc cancela e Ctrl+Z desfaz. **Texto de apoio:** com a questão em edição, clique em **Inserir → Motivador**. O primeiro texto de apoio entra logo depois do título "Questão N" (o título fica numa linha só, acima da caixa); os seguintes entram depois do bloco atual. A caixa tem borda e fundo claro; o campo **Fonte** na faixa coloca o crédito (autor, obra, ano) abaixo, à direita. Use ↑ e ↓ da faixa para mudar a posição e a lixeira para remover. **Alternativas com figura:** com a questão em edição, clique no texto de uma alternativa e use **Inserir → Imagem** (ou cole com Ctrl+V ali, ou arraste a imagem do computador para cima da alternativa). A figura fica abaixo do texto da alternativa, que pode ficar vazio. Uma figura que já está na questão pode ser **arrastada** (com a questão selecionada ou em edição) para outra alternativa ou de volta para o enunciado: a alternativa de destino fica destacada em azul enquanto se arrasta; Esc cancela e Ctrl+Z desfaz. Clique na figura para ver as alças, a faixa "Imagem da alternativa" (cortar, largura, altura, proporção, descrição) e o botão de remover; a tecla Delete também remove. Para figuras lado a lado, use **Alternativas: duas ou mais colunas** no painel. Com 2 ou mais colunas, as alternativas contam **de cima para baixo, da esquerda para a direita** (A, B, C na 1ª coluna; D, E na 2ª). Em **Ordem das alternativas** dá para voltar à ordem em linhas (A, B na 1ª linha). Para **marcar o gabarito na própria folha**, com a questão selecionada ou em edição, clique na **letra** da alternativa correta (fica verde); clicar de novo desmarca. Em múltipla resposta, cada clique marca ou desmarca uma letra. Para **mudar a ordem**, arraste a alternativa até a nova posição. Com a questão selecionada (um clique), dá para segurar em qualquer parte dela, inclusive no texto. Com a questão em edição, segure pela **letra** (A, B, C…), porque arrastar sobre o texto seleciona palavras. uma linha azul mostra onde ela vai entrar. As letras e o gabarito acompanham, Esc cancela e Ctrl+Z desfaz. Na folha, Enter numa alternativa passa para a próxima. No texto em edição, **↑ e ↓** andam linha a linha e, na primeira ou última linha, passam para o campo de cima ou de baixo (enunciado, linhas de tabela, alternativas, subitens), mantendo a posição horizontal. Com a questão só selecionada, ↑ e ↓ passam para a questão anterior ou seguinte. A **hifenização** aparece também enquanto se digita (os hifens são só de exibição e não são salvos nem copiados).
- **Espaço depois do parágrafo:** cada Enter no texto de uma questão ou bloco de texto começa um parágrafo novo com 6 pt de espaço antes dele. Em **Parágrafo**, na faixa, o seletor **¶** muda para Sem espaço, 3 pt, 6 pt ou 12 pt (vale para o item selecionado).
- Um clique numa imagem, tabela ou fórmula da questão em edição seleciona o bloco (borda laranja) e mostra um grupo próprio na faixa. Imagem: cortar, largura e altura (cm), proporção, restaurar e descrição. Tabela: Editar tabela (ou dois cliques nela). Fórmula: o LaTeX. Todos têm subir, descer e remover. Com o cursor num subitem, aparecem os pontos e as linhas do subitem. A **resolução do professor** fica no painel de propriedades, para qualquer tipo de questão.
- Com uma questão selecionada, o painel de propriedades mostra um resumo com avisos (resposta não marcada, alternativas em branco, enunciado vazio), permite ajustar **largura**, **categoria**, **pontuação**, **linhas de resposta**, **alternativas em colunas** (1, 2, 4 ou automática) e **manter a questão inteira na mesma página**, editar o **gabarito**, e tem o botão **Editar questão**, que abre o editor.
- Durante a edição, a alternativa correta fica destacada em verde e em negrito na folha. Nas discursivas e de cálculo, passar o mouse mostra um balão com a resposta esperada. Nada disso aparece na pré-visualização, na impressão ou no PDF.
- **Categorias** (para provas multidisciplinares): em Avaliação → Disciplinas, ou no campo Disciplina ou categoria das propriedades da questão. Cada categoria tem nome e cor; a questão mostra uma bolinha com a cor ao lado do texto, e a primeira página pode trazer a legenda. Otimizar páginas agrupa as questões por categoria e só reorganiza dentro de cada uma; as versões A/B também não misturam categorias.
- As bordas dos painéis laterais podem ser arrastadas para ajustar a largura. O duplo clique na borda volta ao padrão.
- Em **Abrir**, as avaliações podem ser renomeadas (lápis) ou excluídas. O nome do arquivo é independente do título impresso no cabeçalho e é usado ao exportar o JSON e ao salvar o PDF.
- Questões e blocos excluídos vão para a **Lixeira**, no painel da esquerda. De lá é possível restaurá-los na posição original, excluí-los definitivamente ou esvaziar a lixeira. A lixeira fica salva neste navegador e não entra no arquivo exportado.

## Arquitetura

- `src/linking.js` — único lugar da interface com as regras de vinculação e as contas de cobertura. O `supabase.sql` repete as regras (funções `sim_…` e `collab_…`) e tem a palavra final; `tests/simulados-sql.test.js` confere se os dois concordam, num Postgres de teste (PGlite).
- `src/question-text.js` — questão em texto: lê enunciado, alternativas e gabarito, e converte de e para a questão do editor. Em `content.rich` fica a formatação que o texto não mostra. `src/question-studio.js` é o quadro usado pelo professor e pelo organizador: a folha (`questao.html`, num iframe) e, ao lado, o texto (`src/question-editor.js`). `questao.html` abre o próprio editor de provas com uma questão só (`src/questao/`); o que é da prova inteira fica desligado por `src/embed.js`, e nada é gravado no navegador além de preferências de tela.
- `src/assembly.js` — monta e atualiza as provas a partir da matriz.
- `src/pack.js` — simula a paginação e procura a melhor arrumação das questões (usado em Otimizar páginas); `src/organize.js` prepara a prova para a busca e aplica o resultado.
- `src/colaborador/` — portal do professor. `src/convite/boot.js` decide, pelo link, se abre o portal ou a página dos pedidos avulsos.
- `models.js` define os documentos, as questões e blocos JSON, os exemplos iniciais e os modelos visuais.
- `state.js` concentra as mutações, o histórico em memória e a fila de gravação.
- `database.js` abre o banco IndexedDB e grava snapshots do workspace em transações.
- `render.js` transforma o JSON em HTML/SVG, sanitiza texto rico, compõe as folhas A4 e renderiza KaTeX.
- `services.js` concentra pontuação, gabaritos, distribuição, embaralhamento e leitura inicial de JSON.
- `transfer.js` monta os pacotes de exportação, aplica importações e gera gabaritos e versões como novas avaliações.
- `paste.js` lê questões coladas como texto; `check.js` faz a verificação da prova e o localizar/substituir.
- `sync.js` divide o espaço de trabalho em partes (uma por avaliação, banco de questões, imagens etc.), junta alterações em três vias e sincroniza com o servidor; `cloud.js` faz o login e as chamadas REST ao Supabase; `supabase.sql` cria a tabela, a lista de editores e as regras de acesso.
- `main.js` é só o começo do editor: liga cada parte da pasta `src/editor/` e desenha a primeira tela. A ordem das chamadas `init…()` importa, porque a primeira parte ligada responde antes às teclas e aos cliques. `fields.js` e `styles.css` cuidam dos formulários e da apresentação.
- `editor/core.js` monta a janela, abre os dados salvos e guarda em `ui` o estado que mais de uma parte altera (questão selecionada, texto em edição, avisos…). Não importa nenhuma outra parte de `editor/`.
- As outras partes de `src/editor/`:
  - `panels.js` — Painéis laterais com largura ajustável.
  - `view.js` — Modos de trabalho, painéis à mostra, modo foco, faixa compacta e zoom ajustado.
  - `commands.js` — Busca de comandos (Ctrl+K).
  - `score-meter.js` — Indicador da soma dos pontos e da meta.
  - `account.js` — Conta online: tela de entrada, situação da sincronização e janela da conta.
  - `sheet.js` — A folha na tela: redesenhar, paginar e pré-visualizar.
  - `src/card-layout.js` (fora desta pasta) — Quantas colunas cabem no cartão-resposta e onde fica o código de leitura.
  - `answer-card.js` — Cartão-resposta: código de leitura para o corretor no celular e campos da capa.
  - `outline.js` — Painel da esquerda: lista de questões, avisos, busca e agrupamento.
  - `rich-field.js` — Campos com formatação visível (negrito aparece em negrito).
  - `categories.js` — Categorias (disciplinas) da avaliação.
  - `inspector.js` — Painel da direita: propriedades da questão, do bloco e da avaliação.
  - `actions.js` — Formulários e botões: o que cada data-action faz.
  - `document-tools.js` — Exportar, importar, imprimir, versões, pontuação e estatísticas.
  - `margin-menu.js` — Menu e janela de margens.
  - `trash.js` — Lixeira.
  - `organize-dialog.js` — Otimizar páginas.
  - `insert-image.js` — Editor ampliado: blocos do enunciado e entrada de imagens (arquivo, colar ou arrastar).
  - `inline-edit.js` — Edição direta na folha (duplo clique), com a navegação pelo teclado.
  - `selection.js` — Seleção do cabeçalho e das questões, e alterações no item atual.
  - `image-tools.js` — Imagem selecionada: tamanho, alças e corte.
  - `ribbon.js` — Faixa de ferramentas com abas (como no Word).
  - `math-inline.js` — Matemática direto no texto: LaTeX no lugar, prévia, atalhos de símbolos e sugestões ao digitar \.
  - `math-visual-editor.js` — Editor visual de equações (como o do Word): cursor, teclado e caixas..
  - `formula-panel.js` — Janela flutuante da equação e a prévia dela na folha.
  - `shortcuts.js` — Atalhos de teclado, duplicar e mover.
  - `clipboard.js` — Copiar, recortar e colar questões e blocos.
  - `bank.js` — Banco de questões.
  - `options.js` — Alternativas na folha: excluir, marcar a correta e arrastar pela letra.
  - `block-drag.js` — Arrastar figuras, equações e tabelas dentro da questão.
  - `context-menu.js` — Menu do botão direito.
  - `check-find.js` — Central de revisão (janela e gráfico); localizar e substituir. As regras ficam em `src/review.js`.
  - `item-tools.js` — Ferramentas ao lado do que está selecionado na folha.
  - `multi-select.js` — Seleção de várias questões e ações em grupo.
  - `table-view.js` — Modo tabela.
  - `page-thumbs.js` — Modo páginas (miniaturas).
  - Os modelos de avaliação ficam em `src/document-models.js`, guardados na lista `templates` com `kind: 'model'`.
  - `requests-dialog.js` — Pedidos de questões a outros professores: convites, revisão e importação.
  - `exam-plan.js` — Simulado colaborativo: cadastros, montagem, central de convites, painel e importação em lote.
  - `sim-area.js` — Área dos simulados com várias turmas (aberta sob demanda): cabeçalho, menu e ações. As telas ficam em `sim-matrix.js` (matriz e painel da célula), `sim-setup.js` (criar e alterar), `sim-views.js` (lista de simulados, montagem, banco e relatórios) e `sim-question.js` (editar, comparar e escolher questões); `sim-state.js` guarda os dados, os filtros e os convites.
  - `src/invite-card.js` (cartão do convite, em HTML que os programas de e-mail aceitam) e `src/editor/invite-view.js` (janela com a prévia e a cópia). As figuras ficam em `public/convite/`: não mude os nomes, porque os convites já enviados usam esses endereços.
  - `src/features.js` — partes do editor que estão escondidas.
  - `sim-hub.js` (início, convites e histórico), `sim-review.js` (revisão e sugestões), `sim-print.js` e `batch-print.js` (impressão em lote), `sim-results.js` (notas e estatísticas) e `csv.js` — outras telas da Central de simulados. As contas e a ordem do próximo passo (`steps` e `tasks`) ficam em `src/central.js`, testadas em `tests/central.test.js`.
  - `paste-dialog.js` — Importar questões.
  - `comments.js` — Comentários nas questões (não saem na impressão).
  - `presence.js` — Presença: quem está editando o quê.
  - `history.js` — Histórico de versões neste navegador.
  - `format-bar.js` — Barra de formatação dos campos de texto.
  - `answer-tip.js` — Gabarito ao passar o mouse sobre uma questão.
  - `document-list.js` — Lista de avaliações, renomear e exemplo de avaliação final.
  - `reorder.js` — Arrastar questões para reordenar e trocar imagens do cabeçalho.

## Dados serializáveis

O documento de versão 1 contém `id`, `title`, `institution`, `templateId`, `orientation`, `target` e `items` em ordem de leitura. Cada questão em `items` tem `kind: "question"`, um `id` único, `type`, `statement`, `options` e `answer`. Os arrays de enunciado e de conteúdo das alternativas contêm blocos com `id`, `type` e `content`. A resposta correta de uma questão objetiva usa os IDs de alternativas em `answer.correctOptionIds`. Os valores são armazenados em pontos e convertidos em centésimos inteiros para os cálculos.

Os modelos em `models.js` têm ID próprio. Um modelo define tipografia, cor, margem, espaçamento, colunas, bordas, cabeçalhos e rodapés. A renderização busca o modelo referenciado pelo `templateId` do documento.

O renderizador inicial de diagramas aceita `nodes` com `id`, `symbol`, `x`, `y` e `label`, e `wires` com IDs de origem e destino em `a` e `b`, além das portas em `ap` e `bp`. Os desenhos iniciais ficam em `shapes` em `src/diagrams.js`. Para adicionar um símbolo, use geometria SVG em torno da origem e preserve os terminais em x = −25 e x = 25 para o renderizador atual.

Consulte [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) para o escopo disponível e as lacunas.

## Corretor de cartões no celular

App web para o celular que corrige o cartão-resposta pela foto e guarda a nota de cada aluno.

- **Código de leitura:** todo cartão-resposta sai com um quadrado de código à direita da grade de bolinhas (fica perto do centro da foto, onde a câmera foca melhor). Ele guarda a prova, o gabarito, os pontos de cada questão e a posição das bolinhas (medida na própria folha). O celular lê tudo da foto, sem internet e sem precisar do computador. **Imprima o cartão depois de fechar o gabarito**; se mudar o gabarito ou os pontos, imprima de novo.
- **Colunas do cartão:** em **Colunas do cartão** (propriedades do cartão), escolha de 1 a 7 colunas ou deixe no automático. O máximo depende das margens e do número de alternativas: na folha em pé, com as margens padrão, cabem 5 colunas com 5 alternativas. Quando as colunas não cabem ao lado do código de leitura, ele vai para o alto do cartão, à direita do título e das instruções. O quadro **Preenchimento do cartão** (certo e errado) fica sempre abaixo do cartão. O celular lê os dois formatos.
- **Marcadores dos cantos:** os quatro cantos da grade de bolinhas têm **marcadores ArUco** padrão (dicionário 4×4 do OpenCV, números 0 a 3: cima/esquerda, cima/direita, baixo/direita, baixo/esquerda). O app sabe qual canto é qual mesmo com a foto girada, não confunde bolinha pintada com marcador e funciona mesmo com um canto coberto (estima o quarto pelos outros três). Cartões impressos antes, com quadrados pretos, continuam sendo lidos.
- **Abrir no celular:** no computador, abra **Abrir corretor no celular.bat**. A janela mostra o endereço (algo como `http://192.168.0.10:5174/corretor.html`). No Chrome do celular, no mesmo Wi-Fi, abra esse endereço e use **Adicionar à tela inicial**. Se o Windows perguntar sobre o Firewall, permita em redes privadas. (Quando o editor for publicado online, o corretor também funciona pelo endereço do site.)
- **Turmas:** cadastre cada turma colando a lista de nomes, um por linha (números de chamada e colunas extras são ignorados).
- **Corrigir:** toque em **Fotografar cartão**. A foto pode estar em qualquer orientação (deitada, de cabeça para baixo ou na diagonal). O app acha os marcadores e o código, endireita o cartão e mostra a imagem sempre de pé, com as marcações: verde = certo, vermelho = errado, tracejado = gabarito, laranja = conferir (em branco, dupla marcação ou marcação fraca, como um X). Toque numa questão para corrigir o que foi lido. Se a prova tiver discursivas, dá para somar os pontos delas. Escolha o aluno na lista e **Salvar nota** (quem já foi corrigido aparece com a nota).
- **Notas:** por prova e turma, com acertos, nota e média; **Exportar planilha (CSV)** abre no Excel (separador `;`, vírgula decimal) com a resposta de cada questão.
- **Conta online (celular e computador):** em **Turmas → Conta online**, entre com o mesmo e-mail e senha do editor. Turmas e notas passam a ficar também no Supabase e aparecem em todo aparelho conectado à conta: no computador, abra `corretor.html` no mesmo endereço do editor (por exemplo, `http://localhost:5173/corretor.html`) e entre com a mesma conta. A sincronização acontece logo depois de cada alteração, ao abrir o app e a cada 30 segundos; se dois aparelhos lançam notas na mesma prova, elas são juntadas aluno a aluno. Sem internet, tudo continua salvo no aparelho e é enviado depois. As notas ficam na tabela `corretor_items`, criada pelo `supabase.sql` (rode o arquivo de novo no Supabase uma vez; ele não apaga nada). Todos os editores da lista veem as mesmas turmas e notas.
- **Cópia de segurança:** sem a conta online, turmas e notas ficam só no celular, ligadas ao endereço usado. Em **Turmas → Cópia de segurança**, salve uma cópia de vez em quando (e antes de trocar de celular ou se o endereço do computador mudar) e restaure quando precisar.
- **Código com células maiores:** o tamanho da grade do código agora se ajusta à prova (menos questões = menos células, cada uma maior) e o quadrado impresso ficou com 34 mm, para a leitura funcionar mesmo com a foto um pouco tremida. Se o título não couber sem aumentar o código, ele é encurtado ou omitido. Cartões impressos antes continuam sendo lidos.
- **Código ilegível:** se a foto estiver nítida nos marcadores mas o código sair borrado, o app usa o gabarito da última prova lida e avisa em laranja para conferir. Isso facilita corrigir uma pilha de cartões da mesma prova.
- **A correção não some mais:** a leitura atual fica guardada; se o celular recarregar a página (por falta de memória depois de usar a câmera, por exemplo), o resultado volta. O servidor aberto pelo .bat também não recarrega mais a página quando o Dropbox mexe nos arquivos.
- O título da prova no app aparece em maiúsculas e sem acentos (é o que cabe no código).
