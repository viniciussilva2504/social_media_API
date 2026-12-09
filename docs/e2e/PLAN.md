# Plano E2E da ant.social com Cypress — 5 semanas

Projeto final do PAC (TripleTen): automatizar os testes ponta a ponta (E2E) da ant.social, a rede social sem algoritmo.
Cada semana tem **uma entrega**, casos de teste concretos, um critério de aceite e um ângulo de post para o LinkedIn.

> Nomes de testes e código ficam em inglês; a documentação fica em português.
> Esta branch só traz a **Semana 1 pronta** (setup + smoke). As semanas 2 a 5 têm *stubs* `it.skip("TODO ...")` para você escrever.

---

## 1. Como o app funciona (levantado lendo o código, nada inventado)

| Item | Realidade verificada no código |
|---|---|
| Front-end | **Django templates renderizados no servidor** (`templates/*.html`). Não há SPA. O único JavaScript é `static/js/app.js`: contador de caracteres, citações rotativas e **like/follow via `fetch`** para a API. |
| Banco | SQLite por padrão; PostgreSQL via variáveis `SQL_*` (é o que o CI usa). |
| Sessão | Login por sessão Django + CSRF. Os formulários HTML **não têm rate limit**; só a API REST tem (`auth_login` 10/min, `auth_register` 5/min). Por isso os testes usam os formulários HTML. |
| Dev server | Precisa de `DEBUG=1`. Sem isso o app exige SSL (redirect + cookies `Secure`) e não sobe em `http://`. |

### Rotas usadas nos testes

| Funcionalidade | URL | Observações |
|---|---|---|
| Home | `/` | Anônimo vê "join" e "login"; logado é redirecionado para `/feed/` |
| Cadastro | `/register/` | Campos `username`, `email` (opcional), `password`, `password_confirm`. Sucesso: já loga e vai para `/feed/` |
| Login | `/login/` | Falha mostra "Invalid username or password." |
| Logout | `POST /logout/` | Botão `button.nav-logout-btn` no menu. `GET /logout/` **não** desloga, só redireciona para `/` |
| Feed | `/feed/` | Todos os posts ativos, do mais novo ao mais antigo, 20 por página, com caixa de postagem |
| Novo post | `/post/new/` e caixa do feed | Máx. 280 caracteres. Vazio: "Post cannot be empty." Imagem opcional (jpeg/png/webp, 5 MB) |
| Detalhe do post | `/post/<id>/` | Comentários; dono vê **edit** e **delete** (delete usa `confirm()`) |
| Editar / apagar | `/post/<id>/edit/`, `/post/<id>/delete/` | Apagar é *soft delete* (`is_active=False`) |
| Curtir | botão `[data-like-post]` | `POST /antisocial/v1/like/toggle/<post_id>/`, atualiza `.like-count` e a classe `.liked` |
| Comentar | formulário em `/post/<id>/` | Limite de **50** caracteres na view/HTML (veja dúvidas) |
| Perfil | `/profile/<username>/` | Followers, following, posts |
| Seguir | botão `[data-follow-user]` no perfil | `POST /antisocial/v1/follow/toggle/<username>/`; botão alterna `follow`/`unfollow` |
| Seguidores | `/profile/<username>/followers/`, `/following/` | Lista paginada |
| Busca | `/search/?q=` | Busca usuários por nome (`icontains`) |
| Saúde | `/health/` | `{"status":"ok","database":"ok"}` |

Fora do escopo das 5 semanas (existe no app, mas não foi pedido): biblioteca/livros e pedidos de troca (`/biblioteca/...`, `/book/...`, `/trade/...`), edição de perfil e API REST (`/antisocial/v1/`, docs em `/api/docs/`).

### Pontos que mudam o plano

1. **O feed não é filtrado por quem você segue.** `feed_view` lista os posts ativos de todos os usuários, ordenados por `-created_at`. É o defeito **DEF-002** já documentado no README e na suíte do PAC. Então "efeito do follow/unfollow no feed" **não existe hoje**: os testes da semana 3 provam *o que realmente acontece* (follow não muda a ordem nem o conteúdo do feed) e registram o DEF-002 com resultado esperado vs. atual. A mensagem do feed vazio ("follow some people...") também sugere um feed por seguidos.
2. **"Sem algoritmo" é testável:** curtir ou comentar um post antigo não pode mudá-lo de posição. Essa é a promessa do produto e o melhor teste da semana 3.
3. **Cache do feed só existe na API** (`/antisocial/v1/feed/`, 60 s). A página `/feed/` não usa cache, então os testes de UI não sofrem com isso.
4. **Não há atributos `data-cy`/`data-testid`.** O scaffold usa ids, `name`, classes CSS e atributos `data-like-post`/`data-follow-user`. Se um seletor quebrar por mudança de CSS, o ideal é propor `data-cy` nos templates em um PR separado.
5. **Sem moderação de toxicidade nos testes:** `check_toxicity` só roda com `PERSPECTIVE_API_KEY`; sem a chave ele é ignorado.

