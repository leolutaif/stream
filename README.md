# Tela Share

Compartilhamento de tela ao vivo entre amigos, sem login, com um link. WebRTC ponto a ponto (host → cada espectador), sinalização via WebSocket.

## Rodar localmente

```bash
npm install
npm start
```

Abra `http://localhost:3000` — funciona sem HTTPS porque `localhost` é uma exceção do navegador para `getDisplayMedia`.

## Como usar

1. Quem vai transmitir abre o site e clica em **"Compartilhar minha tela"**.
2. O Chrome/Edge pergunta qual tela/janela compartilhar — escolha **"Tela inteira"** e marque **"Compartilhar áudio"** para o som ir junto.
3. O site gera um link (`/r/<código>`) — copie e mande pros amigos.
4. Cada amigo abre o link e cai direto no vídeo em tela cheia, com controle de volume e botão de fullscreen. Nada mais.

## Deploy (pra usar fora da sua rede local)

Precisa de um host que rode Node.js com WebSocket (não dá pra usar hospedagem só-estática tipo GitHub Pages). Opções simples e com camada grátis:

- **Render** (render.com) — "Web Service", conecta o repositório, build `npm install`, start `npm start`.
- **Railway** (railway.app) — parecido, deploy em poucos cliques.
- Um VPS qualquer (ex. um droplet barato) rodando `node server.js` atrás de Nginx/Caddy com HTTPS.

Em produção, use **HTTPS** — fora do `localhost`, o navegador só libera `getDisplayMedia` (e microfones/câmeras) em contexto seguro. Serviços como Render/Railway já entregam HTTPS de graça.

## Sobre qualidade (1080p / 60fps sem pixelar)

- A captura já pede `1920x1080` a `60fps`.
- O `sender.setParameters` no host força um bitrate de vídeo alto (~10 Mbps) e prioriza manter a resolução em vez de cair pra manter o fps — ajuste o número em `public/index.html` (`maxBitrate`) se sua internet aguentar mais ou menos que isso. Como referência, 1080p60 fluido geralmente pede de 6 a 12 Mbps de upload por espectador.
- **Atenção ao upload de quem transmite**: como é ponto a ponto (sem servidor intermediário retransmitindo), o upload da pessoa que compartilha a tela é dividido entre todos os espectadores conectados ao mesmo tempo. Com 1 ou 2 amigos assistindo costuma ir bem; com um grupo grande, seria necessário um SFU (servidor de mídia) — fora do escopo desse projeto simples.

## Limitações conhecidas

- Só usa um servidor STUN público (Google). Isso cobre a grande maioria das redes domésticas. Se algum amigo estiver atrás de uma rede corporativa/NAT bem restritiva e a conexão não fechar, a solução é adicionar um servidor **TURN** em `RTC_CONFIG` (nos dois arquivos HTML) — dá pra usar um serviço como o Twilio TURN, ou subir o seu com `coturn`.
- Se o host fechar a aba ou parar o compartilhamento, a sala é encerrada e os espectadores são avisados.
- Compartilhamento de áudio do sistema funciona nativamente no Chrome/Edge no Windows e ao compartilhar uma aba do Chrome. No macOS, o Chrome não captura áudio do sistema ao compartilhar a tela toda (limitação do próprio navegador/SO) — precisaria de um driver de áudio virtual (ex. BlackHole) se isso for essencial.
