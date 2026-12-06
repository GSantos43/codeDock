# Ripple Custom — andamento

## Concluído nesta etapa

- Criada identidade separada da instalação original (nome, executável e dados de usuário).
- Adicionada aba **Portas Node** com processos do usuário, porta, endereço, PID e projeto; atualização a cada 5 segundos.
- Adicionado atalho global configurável para ocultar e mostrar a ilha com animação. Padrão: `Control+Alt+I`.
- Adicionada navegação circular pelas abas visíveis com `Ctrl+←` e `Ctrl+→` quando a ilha está em foco.
- Corrigida a navegação a partir de campos de texto e o recolhimento indevido ao mudar de aba.
- Ajustado o foco no clique para que a ilha receba os atalhos no X11.
- Ao mostrar a ilha pelo atalho global, abri-la já expandida e com foco para navegar pelo teclado.
- Adicionada como segunda aba a tela de controles rápidos do Linux, usando a paleta da ilha e estados reais do sistema.
- Validados testes automatizados da coleta, abertura da interface no Zorin/X11, animação e persistência do atalho.

## Próximos passos

- Definir e implementar as próximas funcionalidades desejadas.
- Investigar o aviso não bloqueante de tamanho de requisição X11 emitido pelo Electron na inicialização.
- Investigar por que a instalação do binário Electron não conclui no Node.js 26; a instalação limpa foi validada com Node.js 22.
- Revalidar a versão completa após essas mudanças.
- Só então alinhar os metadados de todos os instaladores, empacotar e testar a instalação; não gerar instalador nesta etapa.
