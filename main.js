//// ================= VARIÁVEIS GLOBAIS ================= ////

// nave do jogador
let ship;

// arrays de inimigos e tiros
let asteroids = [];
let lasers = [];

// ================= ESTADO DO JOGO =================

// controla em que tela o jogo está
// "menu" | "play" | "gameover"
let gameState = "menu";

// ================= POWER-UP =================

// indica se o tiro triplo está ativo
let tripleShot = false;

// controla o tempo de ativação do power-up
let powerUpTimer = 0;
let powerUpDuration = 10000; // 10 segundos

// ================= TIMER / SCORE =================

// tempo de início e fim do jogo
let gameStartTime = 0;
let gameEndTime = 0;

// pontuação do jogador
let score = 0;

// ================= DIFICULDADE =================

// quantidade máxima de asteroides simultâneos
let maxAsteroids = 8;

// intervalo de spawn dos asteroides
let spawnInterval = 2000;
let lastSpawnTime = 0;

// ================= BOTÕES =================

// botão de jogar
let playButton = { x: 300, y: 400, w: 200, h: 50 };

// botão de reiniciar
let restartButton = { x: 300, y: 380, w: 200, h: 50 };

//// ================= SETUP ================= ////

function setup() {
  createCanvas(800, 600);
  textFont("Georgia");
}

//// ================= INÍCIO DO JOGO ================= ////

function startGame() {
  // cria a nave
  ship = new Ship();

  // limpa inimigos e tiros
  asteroids = [];
  lasers = [];

  // reseta power-up e score
  tripleShot = false;
  score = 0;

  // inicia contadores de tempo
  gameStartTime = millis();
  gameEndTime = 0;
  lastSpawnTime = millis();

  // cria asteroides iniciais
  asteroids.push(new Asteroid(null, null, true));
  for (let i = 1; i < 5; i++) asteroids.push(new Asteroid());

  // muda o estado para jogo
  gameState = "play";
}

//// ================= LOOP PRINCIPAL ================= ////

function draw() {
  background(0);

  if (gameState === "menu") drawMenu();
  else if (gameState === "play") runGame();
  else if (gameState === "gameover") drawGameOver();
}

//// ================= MENU ================= ////

function drawMenu() {
  textStyle(NORMAL);
  fill(255);
  textAlign(CENTER);

  textSize(12);
  text("Sistemas e Mídias Digitais, Universidade Federal do Ceará", width / 2, 80);
  text("Programação II - Prof. Ricardo Brauner", width / 2, 100);

  textStyle(BOLD);
  textSize(80);
  fill(0,255,0);
  text("ASTEROIDS", width / 2, 180);

  fill(255);
  textStyle(NORMAL);
  textSize(22);
  text("COMO JOGAR?", width / 2, 260);
  textSize(14);
  text("← → Girar | ↑ Acelerar | R Atirar", width / 2, 290);
  text("Asteroides verdes dão tiro triplo por 10s", width / 2, 320);

  textSize(12);
  text("Programado por Rafael Calisto :)", width / 2, 520);

  // botão play
  fill(0,255,0);
  rect(playButton.x, playButton.y, playButton.w, playButton.h, 10);
  fill(0);
  textSize(24);
  text("PLAY", width / 2, playButton.y + 33);
}

// ================= CLICK DO MOUSE =================

function mousePressed() {

  // clique no botão PLAY
  if (
    gameState === "menu" &&
    mouseX > playButton.x &&
    mouseX < playButton.x + playButton.w &&
    mouseY > playButton.y &&
    mouseY < playButton.y + playButton.h
  ) startGame();

  // clique no botão REINICIAR
  if (
    gameState === "gameover" &&
    mouseX > restartButton.x &&
    mouseX < restartButton.x + restartButton.w &&
    mouseY > restartButton.y &&
    mouseY < restartButton.y + restartButton.h
  ) startGame();
}

//// ================= JOGO ================= ////

