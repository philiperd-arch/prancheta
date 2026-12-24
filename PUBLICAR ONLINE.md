# Como colocar o Prancheta online

Ao final, o editor fica em um endereço como `https://seu-usuario.github.io/prancheta/`. Você e seu amigo entram com e-mail e senha e veem as **mesmas avaliações**. As alterações de um aparecem para o outro em poucos segundos.

São dois serviços gratuitos:

- **Supabase** guarda as avaliações e cuida do login.
- **GitHub Pages** hospeda o site.

Você faz isso uma vez só e leva cerca de 20 minutos.

---

## Parte 1: banco de dados (Supabase)

1. Crie uma conta em <https://supabase.com> e clique em **New project**.
   - Nome: `prancheta`. Região: **South America (São Paulo)**.
   - Anote a senha do banco em lugar seguro. O editor não usa essa senha, mas o Supabase pede.
2. Com o projeto pronto, abra **SQL Editor → New query**.
   - Abra o arquivo `supabase.sql` desta pasta no Bloco de Notas e copie tudo para lá.
   - No final do texto, troque os dois e-mails de exemplo pelo seu e pelo do seu amigo.
   - Clique em **Run**. Deve aparecer "Success".
3. Crie as contas em **Authentication → Users → Add user → Create new user**.
   - Use o mesmo e-mail que você pôs na lista, crie uma senha e marque **Auto Confirm User**.
   - Repita para o seu amigo. Depois mande a senha para ele, que pode trocá-la quando quiser.
4. Para mais segurança, impeça cadastros de desconhecidos. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**.
   - Mesmo sem esse passo, quem não está na lista de editores não vê nem altera nada.
5. Copie os dois dados de acesso:
   - **Project URL:** fica em **Project Settings → Data API** (ou no botão **Connect**) e é parecida com `https://abcdefgh.supabase.co`.
   - **Publishable key:** fica em **Project Settings → API Keys** e começa com `sb_publishable_`.
6. Na pasta do editor, abra `src/cloud-config.js` no Bloco de Notas e cole os dois dados entre as aspas:

   ```js
   export default {
    url:'https://abcdefgh.supabase.co',
    key:'sb_publishable_xxxxxxxx'
   };
   ```

7. Teste no seu computador. Abra o **Abrir editor.bat** e entre com seu e-mail e senha.
   - Suas avaliações atuais deste navegador são enviadas para o banco.
   - Na barra de baixo deve aparecer **Sincronizado online**.

## Parte 2: site (GitHub Pages)

1. Crie uma conta em <https://github.com> e instale o **GitHub Desktop** (<https://desktop.github.com>). Entre com a conta.
2. No GitHub Desktop, use **File → Add local repository** e escolha a pasta `Editor de provas`.
   - Ele vai avisar que a pasta ainda não é um repositório. Clique em **create a repository**, use o nome `prancheta` e confirme.
   - Se aparecer uma lista de arquivos alterados, escreva `Primeira versão` em **Summary** e clique em **Commit to main**.
3. Clique em **Publish repository**.
   - **Desmarque "Keep this code private".** O GitHub Pages gratuito só funciona em repositório público.
   - O público vê só o código do editor. As provas ficam no Supabase, protegidas pelo login.
4. No site do GitHub, abra o repositório e vá em **Settings → Pages**. Em **Source**, escolha **GitHub Actions**.
5. Crie a rotina de publicação:
   - Ainda no site, clique em **Add file → Create new file** (na página inicial do repositório).
   - No nome do arquivo, digite exatamente `.github/workflows/publicar.yml`. As barras criam as pastas sozinhas.
   - Abra o arquivo `publicar-github-pages.yml` desta pasta no Bloco de Notas, copie tudo e cole no GitHub.
   - Clique em **Commit changes**.
   - Depois, no GitHub Desktop, clique em **Fetch origin** e em **Pull origin** para trazer esse arquivo para o seu computador.
6. Abra a aba **Actions** e acompanhe **Publicar no GitHub Pages**. Se não tiver começado, clique nele e depois em **Run workflow**.
   - Em 1 a 2 minutos, o endereço do site aparece no resultado e em **Settings → Pages**.
7. Mande o endereço para o seu amigo. Ele abre o site, entra com o e-mail e a senha dele e pronto.

## Depois de publicado

- **Atualizar o site:** sempre que o editor mudar, abra o GitHub Desktop, escreva um resumo em **Summary**, clique em **Commit to main** e depois em **Push origin**. O site se atualiza sozinho em 1 a 2 minutos.
- **Usar no computador:** o **Abrir editor.bat** continua funcionando e usa as mesmas avaliações online.
- **Os dois editando ao mesmo tempo:** as alterações são juntadas questão por questão. Se os dois mudarem o mesmo campo, fica a versão de quem salvou por último. A barra de baixo avisa quando o outro está editando a mesma avaliação.
- **Sem internet:** o editor continua funcionando e salva no navegador. Quando a conexão voltar, ele envia tudo.
- **Projeto pausado:** no plano gratuito, o Supabase pausa projetos que ficam uma semana sem uso. Se o editor mostrar "O servidor do Supabase não respondeu", entre no painel do Supabase e clique em **Restore project**. Nada se perde.
- **Incluir outra pessoa:** crie a conta dela em **Authentication → Users**. Depois rode no **SQL Editor** o comando abaixo, trocando o e-mail:

  ```sql
  insert into public.editors (email) values ('novo@exemplo.com');
  ```

- **Tirar alguém:** rode o comando abaixo, trocando o e-mail:

  ```sql
  delete from public.editors where email = 'email@exemplo.com';
  ```

- **Simulados com várias turmas (Matriz de Cobertura):** só funcionam depois de rodar o `supabase.sql` atual no SQL Editor. Até lá, o resto do editor e os links já enviados continuam funcionando.
- **Atualizações do banco:** quando o editor ganhar recursos novos online, como presença e histórico de versões, rode de novo o `supabase.sql` no SQL Editor, com os mesmos e-mails no final. Ele pode ser rodado várias vezes sem perder dados.
- **Backup:** o botão **Exportar** continua salvando cada avaliação em um arquivo `.json`.
