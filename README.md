# Numbium — Dungeon

Protótipo jogável de dungeon tática por turnos para PC e Android, com Maya, quatro Vontades e quatro Micélios hostis.

## Objetivo da versão 0.2

Esta iteração troca o protótipo visual abstrato por uma apresentação de dungeon texturizada e torna os quatro Micélios ameaças táticas diferentes.

### O que mudou

- Maya e Micélios agora usam sprites texturizados em PNG.
- Piso e paredes usam texturas próprias em vez de blocos sólidos.
- As Vontades têm ícones próprios e podem ser usadas individualmente pela interface ou pelas teclas Q/E/R/T.
- Cada Vontade possui custo de ação e recarga.
- Foi adicionado ataque básico (F / botão Ataque).
- Ruína, Vigia, Espinho e Devorador têm comportamentos e ameaças diferentes.
- O Devorador consome energia.
- O Vigia possui ataque à distância com linha de visão.
- Espinho ameaça Maya mesmo sem contato direto.
- Puf cria proteção e pode repelir inimigos.
- Juba cura e acalma ameaças próximas.
- Paris pode atordoar um Micélio próximo.
- Amanita cria uma dobra de reposicionamento.
- O mapa mantém a arquitetura do protótipo, mas recebe maior leitura de salas, corredores, núcleo e pontos de interesse.

## Objetivo da partida

1. Entrar na dungeon.
2. Coletar energia.
3. Encontrar as quatro Vontades.
4. Ativar e alcançar o Núcleo.
5. Pegar a Centelha dos Titãs.
6. Sobreviver à caça e chegar à saída.

## Controles

PC:
- WASD / setas: mover Maya.
- F: atacar um Micélio adjacente.
- Espaço: terminar turno.
- Q: Proteção (Puf).
- E: Harmonia (Juba).
- R: Ordem (Paris).
- T: Criação (Amanita).

Android:
- use o direcional na interface;
- use o botão de ataque para atacar um Micélio adjacente;
- as Vontades também podem ser acionadas diretamente pela lista de Vontades.

## Rodar no PC

```bash
npm install
npm run start
```

Abra o endereço mostrado pelo Vite.

## Build

```bash
npm run build
```

## Android com Capacitor

```bash
npm install
npm run build
npx cap sync android
npx cap open android
```

Depois compile o APK/AAB pelo Android Studio.

## Estrutura principal

- `src/main.js` — estado do jogo, regras, IA, habilidades e renderização.
- `src/style.css` — interface responsiva para PC e Android.
- `public/assets/numbium/` — texturas e sprites da versão 0.2.
- `assets/references/` — imagens de referência do mapa.
- `capacitor.config.json` — configuração para empacotamento Android.

## Próxima etapa recomendada

A próxima grande evolução deve separar o mapa em dados/tiles, IA em módulos, sistema de combate e habilidades em módulos próprios, além de substituir o mapa blueprint por um mapa definitivo com tiles e pontos de cobertura desenhados para gameplay.