function runGame() {

  // tempo decorrido do começo do game
  let elapsed = millis() - gameStartTime;

  // aumenta dificuldade com o tempo
  spawnInterval = max(800, 3000 - elapsed / 10);
  maxAsteroids = 8 + floor(elapsed / 10000);

  // cria novos asteroides
  if (
    millis() - lastSpawnTime > spawnInterval &&
    asteroids.length < maxAsteroids
  ) {
    let greenChance = min(0.05 + elapsed / 600000, 0.15);
    asteroids.push(new Asteroid(null, null, random(1) < greenChance));
    lastSpawnTime = millis();
  }

  // desativa power-up ao acabar o tempo
  if (tripleShot && millis() - powerUpTimer > powerUpDuration) {
    tripleShot = false;
  }

  // atualiza nave
  ship.update();
  ship.show();
  ship.edges();

  // colisão entre asteroides
  handleAsteroidCollisions();

  // atualiza asteroides
  for (let a of asteroids) {
    a.update();
    a.show();
    a.edges();

    // colisão nave x asteroide
    if (
      !ship.invincible &&
      dist(ship.pos.x, ship.pos.y, a.pos.x, a.pos.y) < ship.r + a.r
    ) {
      ship.hit();
      if (ship.lives <= 0) {
        gameEndTime = millis();
        gameState = "gameover";
      }
    }
  }

  // atualiza tiros
  for (let i = lasers.length - 1; i >= 0; i--) {
    lasers[i].update();
    lasers[i].show();

    // remove tiro fora da tela
    if (lasers[i].offscreen()) {
      lasers.splice(i, 1);
      continue;
    }

    // colisão tiro x asteroide
    for (let j = asteroids.length - 1; j >= 0; j--) {
      if (lasers[i].hits(asteroids[j])) {
        score++;

        // ativa power-up
        if (asteroids[j].isGreen) {
          tripleShot = true;
          powerUpTimer = millis();
        }

        // divide asteroide grande
        if (asteroids[j].r > 20) {
          asteroids.push(...asteroids[j].breakup());
        }

        asteroids.splice(j, 1);
        lasers.splice(i, 1);
        break;
      }
    }
  }

  drawHUD();
}

//// ================= HUD ================= ////

function drawHUD() {
  textStyle(NORMAL);
  fill(255);
  textSize(16);
  textAlign(LEFT);

  text("Score: " + score, 20, 60);
  text("Vidas: " + ship.lives, 20, 80);

  let seconds = floor((millis() - gameStartTime) / 1000);
  text("Tempo: " + seconds + "s", 20, 100);

  // barra do power-up
  if (tripleShot) {
    let remaining = powerUpDuration - (millis() - powerUpTimer);
    let w = map(remaining, 0, powerUpDuration, 0, 200);
    noStroke();
    fill(0,255,0);
    rect(20, 20, w, 10);
    stroke(255);
    noFill();
    rect(20, 20, 200, 10);
  }
}

//// ================= GAME OVER ================= ////

function drawGameOver() {
  textStyle(NORMAL);
  fill(255);
  textAlign(CENTER);

  fill(0,255,0);
  textSize(64);
  text("GAME OVER", width / 2, 200);
  fill(255);
  
  textSize(20);
  text("Asteroides destruídos: " + score, width / 2, 260);

  let seconds = floor((gameEndTime - gameStartTime) / 1000);
  text("Tempo sobrevivido: " + seconds + "s", width / 2, 290);

  fill(0,255,0);
  rect(restartButton.x, restartButton.y, restartButton.w, restartButton.h, 10);
  fill(0);
  textSize(24);
  text("REINICIAR", width / 2, restartButton.y + 33);
  textStyle(NORMAL);
}

//// ================= REPULSÃO ENTRE ASTEROIDES ================= ////

function handleAsteroidCollisions() {
  for (let i = 0; i < asteroids.length; i++) { // seleciona asteroide a
    for (let j = i + 1; j < asteroids.length; j++) { // seleciona asteroide b
      let a = asteroids[i];
      let b = asteroids[j]; // compara os dois evitando comparar ele com ele mesmo ou o mesmo par duas vezes

      let diff = p5.Vector.sub(a.pos, b.pos); // calcula a distancia
      let d = diff.mag(); // calcula o modulo do vetor, ou seja, a distancia real entre os centros dos dois asteroides
      let min = a.r + b.r;

      if (d < min && d > 0) { // detecção de colisão
        let n = diff.normalize(); // normaliza o vetor, deixando ele unitário, mantendo direção e intensidade
        let overlap = min - d; // calculka o quanto eles estão se sobrepondo
        a.pos.add(n.copy().mult(overlap * 0.5)); // move o asteroide a metade da distancia necessária
        b.pos.sub(n.copy().mult(overlap * 0.5));
        a.vel.add(n.mult(0.03)); // ajusta a velocidade, dando um pequeno empurrãos
        b.vel.sub(n.mult(0.03));
      }
    }
  }
}

