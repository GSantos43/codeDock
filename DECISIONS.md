# Decisões

- **Instalação independente:** o fork usa o nome `Ripple Custom` e dados de usuário próprios para não alterar a instalação existente do Ripple.
- **Portas Node no Linux:** a aba lê sockets TCP em escuta via `ss` e confirma o executável/PID em `/proc`, mostrando somente processos do usuário atual. Em outros sistemas, a interface informa que a função ainda não está disponível.
