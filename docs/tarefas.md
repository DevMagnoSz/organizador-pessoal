# Tarefas pendentes

Implementado e testado no navegador (390×844, claro e escuro): abertura direta na Hoje, desbloqueio do aparelho, tema claro/escuro, ícone novo, voltar do Android e textos para iPhone e Android. Falta validar no aparelho; marque `[x]` ao conferir e apague este arquivo (e a referência no `CLAUDE.md`) quando tudo estiver ok.

- [ ] Android: instalar pelo Chrome (⋮ → Instalar app) e conferir o ícone novo na tela inicial.
- [ ] Android: voltar do sistema fecha formulário, Busca, gasto, categoria e o menu "…" (sem fechar duas coisas de uma vez); na tela inicial de uma aba, sai do app.
- [ ] Android: ativar o desbloqueio do aparelho em Ajustes e abrir a aba Senhas com digital, rosto ou PIN.
- [ ] Android: backup salvo no Google Drive e restaurado.
- [ ] iPhone: ícone novo (remover e adicionar de novo à Tela de Início), Face ID pela opção "desbloqueio do aparelho" (quem já tinha ativado continua ativo).
- [ ] iPhone no tema escuro: barra de status legível (o `apple-mobile-web-app-status-bar-style` é `default`; se ficar texto escuro sobre preto, avaliar `black-translucent`).

## A estudar

- [ ] Finanças: verificar a possibilidade de conectar com o banco (Open Finance) para importar gastos. Atenção: o app é 100% local, sem servidor — conferir se há como fazer sem backend próprio (agregadores costumam exigir servidor e chave de API) ou se a saída é importar o extrato (OFX/CSV) baixado do banco.