//// ================= INPUT ================= ////

function keyPressed() {
  if (gameState !== "play") return;

  if (keyCode === RIGHT_ARROW) ship.rotation = 0.1;
  else if (keyCode === LEFT_ARROW) ship.rotation = -0.1;
  else if (keyCode === UP_ARROW) ship.isBoosting = true;
  else if (key === "r" || key === "R") {
    if (tripleShot) {
      lasers.push(new Laser(ship.pos, ship.heading, true));
      lasers.push(new Laser(ship.pos, ship.heading + radians(45), true));
      lasers.push(new Laser(ship.pos, ship.heading - radians(45), true));
    } else {
      lasers.push(new Laser(ship.pos, ship.heading, false));
    }
  }
}

function keyReleased() {
  ship.rotation = 0;
  ship.isBoosting = false;
}

//// ================= CLASSES ================= ////

// ===== CLASSE SHIP =====
class Ship {
  constructor() {
    this.pos = createVector(width / 2, width / 2); // onde a nave está, inicializa ao centro da tela
    this.vel = createVector(0, 0); // velocidade da nave, inicia parada
    this.heading = 0; // angulo da nave em radianos, para onde ela está apontando
    this.rotation = 0; // velocidade de rotação, qunto o angulo muda por frame
    this.isBoosting = false; // indica se o jogador está acelerando
    this.r = 20; // raio da nave pra detectar colisão
    this.lives = 3; // vidas da nave
    this.invincibleUntil = 0; // armazena o tempo em que a nave ficará invencivel
    this.invincible = false; // flag/interruptor que indica se a nave pode morrer no momento
  }

  hit() { // ativado ao colidir com um asteroide
    this.lives--; // diminui uma vida do jogador
    this.invincible = true; // invencibilidade temporaria para evitar mortes consecutivas
    this.invincibleUntil = millis() + 5000; // define que a nave ficará invencivel por 5seg, a partir do tempo atual do jogo (millis)
    this.pos = createVector(width / 2, height / 2); // reposiciona a nave no centro da tela após o dano
    this.vel.mult(0); // zera velocidade da nave, para evitar que ela fique deslizando após o impacto
  }

  update() {
    if (this.invincible && millis() > this.invincibleUntil) { // se a nave está invencivel e o tempo de invencibilidade já acabou
      this.invincible = false; // desativa a invencibilidade
    }

    if (this.isBoosting) { // se o jogador estiver acelerando
      this.vel.add(p5.Vector.fromAngle(this.heading).mult(0.1)); // cria um vetor na direção da nave, multiplica por 0.1 acelerando a nave gradualmente e soma a física atual
    }
    this.pos.add(this.vel); // atualiza a posição da nave somando a velocidade
    this.vel.mult(0.99); // aplica atrito, evitando velocidade infinita
    this.heading += this.rotation; // atualiza o angulo da nave com base na rotação atual
  }

  edges() { // garante que a nave não saia da tela, sempre reaparecendo
    this.pos.x = (this.pos.x + width) % width; // se sair pela direita, aparece pela esquerda e vice-versa
    this.pos.y = (this.pos.y + height) % height; // se sair por cima, aparece embaixo e vice-versa
  }

  show() { // comportamento que faz a nave piscar quando estiver invencivel
    if (this.invincible && frameCount % 10 < 5) return; // faz a nave piscar, não desenhando metade de seus frames

    push(); // salva o estado atual do canvas
    translate(this.pos.x, this.pos.y); // move a origem do desenho para onde a nave está
    rotate(this.heading + PI / 2); // rotaciona a nave, a fórmula corrige a orientação do triângulo
    noFill(); // nave sem preenchimento
    stroke(255); // cor branca
    triangle(-20, 20, 20, 20, 0, -20); // desenha a nave como um triângulo
    pop(); // restaura o estado do canvas
  }
}