---

## 2. Estrutura do projeto E2E

```
e2e/
  package.json            # scripts cy:open, cy:run, cy:run:smoke
  cypress.config.js       # baseUrl http://127.0.0.1:8000 (ou CYPRESS_BASE_URL)
  cypress/
    e2e/                  # specs: 00-smoke (pronto), 01..04 (stubs)
    fixtures/             # users.json, posts.json
    support/
      commands.js         # cy.createUser, cy.login, cy.logout, cy.createPostViaApi, cy.toggleFollowViaApi
      data.js             # buildUser(), textOfLength()
      pages/              # page objects: LoginPage, RegisterPage, FeedPage, NavBar
e2e/ci/e2e.yml            # workflow separado do CI de backend (copiar para .github/workflows/ para ativar)
```

Princípios: usuários únicos por teste (sem depender de banco limpo), preparação de dados por `cy.request` e só o que está sendo testado passa pela interface, um comportamento por `it`, sem `cy.wait(ms)`.

---

## 3. Plano semana a semana

### Semana 1 — Setup + smoke  (**entregue nesta branch**)

**Casos (`00-smoke.cy.js`)**
- `health endpoint reports the app and the database as ok`
- `home page shows the brand and the join/login calls to action`
- `login page renders the form`
- `register page renders the form`
- `anonymous visitor is redirected from /feed/ to the login page`
- `a freshly created user can log in and reach the feed`

**Critério de aceite:** `npx cypress run` roda os 6 testes verdes localmente e no GitHub Actions (workflow *E2E (Cypress)*, com PostgreSQL 15 e Python 3.12 (o arquivo está em `e2e/ci/e2e.yml` e precisa ser copiado para `.github/workflows/`; veja `e2e/README.md`)) e o CI de backend continua verde.

**Post LinkedIn:** *"Por onde começa a automação E2E de uma rede social sem algoritmo?"* Mostre a decisão de começar por um smoke de 6 testes, o `cy.createUser` por `cy.request` e o workflow separado do CI do backend.

### Semana 2 — Autenticação: cadastro, login e logout  (`01-auth.cy.js`)

**Casos**
- `registers a new user with valid data and lands on the feed`
- `registers a user without email (email is optional)`
- `rejects a password shorter than 8 characters`
- `rejects a purely numeric or very common password`
- `rejects mismatching password confirmation`
- `rejects an already taken username`
- `rejects username longer than 50 characters` (limites 50 e 51)
- `shows required-field validation when username/password are empty`
- `logs in with valid credentials and lands on the feed`
- `shows 'Invalid username or password.' for a wrong password`
- `shows the same error for an unknown user` (sem enumeração de usuários)
- `keeps the session after reload`
- `logout ends the session and /feed/ redirects to /login/ again`
- `anonymous user is redirected from /post/new/ and /search/ to /login/`
- Extra opcional: `GET /logout/ does not end the session` (documentar se é intencional)

**Critério de aceite:** os 14 casos (ou mais) passam; cada mensagem de erro é verificada pelo **texto exato** exibido em `.messages li`; nenhum teste depende de outro.

**Post LinkedIn:** *"Testar autenticação além do caminho feliz"*: tabela de valores-limite (50/51 caracteres, 7/8 de senha), por que `cy.session` acelera a suíte e um bug ou comportamento surpreendente encontrado.

### Semana 3 — Feed cronológico, sem algoritmo, follow/unfollow  (`02-feed.cy.js`)

**Casos**
- `shows posts newest first` (cria A, B, C e espera C, B, A)
- `a new post appears at the top right after posting`
- `liking an old post does NOT move it up` (sem ranking por engajamento)
- `commenting on an old post does NOT move it up`
- `paginates at 20 posts per page, keeping the newest on page 1`
- `follow button toggles follow <-> unfollow and updates the followers count`
- `followed user appears in the following list; follower appears in the followers list`
- `DEF-002: feed also shows posts from users I do NOT follow` (registrar esperado vs. atual)
- `following/unfollowing does not reorder the feed`
- `a user cannot follow themselves` (sem botão no próprio perfil)

