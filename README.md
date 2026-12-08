# CodeDock

Uma ilha interativa para a área de trabalho, com atalhos, controles rápidos e ferramentas para desenvolvimento. O CodeDock é uma versão personalizada do [Ripple, de TopMyster](https://github.com/TopMyster/Ripple), em desenvolvimento e validada inicialmente no Zorin OS com X11.

> O nome exibido pelo aplicativo nesta versão de desenvolvimento ainda é **Ripple Custom**. A identidade definitiva e os instaladores serão preparados em uma etapa posterior.

## O que já está disponível

- **Ilha animada:** expanda a interface com um clique. O atalho global padrão `Ctrl + Alt + I` oculta ou mostra a ilha; ao voltar, ela abre expandida e recebe o foco do teclado. O atalho pode ser alterado nas configurações.
- **Fixar aberta:** o cadeado na tela com relógio mantém a ilha expandida mesmo ao mudar de aplicativo. A escolha é lembrada ao reiniciar; clique novamente para desafixar.
- **Controles rápidos:** a segunda aba reúne volume, Bluetooth, perfil de energia, luz noturna e estilo escuro. Também oferece acesso à captura de tela, configurações, bloqueio da sessão e menu de energia. Os controles seguem as cores escolhidas para a ilha e mostram o estado do sistema.
- **Portas Node:** lista servidores TCP em escuta dos processos Node do usuário, com porta, endereço, PID e diretório do projeto. A lista é atualizada a cada cinco segundos e oferece um botão para abrir o endereço no navegador.
- **Música:** controla players compatíveis com MPRIS no Linux, incluindo aplicativos de música e navegadores compatíveis. A aba permite selecionar a fonte, ver informações e capa e usar os controles disponíveis em cada player. A biblioteca necessária é instalada com as dependências do CodeDock; não é preciso instalar `playerctl`.
- **Abas do Ripple:** pesquisa, aplicativos rápidos, informações do sistema, mídia quando disponível, assistente, área de transferência, tarefas e configurações.

## Atalhos e navegação

| Ação | Atalho |
| --- | --- |
| Mostrar ou ocultar a ilha | `Ctrl + Alt + I` por padrão; configurável |
| Próxima aba / aba anterior | `Ctrl + →` / `Ctrl + ←`, com a ilha em foco |
| Ir diretamente a uma aba | `Ctrl + 1` até `Ctrl + 9`, com a ilha em foco |

A navegação com `Ctrl` e as setas percorre as abas visíveis e retorna ao início depois da última. Também é possível usar as setas ou o movimento horizontal do mouse dentro da ilha.

## Executar em desenvolvimento

### Requisitos

- Node.js 22 e npm. A instalação limpa foi validada com Node.js 22; nesta máquina, o instalador do Electron não concluiu corretamente com Node.js 26.
- Linux com sessão gráfica X11 e as bibliotecas necessárias ao Electron. A integração de controles rápidos foi feita para GNOME/Zorin.
- Para todos os controles no Linux: `ss` (pacote `iproute2`), `wpctl` (WirePlumber), `nmcli`, `bluetoothctl`, `powerprofilesctl`, `gsettings`, `gnome-control-center`, `loginctl`, `gnome-session-quit` e `xmodmap`. Controles cuja dependência ou dispositivo não esteja disponível ficam indisponíveis.

```bash
# Use Node.js 22 antes de instalar as dependências.
git clone https://github.com/GSantos43/codeDock.git
cd codeDock
npm ci
npm start
```

Para rodar os testes automatizados:

```bash
npm test
```

O aplicativo usa dados de usuário próprios, separados da instalação original do Ripple. No Linux, eles ficam em `~/.config/Ripple Custom`.

## Controles rápidos

O controle de volume usa a saída padrão de áudio. Bluetooth, luz noturna e estilo escuro alternam o estado do sistema. O botão de perfil de energia percorre os perfis disponíveis; a seta abre as configurações de energia. O botão **Cabeada** abre as configurações de rede. A captura de tela aciona a interface nativa configurada para a tecla `Print` no X11.

Os botões de bloqueio e energia chamam as opções da sessão do sistema. O menu de energia é apresentado pelo GNOME para que a ação seja escolhida ali.

## Limitações conhecidas

- A leitura de portas mostra apenas sockets TCP em escuta de processos `node` ou `nodejs` pertencentes ao usuário atual. Ela usa `ss` e `/proc` no Linux; processos de outros usuários, UDP e runtimes com outro nome não aparecem.
- As integrações de controles rápidos e captura dependem dos serviços e comandos disponíveis; não foram validadas em Windows, macOS ou Wayland nativo.
- A seleção permanente de monitor no X11 ainda precisa de ajustes. Em algumas configurações de múltiplas telas, o gerenciador de janelas pode reposicionar a ilha.
- O player controla aplicativos externos que expõem MPRIS; ele não reproduz arquivos locais por conta própria. Capas, duração, busca e controles dependem do aplicativo de mídia.
- O volume individual usa o controle do player ou, no Chrome, o fluxo de áudio identificado pelo PipeWire. Se houver mais de um fluxo correspondente e não for possível identificar a música com segurança, o controle fica indisponível até que a ambiguidade seja resolvida.
- A funcionalidade de IA herdada do Ripple exige uma chave do provedor nas configurações e a armazena nos dados locais do aplicativo. Não compartilhe arquivos de configuração que contenham credenciais.
- O projeto está em desenvolvimento: **ainda não há instaladores ou releases do CodeDock**. O empacotamento e sua validação virão depois das próximas funcionalidades.

## Estrutura

- `src/Island.jsx`: interface principal, abas, animações e atalhos de navegação.
- `src/QuickControlsTab.jsx` e `src/quickControls.mjs`: interface e integração dos controles rápidos.
- `src/NodePortsTab.jsx` e `src/nodePorts.mjs`: interface e coleta das portas Node.
- `src/main.js` e `src/preload.js`: janela Electron e comunicação com o sistema.
- `test/`: testes automatizados.
- `TASKS.md` e `DECISIONS.md`: andamento e decisões do projeto.

## Origem e licença

O CodeDock parte do [Ripple](https://github.com/TopMyster/Ripple). Agradecemos aos seus autores e colaboradores pela base do projeto. O aviso de direitos autorais original e os termos da licença MIT estão preservados em [LICENSE](LICENSE).