// ===== CLASSE ASTEROID =====
class Asteroid {
  constructor(pos, r, isGreen = false) { // ela recebe o pos (posição inicial), o r (tamanho inicial), o isGreen (define se é um asteroid que ativa powerup) junto ao valor padrão false caso
    this.pos = pos ? pos.copy() : createVector(random(width), random(height)); // operador ternário que cria uma cópia de um asteroid se já não tiver um naquela posição
    this.r = r ? r * 0.5 : random(30, 60); // mais um operador ter. que se o r tiver sido passado, o novo asteroid terá metade do tamanho, se não, cria um asteroide grande, fazendo a progresssão grande > médio > pequeno
    this.vel = p5.Vector.random2D().mult(random(0.5, 1.5)); // define a velocidade do asteroide, fazendo cada um ser diferente do outro
    this.isGreen = isGreen; // indica se o asteróide é especial do powerup ou não
    this.total = floor(random(7, 15)); // define número de vértices que o asteróide terá
    this.offset = Array.from({ length: this.total }, () => // cria uma array para variações de cada vértice, para cada vértice, sorteia um deslocamento positivo ou negativo, deformando o círculo base.
      random(-this.r * 0.5, this.r * 0.5)
    );
  }

  update() { this.pos.add(this.vel); } // movimento linear, sem aceleração, sem atrito, bem simples

  breakup() { // quando o asteroide é atingido por um laser
    return [ // retorna um array de novos asteroides
      new Asteroid(this.pos, this.r, this.isGreen), // na mesma posição, com metade do raio e mantendo a cor
      new Asteroid(this.pos, this.r, this.isGreen) // cria o segundo fragmento idêntico ao primeiro, com velocidades diferentes, porque o construtor gera isso aleatoriamente
    ];
  }

  edges() { // mantem o asteroide dentro da tela
    this.pos.x = (this.pos.x + width) % width; // se sair por um lado da tela, aparece do outro
    this.pos.y = (this.pos.y + height) % height;
  }

  show() { // desenho do asteroide
    push(); // salva o canvas
    translate(this.pos.x, this.pos.y); // move para a origem da posição do asteroide
    noFill(); // apenas contorno
    stroke(this.isGreen ? color(0,255,0) : 255); // define a cor, verde = especial
    beginShape(); // inicia o desenho de uma forma especial
    for (let i = 0; i < this.total; i++) { // loiop que cria cada vértice do asteroide
      let a = map(i, 0, this.total, 0, TWO_PI); // converte o índice do loop em um angulo entre 0 e 360
      let r = this.r + this.offset[i]; // aplica a irregularidade no raio base
      vertex(r * cos(a), r * sin(a)); // converte coordenadas polares em cartesianas
    }
    endShape(CLOSE); // fecha o polígono
    pop(); // restaura o estado do canvas
  }
}

// ===== CLASSE LASER =====
class Laser {
  constructor(pos, angle, isGreen) { // posição inicial do laser, direção do disparo e se ele tem powerup
    this.pos = pos.copy(); // a copy existe para que ele não fique grudado na nave
    this.vel = p5.Vector.fromAngle(angle).mult(10); // velocidade do laser, utilizando-se a direção dele
    this.isGreen = isGreen; // indica se ele é do powerup
  }

  update() { this.pos.add(this.vel); } // movimentação simples, sem aceleração ou atrirto, apenas o movimento retílineo uniforme

  show() { // desenha o laser
    stroke(this.isGreen ? color(0,255,0) : 255); // verifica se for verde e pinta de verde
    strokeWeight(6); // ponto mais grosso para melhor visualização
    point(this.pos.x, this.pos.y); // ponto que se baseia na posição inicial dele que é saindo da nave
    strokeWeight(1) // diminuição do ponto para não afetar nada além do laser, restaurando-o
  }

  offscreen() { // verifica se o laser saiu da tela
    return ( // verifica por onde o laser saiu e assim, o remove da tela
      this.pos.x < 0 || this.pos.x > width ||
      this.pos.y < 0 || this.pos.y > height
    );
  }

  hits(a) {
    return dist(this.pos.x, this.pos.y, a.pos.x, a.pos.y) < a.r; // calcula a distância entre a posição do laser e o centro do asteroide e se a distancia for menor que o raio do asteroide, a colisão aconteceu
  }
}