**Critério de aceite:** a ordem do feed é verificada comparando a lista de textos em `.post-content` com a ordem de criação; os testes de "sem algoritmo" provam que like/comentário/follow **não** alteram a ordem; o DEF-002 fica documentado no teste (e/ou marcado como defeito conhecido) com link para o write-up no QA-Portfolio.

**Post LinkedIn:** *"Como se testa a ausência de algoritmo?"* É o ângulo mais forte do projeto: a promessa do produto virou um teste (like não muda a ordem) e o DEF-002 mostra um caso em que a documentação e o código discordavam.

### Semana 4 — Posts, interações e casos negativos  (`03-posts-interactions.cy.js`)

**Casos**
- `creates a post from the feed compose box`
- `accepts exactly 280 characters and the counter reaches 0`
- `the UI blocks the 281st character` (`maxlength`)
- `empty / whitespace-only post shows 'Post cannot be empty.'`
- `HTML/script in a post is rendered as text, not executed` (XSS)
- `owner edits a post; non-owner is redirected away from /post/<id>/edit/`
- `owner deletes a post (confirm dialog) and it disappears from the feed`
- `deleted post URL returns 404`
- `like increments the counter, unlike decrements it, state survives reload`
- `the same user cannot like twice`
- `adds a comment and it shows on the post detail with the author`
- `comment of 50 chars is accepted; 51 is blocked/rejected`
- `empty comment shows 'Comment cannot be empty.'`
- `finds a user by partial username, case-insensitive` e `shows an empty result for an unknown query`

**Critério de aceite:** limites testados dos dois lados (279/280/281; 50/51), pelo menos 3 testes negativos de segurança/permissão (XSS, editar post alheio, rota protegida), e cada bug encontrado vira um registro com esperado vs. atual.

**Post LinkedIn:** *"Os testes negativos acharam mais coisa que os positivos"*: mostre 1 a 2 casos (limite de 50 caracteres nos comentários, XSS escapado) e a diferença entre validar no HTML e no servidor.

### Semana 5 — CI, relatório e README  (`04-ci-and-regression.cy.js`)

**Casos**
- `signup -> create post -> like -> comment -> follow another user -> logout` (jornada completa)
- Um teste de regressão por bug encontrado nas semanas 2 a 4

**Entregas:** adicionar `mochawesome` como reporter e publicar o relatório HTML como artefato do workflow; marcar um subconjunto `@smoke`; escrever `e2e/README.md` com "como rodar" e um resumo de resultados (quantos testes, bugs achados, tempo total); atualizar o README principal e o QA-Portfolio com link.

**Critério de aceite:** workflow *E2E (Cypress)* verde no GitHub Actions em `pull_request`; relatório baixável; README explica como rodar em 3 comandos; suíte completa roda em menos de 5 minutos.

**Post LinkedIn:** *"5 semanas, X testes E2E, Y bugs"*: fechamento com números reais, o link do repositório e o que você faria na próxima fase (testes de API com Postman/pytest integrados e visual regression).

---

## 4. Como rodar localmente

**Terminal 1 — app (na raiz do repositório)**

```bash
python -m venv .venv
source .venv/bin/activate            # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
export DEBUG=1                        # PowerShell: $env:DEBUG="1"
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

**Terminal 2 — Cypress**

```bash
cd e2e
npm install
npx cypress open          # modo interativo (recomendado para escrever testes)
npx cypress run           # headless, todos os specs
npm run cy:run:smoke      # só o smoke
```

Outra URL: `CYPRESS_BASE_URL=http://localhost:9000 npx cypress run`.

---

## 5. Dúvidas em aberto para você decidir

1. **Feed global ou só de quem sigo?** Hoje é global (DEF-002). O que o produto promete? Isso define se a semana 3 registra um bug ou um comportamento esperado.
2. **Limite de comentário: 50 ou 280?** A view e o HTML limitam a 50; o modelo aceita 280 e o post tem 280. Confirmar se 50 é intencional.
3. **README diz "threaded comments (full CRUD)"**, mas a interface só cria e lista comentários, sem aninhamento e sem apagar. Vale checar (a API tem `DELETE /comment/{id}/`).
4. **`GET /logout/` não desloga**, só redireciona. Provavelmente intencional (logout por POST), mas vale um teste que documente.
5. **Seletores:** aceitar adicionar `data-cy` nos templates em um PR separado?
