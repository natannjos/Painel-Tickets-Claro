# Painel Tickets Claro (Next.js + PostgreSQL + Coolify)

Painel leve somente leitura para substituir as views restritas do NocoDB, conectando direto no PostgreSQL existente (`tickets`, `ticket_eventos` e `vw_tickets_calendario`).

## O que vem pronto
- **Aba Localidades (3 níveis):** Localidade → Ticket → todos os posicionamentos cronológicos com quebra de linha completa.
- **Aba Calendário:** barras contínuas (`data_inicio` até `data_fim_calendario`) com `@fullcalendar/react`, limite de 4 barras por dia (`dayMaxEvents`), cores por canal e drawer lateral com o histórico ao clicar.
- **Filtros:** Status (`ABERTO`, `ENCERRADO`, `TODOS`), Canal (`MPLS`, `E1`, `VSAT`, `DETERMINISTICO`) e busca instantânea.

## Como subir no Git + Coolify
1. Descompacte este arquivo e suba a pasta para um repositório no GitHub/GitLab:
   ```bash
   git init
   git add .
   git commit -m "Painel inicial de tickets Claro"
   git remote add origin <URL_DO_SEU_REPOSITORIO>
   git push -u origin main
   ```
2. No **Coolify**, crie um novo recurso apontando para o repositório (Build Pack: **Dockerfile**).
3. Em **Environment Variables**, configure:
   ```env
   DATABASE_URL=postgres://postgres:SUA_SENHA@HOST_INTERNO:5432/postgres
   ```
4. Defina a porta como `3000` e configure seu domínio.
5. Faça o **Deploy**.
