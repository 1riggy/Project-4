(function () {
  const data = window.gameData;
  const canvas = document.getElementById("world-canvas");
  const context = canvas ? canvas.getContext("2d") : null;
  const gameSection = document.getElementById("game-section");
  const lifeDisplay = document.getElementById("life-display");
  const worldStatus = document.getElementById("world-status");
  const itemCounter = document.getElementById("item-counter");
  const interactPrompt = document.getElementById("interact-prompt");
  const stairChoice = document.getElementById("stair-choice");
  const stairUpButton = document.getElementById("stair-up");
  const stairDownButton = document.getElementById("stair-down");
  const floorMenu = document.getElementById("building-floor-menu");
  const floorMenuToggle = document.getElementById("floor-menu-toggle");
  const floorMenuList = document.getElementById("floor-menu-list");
  const startScreen = document.getElementById("start-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const gameOverScreen = document.getElementById("game-over-screen");
  const quizPanel = document.getElementById("programming-quiz");
  const quizProgress = document.getElementById("quiz-progress");
  const quizQuestion = document.getElementById("quiz-question");
  const quizOptions = document.getElementById("quiz-options");
  const quizFeedback = document.getElementById("quiz-feedback");
  const quizNext = document.getElementById("quiz-next");
  const keys = new Set();
  const sessionProgress = {
    currentFloors: { "step-it": 0, "ada-university": 0 },
    visitedFloors: { "step-it": new Set(), "ada-university": new Set() },
    collectedItems: new Set(),
    completedFloors: new Set()
  };
  const collectedItems = sessionProgress.collectedItems;
  const player = {
    x: 68,
    y: data.world.groundY - data.player.height,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    lives: data.player.maxLives,
    invulnerableFor: 0,
    attackFor: 0
  };
  const paletteStyles = getComputedStyle(document.documentElement);
  const palette = {
    background: paletteStyles.getPropertyValue("--background").trim(),
    surface: paletteStyles.getPropertyValue("--surface").trim(),
    text: paletteStyles.getPropertyValue("--text").trim(),
    muted: paletteStyles.getPropertyValue("--muted-text").trim(),
    accent: paletteStyles.getPropertyValue("--accent").trim(),
    lime: paletteStyles.getPropertyValue("--accent-secondary").trim()
  };
  const stepItLogo = new Image();
  const projectImages = new Map();
  data.adaUniversity.floors.forEach(function (floor) {
    if (!floor.image) return;
    const image = new Image();
    image.src = floor.image;
    projectImages.set(floor.id, image);
  });
  let logoLoaded = false;
  let enemies = [];
  let spawnTimer = 0;
  let barrierMessageShown = false;
  let gameState = "start";
  let stateBeforePause = "playing";
  let quizIndex = 0;
  let lastFrame = 0;
  let cameraX = 0;
  let worldMode = "street";
  let activeBuildingId = "step-it";
  let streetPosition = null;
  let floorMenuExpanded = false;

  stepItLogo.addEventListener("load", function () {
    logoLoaded = true;
  });
  stepItLogo.src = "assets/images/stepit-logo.png";

  function randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
  }

  function randomSpawnDelay(range) {
    return randomBetween(range.min, range.max);
  }

  function createEnemy(type, x, zone) {
    const padding = type === "fly" ? 18 : 24;
    const baseY = data.world.groundY - 112;
    return {
      type: type,
      x: x,
      y: type === "fly" ? baseY : data.world.groundY - 25,
      baseY: baseY,
      startX: x,
      direction: Math.random() < 0.5 ? -1 : 1,
      zoneMin: zone.start + padding,
      zoneMax: zone.end - padding,
      alive: true,
      hp: 2,
      hitFor: 0,
      knockbackFor: 0,
      knockbackX: 0,
      contactCooldown: 0,
      fuse: null,
      explosionFor: 0,
      exploded: false,
      attackCooldown: 0,
      phase: Math.random() * Math.PI * 2
    };
  }

  function spawnRandomEnemy() {
    const spawning = data.enemySpawning;
    if (enemies.filter(function (enemy) { return enemy.alive; }).length >= spawning.maxAlive) return false;
    const playerCenter = player.x + data.player.width / 2;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const zone = spawning.zones[Math.floor(Math.random() * spawning.zones.length)];
      const minX = Math.max(zone.start + 24, spawning.startPosition + spawning.minStartDistance + 24);
      const maxX = zone.end - 24;
      if (maxX <= minX) continue;
      const x = randomBetween(minX, maxX);
      if (Math.abs(x - playerCenter) < spawning.minPlayerDistance) continue;
      const type = spawning.types[Math.floor(Math.random() * spawning.types.length)];
      enemies.push(createEnemy(type, x, zone));
      return true;
    }
    return false;
  }

  function setStatus(message) {
    worldStatus.textContent = message;
  }

  function updateLives() {
    lifeDisplay.textContent = "♥ ".repeat(player.lives) + "♡ ".repeat(data.player.maxLives - player.lives);
    lifeDisplay.setAttribute("aria-label", player.lives + " of " + data.player.maxLives + " lives remaining");
  }

  function getBuildings() {
    return [data.stepItHouse, data.adaUniversity];
  }

  function getActiveBuilding() {
    return activeBuildingId === "ada-university" ? data.adaUniversity : data.stepItHouse;
  }

  function getCurrentFloorIndex() {
    return sessionProgress.currentFloors[activeBuildingId];
  }

  function setCurrentFloorIndex(index) {
    sessionProgress.currentFloors[activeBuildingId] = index;
  }

  function updateCollectedItems() {
    const totalItems = getBuildings().reduce(function (total, building) {
      return total + building.floors.reduce(function (floorTotal, floor) {
        return floorTotal + floor.quiz.length;
      }, 0);
    }, 0);
    itemCounter.textContent = "Resume items: " + collectedItems.size + " / " + totalItems;
  }

  function getCurrentFloor() {
    return getActiveBuilding().floors[getCurrentFloorIndex()];
  }

  function getInteriorFloorY(floorIndex) {
    return getActiveBuilding().interior.bottom - floorIndex * getActiveBuilding().interior.floorGap;
  }

  function getFloorMenuTitle(floor) {
    const titles = {
      robotics: "Robotics + Electronics",
      "design-media": "Design + Media",
      "lego-ev3-project": "LEGO EV3"
    };
    return titles[floor.id] || floor.title;
  }

  function syncFloorMenuViewport(resetExpansion) {
    if (resetExpansion) floorMenuExpanded = false;
    const compact = window.matchMedia("(max-width: 900px)").matches;
    floorMenuToggle.hidden = !compact;
    floorMenuList.hidden = compact && !floorMenuExpanded;
    floorMenuToggle.setAttribute("aria-expanded", String(!compact || floorMenuExpanded));
  }

  function renderFloorMenu(resetExpansion) {
    const insideBuilding = worldMode === "interior";
    floorMenu.hidden = !insideBuilding;
    if (!insideBuilding) {
      floorMenuExpanded = false;
      floorMenuList.replaceChildren();
      syncFloorMenuViewport(false);
      return;
    }
    const building = getActiveBuilding();
    const visited = sessionProgress.visitedFloors[activeBuildingId];
    const currentFloor = getCurrentFloorIndex();
    floorMenuList.replaceChildren();
    building.floors.forEach(function (floor, index) {
      const reached = visited.has(index);
      const completed = sessionProgress.completedFloors.has(floor.id);
      const current = index === currentFloor;
      const title = getFloorMenuTitle(floor);
      const item = document.createElement("li");
      const button = document.createElement("button");
      const titleElement = document.createElement("span");
      const stateElement = document.createElement("span");
      button.type = "button";
      button.className = "floor-menu-item" + (current ? " is-current" : "") + (completed ? " is-complete" : "");
      button.disabled = !reached;
      button.setAttribute("aria-label", title + (current ? ", current floor" : completed ? ", completed" : reached ? ", reached" : ", locked"));
      if (current) button.setAttribute("aria-current", "step");
      titleElement.className = "floor-menu-title";
      titleElement.textContent = title;
      stateElement.className = "floor-menu-state";
      stateElement.setAttribute("aria-hidden", "true");
      stateElement.textContent = completed ? "✓" : reached ? "" : "🔒";
      button.append(titleElement, stateElement);
      button.addEventListener("click", function () {
        moveToReachedFloor(index);
      });
      item.appendChild(button);
      floorMenuList.appendChild(item);
    });
    syncFloorMenuViewport(resetExpansion);
  }

  function moveToReachedFloor(index) {
    const building = getActiveBuilding();
    const visited = sessionProgress.visitedFloors[activeBuildingId];
    if (!visited.has(index)) return;
    const currentFloor = getCurrentFloorIndex();
    if (index === currentFloor) {
      syncFloorMenuViewport(true);
      return;
    }
    const direction = index > currentFloor ? "up" : "down";
    const landingStairs = direction === "up" ? building.interior.downStair : building.interior.upStair;
    setCurrentFloorIndex(index);
    player.x = landingStairs.x + landingStairs.width / 2 - data.player.width / 2;
    player.y = getInteriorFloorY(index) - data.player.height;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    stairChoice.hidden = true;
    setStatus("On the " + getCurrentFloor().title + " floor.");
    renderFloorMenu(true);
    canvas.focus();
  }

  function getNearbyStreetBuilding() {
    const playerCenter = player.x + data.player.width / 2;
    const playerFeet = player.y + data.player.height;
    return getBuildings().find(function (building) {
      const door = building.door;
      return Math.abs(playerCenter - (door.x + door.width / 2)) < 72
        && playerFeet >= door.y
        && player.y <= door.y + door.height;
    }) || null;
  }

  function isNearStreetDoor() {
    return Boolean(getNearbyStreetBuilding());
  }

  function isNearInteriorRange(range) {
    const playerCenter = player.x + data.player.width / 2;
    const playerFeet = player.y + data.player.height;
    return playerCenter >= range.x && playerCenter <= range.x + range.width
      && Math.abs(playerFeet - getInteriorFloorY(getCurrentFloorIndex())) < 26;
  }

  function isNearGroundDoor() {
    if (getCurrentFloorIndex() !== 0) return false;
    const door = getActiveBuilding().interior.groundDoor;
    return isNearInteriorRange({ x: door.x - 12, width: door.width + 24 });
  }

  function isNearStair(direction) {
    const building = getActiveBuilding();
    const currentFloor = getCurrentFloorIndex();
    if (direction === "up" && currentFloor >= building.floors.length - 1) return false;
    if (direction === "down" && currentFloor <= 0) return false;
    const stairs = direction === "up" ? building.interior.upStair : building.interior.downStair;
    return isNearInteriorRange(stairs);
  }

  function isNearQuizStation() {
    return isNearInteriorRange(getActiveBuilding().interior.quizStation);
  }

  function makeMenuVisible(screen) {
    startScreen.hidden = screen !== startScreen;
    pauseScreen.hidden = screen !== pauseScreen;
    gameOverScreen.hidden = screen !== gameOverScreen;
  }

  function startGame() {
    if (gameState !== "start") return;
    spawnTimer = randomSpawnDelay(data.enemySpawning.firstDelay);
    barrierMessageShown = false;
    gameState = "playing";
    makeMenuVisible(null);
    setStatus("Walk to Step IT Academy, then continue to ADA University for the project builds.");
    canvas.focus();
  }

  function resetGame() {
    player.x = 68;
    player.y = data.world.groundY - data.player.height;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.lives = data.player.maxLives;
    player.invulnerableFor = 0;
    player.attackFor = 0;
    player.grounded = true;
    enemies = [];
    spawnTimer = randomSpawnDelay(data.enemySpawning.firstDelay);
    barrierMessageShown = false;
    collectedItems.clear();
    sessionProgress.completedFloors.clear();
    sessionProgress.currentFloors["step-it"] = 0;
    sessionProgress.currentFloors["ada-university"] = 0;
    sessionProgress.visitedFloors["step-it"].clear();
    sessionProgress.visitedFloors["ada-university"].clear();
    activeBuildingId = "step-it";
    worldMode = "street";
    renderFloorMenu(true);
    streetPosition = null;
    quizIndex = 0;
    if (window.ResumeView && window.ResumeView.clearCollectedItems) {
      ["step-it", "circuits", "hour-of-ai", "robotics", "website"].forEach(function (zoneId) {
        window.ResumeView.clearCollectedItems(zoneId);
      });
    }
    updateLives();
    updateCollectedItems();
    quizPanel.hidden = true;
    quizNext.hidden = true;
    gameState = "playing";
    makeMenuVisible(null);
    interactPrompt.hidden = true;
    stairChoice.hidden = true;
    setStatus("Restarted. Walk to the Step IT door to enter.");
    canvas.focus();
  }

  function skipGame() {
    gameState = "skipped";
    makeMenuVisible(null);
    quizPanel.hidden = true;
    gameSection.hidden = true;
    window.ResumeView.unlockAll();
    document.getElementById("full-resume").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openPauseMenu() {
    if (gameState !== "playing" && gameState !== "quiz") return;
    stateBeforePause = gameState;
    gameState = "paused";
    interactPrompt.hidden = true;
    stairChoice.hidden = true;
    makeMenuVisible(pauseScreen);
    if (stateBeforePause === "quiz") quizPanel.hidden = true;
  }

  function resumeGame() {
    if (gameState !== "paused") return;
    gameState = stateBeforePause;
    pauseScreen.hidden = true;
    if (gameState === "quiz") quizPanel.hidden = false;
    canvas.focus();
  }

  function openFloorQuiz() {
    const floor = getCurrentFloor();
    if (sessionProgress.completedFloors.has(floor.id)) {
      setStatus(floor.title + " floor complete. Your collected items are saved for this visit.");
      return;
    }
    gameState = "quiz";
    interactPrompt.hidden = true;
    stairChoice.hidden = true;
    quizIndex = 0;
    quizPanel.hidden = false;
    quizPanel.setAttribute("aria-labelledby", "quiz-title");
    renderQuestion();
    quizOptions.querySelector("button").focus();
  }

  function renderQuestion() {
    const floor = getCurrentFloor();
    const question = floor.quiz[quizIndex];
    const stepLabel = activeBuildingId === "ada-university" ? "BUILD SLOT" : "QUESTION";
    quizProgress.textContent = floor.label + " / " + stepLabel + " " + (quizIndex + 1) + " OF " + floor.quiz.length;
    quizQuestion.textContent = question.question;
    quizFeedback.textContent = "";
    quizNext.hidden = true;
    const isProjectChallenge = activeBuildingId === "ada-university";
    quizNext.textContent = quizIndex === floor.quiz.length - 1
      ? (isProjectChallenge ? "Run build" : "Finish floor")
      : (isProjectChallenge ? "Place block" : "Next question");
    quizOptions.replaceChildren();
    question.options.forEach(function (option) {
      const button = document.createElement("button");
      button.className = "button button-outline quiz-option" + (activeBuildingId === "ada-university" ? " project-block" : "");
      button.type = "button";
      button.textContent = option;
      button.addEventListener("click", function () {
        answerQuestion(option, question, button);
      });
      quizOptions.appendChild(button);
    });
    document.getElementById("quiz-title").textContent = floor.title + " floor";
  }

  function answerQuestion(option, question, selectedButton) {
    if (selectedButton.disabled) return;
    if (option !== question.answer) {
      quizFeedback.textContent = activeBuildingId === "ada-university"
        ? "That block does not fit this slot. Try another."
        : "Not quite. Try another answer.";
      selectedButton.classList.add("is-incorrect");
      return;
    }
    Array.from(quizOptions.children).forEach(function (button) {
      button.disabled = true;
      if (button === selectedButton) button.classList.add("is-correct");
    });
    collectedItems.add(question.item);
    if (window.ResumeView && window.ResumeView.collectItem) {
      window.ResumeView.collectItem(getCurrentFloor().zoneId, question.item);
    }
    updateCollectedItems();
    quizFeedback.textContent = activeBuildingId === "ada-university"
      ? "Block placed: " + question.item + "."
      : "Correct. Resume item collected: " + question.item + ".";
    quizNext.hidden = false;
  }

  function advanceQuiz() {
    if (quizNext.hidden) return;
    const floor = getCurrentFloor();
    if (quizIndex < floor.quiz.length - 1) {
      quizIndex += 1;
      renderQuestion();
      return;
    }
    sessionProgress.completedFloors.add(floor.id);
    quizPanel.hidden = true;
    gameState = "playing";
    renderFloorMenu(false);
    if (activeBuildingId === "step-it") {
      const allCourseFloorsComplete = data.stepItHouse.floors.every(function (courseFloor) {
        return sessionProgress.completedFloors.has(courseFloor.id);
      });
      if (allCourseFloorsComplete && window.ResumeView && window.ResumeView.unlockZone) {
        window.ResumeView.unlockZone("step-it");
      }
    } else if (window.ResumeView && window.ResumeView.unlockZone) {
      window.ResumeView.unlockZone(floor.zoneId);
    }
    setStatus(floor.title + " floor complete. Your progress is saved while this page stays open.");
    canvas.focus();
  }

  function jump() {
    if (gameState !== "playing" || !player.grounded) return;
    player.vy = -data.player.jumpSpeed;
    player.grounded = false;
  }

  function hitEnemy(enemy, direction) {
    if (!enemy.alive || enemy.exploded || enemy.hitFor > 0) return;
    enemy.hp = Math.max(0, enemy.hp - 1);
    enemy.hitFor = 0.2;
    enemy.knockbackFor = 0.24;
    enemy.knockbackX = direction * 165;
    if (enemy.hp === 0) {
      enemy.alive = false;
      const name = enemy.type === "glitch-creeper" ? "Glitch Creeper" : enemy.type === "bug-zombie" ? "Bug Zombie" : "Fly";
      setStatus(name + " defeated.");
    } else {
      setStatus("Hit! " + enemy.hp + " hit remaining.");
    }
  }

  function attack() {
    if (gameState !== "playing") return;
    player.attackFor = 0.2;
    if (worldMode !== "street") return;
    const playerCenter = player.x + data.player.width / 2;
    const swordY = player.y + 26;
    enemies.forEach(function (enemy) {
      if (!enemy.alive || enemy.exploded) return;
      const dx = enemy.x - playerCenter;
      const enemyY = enemy.type === "fly" ? enemy.y : data.world.groundY - 25;
      const closeEnough = Math.abs(dx) < 84 && Math.sign(dx || player.facing) === player.facing;
      const withinReach = Math.abs(enemyY - swordY) < 92;
      if (closeEnough && withinReach) hitEnemy(enemy, Math.sign(dx) || player.facing);
    });
  }

  function enterBuilding(building) {
    if (worldMode !== "street" || !building) return;
    activeBuildingId = building.id;
    setCurrentFloorIndex(0);
    sessionProgress.visitedFloors[activeBuildingId].add(0);
    streetPosition = {
      x: building.door.x + building.door.width / 2 - data.player.width / 2,
      y: data.world.groundY - data.player.height
    };
    worldMode = "interior";
    stairChoice.hidden = true;
    cameraX = 0;
    player.x = building.interior.left + 240;
    player.y = getInteriorFloorY(getCurrentFloorIndex()) - data.player.height;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    renderFloorMenu(true);
    interactPrompt.hidden = true;
    setStatus("Inside " + building.name + ": " + getCurrentFloor().title + " floor. Use the stairs to move between floors.");
  }

  function allAdaFloorsComplete() {
    return data.adaUniversity.floors.every(function (floor) {
      return sessionProgress.completedFloors.has(floor.id);
    });
  }

  function reachFinishArea() {
    worldMode = "finish";
    player.x = data.finishArea.x + 110;
    player.y = data.world.groundY - data.player.height;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    cameraX = Math.max(0, data.finishArea.x - 280);
    interactPrompt.hidden = true;
    if (window.ResumeView && window.ResumeView.unlockAll) window.ResumeView.unlockAll();
    setStatus("You reached the finish. Your full resume is unlocked below.");
    document.getElementById("full-resume").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function exitBuilding() {
    if (worldMode !== "interior" || getCurrentFloorIndex() !== 0) return;
    stairChoice.hidden = true;
    const building = getActiveBuilding();
    worldMode = "street";
    renderFloorMenu(true);
    player.x = streetPosition ? streetPosition.x : building.door.x - 90;
    player.y = streetPosition ? streetPosition.y : data.world.groundY - data.player.height;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    streetPosition = null;
    updateCamera();
    interactPrompt.hidden = true;
    setStatus("Back on the street. You can enter either building or keep walking.");
  }

  function useStairs(direction) {
    const building = getActiveBuilding();
    const currentFloor = getCurrentFloorIndex();
    const nextFloor = currentFloor + (direction === "up" ? 1 : -1);
    if (nextFloor < 0 || nextFloor >= building.floors.length) return;
    setCurrentFloorIndex(nextFloor);
    sessionProgress.visitedFloors[activeBuildingId].add(nextFloor);
    stairChoice.hidden = true;
    const landingStairs = direction === "up" ? building.interior.downStair : building.interior.upStair;
    player.x = landingStairs.x + landingStairs.width / 2 - data.player.width / 2;
    player.y = getInteriorFloorY(nextFloor) - data.player.height;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    renderFloorMenu(true);
    setStatus("On the " + getCurrentFloor().title + " floor.");
    canvas.focus();
  }

  function interact() {
    if (gameState !== "playing") return;
    if (worldMode === "street") {
      const building = getNearbyStreetBuilding();
      if (building) enterBuilding(building);
      else setStatus("Walk to a building door to enter.");
      return;
    }
    if (worldMode !== "interior") return;
    if (isNearGroundDoor()) {
      exitBuilding();
      return;
    }
    if (isNearStair("up") || isNearStair("down")) {
      updateWorldStatus();
      return;
    }
    if (isNearQuizStation()) {
      openFloorQuiz();
      return;
    }
    setStatus("Walk to a puzzle station, staircase, or the ground-floor door.");
  }

  function damagePlayer(knockDirection) {
    if (player.invulnerableFor > 0 || gameState !== "playing") return;
    player.lives = Math.max(0, player.lives - 1);
    player.invulnerableFor = 1.1;
    player.vx = knockDirection * 175;
    player.vy = -175;
    player.grounded = false;
    updateLives();
    if (player.lives === 0) {
      gameState = "gameover";
      makeMenuVisible(gameOverScreen);
      setStatus("You ran out of lives.");
    } else {
      setStatus("Hit! " + player.lives + " lives remain.");
    }
  }

  function updatePlayer(delta) {
    const movingLeft = keys.has("arrowleft") || keys.has("a");
    const movingRight = keys.has("arrowright") || keys.has("d");
    const direction = Number(movingRight) - Number(movingLeft);
    player.vx = direction * data.player.speed;
    if (direction) player.facing = direction;
    player.vy += data.player.gravity * delta;
    const barrierLimit = data.constructionBarrier.x - data.player.width;
    const attemptedX = player.x + player.vx * delta;
    player.x = Math.max(0, Math.min(barrierLimit, attemptedX));
    player.y += player.vy * delta;
    player.grounded = false;
    if (player.y + data.player.height >= data.world.groundY) {
      player.y = data.world.groundY - data.player.height;
      player.vy = 0;
      player.grounded = true;
    }
    if (direction > 0 && attemptedX >= barrierLimit) {
      if (allAdaFloorsComplete()) {
        reachFinishArea();
      } else if (!barrierMessageShown) {
        barrierMessageShown = true;
        setStatus("Closed: under construction. Complete the ADA project floors to continue.");
      }
    } else if (player.x < barrierLimit - 60) {
      barrierMessageShown = false;
    }
    player.invulnerableFor = Math.max(0, player.invulnerableFor - delta);
    player.attackFor = Math.max(0, player.attackFor - delta);
  }

  function updateInteriorPlayer(delta) {
    const interior = getActiveBuilding().interior;
    const movingLeft = keys.has("arrowleft") || keys.has("a");
    const movingRight = keys.has("arrowright") || keys.has("d");
    const direction = Number(movingRight) - Number(movingLeft);
    player.vx = direction * data.player.speed;
    if (direction) player.facing = direction;
    player.x = Math.max(interior.left + 14, Math.min(interior.right - data.player.width - 14, player.x + player.vx * delta));
    const floorY = getInteriorFloorY(getCurrentFloorIndex());
    const ceilingY = floorY - interior.floorGap + 8;
    player.vy += data.player.gravity * delta;
    player.y += player.vy * delta;
    if (player.y < ceilingY) {
      player.y = ceilingY;
      player.vy = Math.max(0, player.vy);
    }
    if (player.y + data.player.height >= floorY) {
      player.y = floorY - data.player.height;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }
    player.invulnerableFor = Math.max(0, player.invulnerableFor - delta);
    player.attackFor = Math.max(0, player.attackFor - delta);
  }

  function clampEnemyToZone(enemy) {
    const previousX = enemy.x;
    enemy.x = Math.max(enemy.zoneMin, Math.min(enemy.zoneMax, enemy.x));
    if (enemy.x !== previousX) enemy.direction *= -1;
  }

  function enemyTouchesPlayer(enemy) {
    const playerRight = player.x + data.player.width;
    const playerBottom = player.y + data.player.height;
    if (enemy.type === "fly") {
      return playerRight > enemy.x - 11 && player.x < enemy.x + 11
        && playerBottom > enemy.y - 7 && player.y < enemy.y + 7;
    }
    const enemyTop = data.world.groundY - (enemy.type === "glitch-creeper" ? 50 : 51);
    return playerRight > enemy.x - 15 && player.x < enemy.x + 15
      && playerBottom > enemyTop && player.y < data.world.groundY;
  }

  function updateEnemies(delta) {
    const playerCenter = player.x + data.player.width / 2;
    enemies.forEach(function (enemy) {
      if (!enemy.alive) return;
      enemy.hitFor = Math.max(0, enemy.hitFor - delta);
      enemy.contactCooldown = Math.max(0, enemy.contactCooldown - delta);
      const distance = Math.abs(playerCenter - enemy.x);
      if (enemy.type === "glitch-creeper" && enemy.exploded) {
        enemy.explosionFor -= delta;
        if (enemy.explosionFor <= 0) enemy.alive = false;
        return;
      }
      if (enemy.knockbackFor > 0) {
        enemy.knockbackFor = Math.max(0, enemy.knockbackFor - delta);
        enemy.x += enemy.knockbackX * delta;
        enemy.knockbackX *= Math.pow(0.08, delta);
        clampEnemyToZone(enemy);
        return;
      }
      if (enemy.type === "glitch-creeper") {
        if (enemy.fuse !== null) {
          enemy.fuse -= delta;
          if (enemy.fuse <= 0) {
            enemy.explosionFor = 0.45;
            enemy.exploded = true;
            if (distance < 116) damagePlayer(playerCenter < enemy.x ? -1 : 1);
          }
        } else if (distance < 105) {
          enemy.fuse = 0.9;
        } else {
          const patrolLimit = Math.min(68, (enemy.zoneMax - enemy.zoneMin) / 2);
          enemy.x += enemy.direction * 24 * delta;
          if (Math.abs(enemy.x - enemy.startX) > patrolLimit) enemy.direction *= -1;
        }
      } else if (enemy.type === "bug-zombie") {
        enemy.attackCooldown = Math.max(0, enemy.attackCooldown - delta);
        if (distance < 250) {
          enemy.direction = playerCenter < enemy.x ? -1 : 1;
          enemy.x += enemy.direction * 34 * delta;
        } else {
          enemy.x += enemy.direction * 20 * delta;
          if (Math.abs(enemy.x - enemy.startX) > 72) enemy.direction *= -1;
        }
        if (distance < 38 && enemy.attackCooldown === 0) {
          enemy.attackCooldown = 1.1;
          damagePlayer(playerCenter < enemy.x ? -1 : 1);
        }
      } else {
        enemy.phase += delta * 2.1;
        if (distance < 470) {
          enemy.direction = playerCenter < enemy.x ? -1 : 1;
          enemy.x += enemy.direction * 48 * delta;
        } else {
          enemy.x += enemy.direction * 22 * delta;
          if (Math.abs(enemy.x - enemy.startX) > 90) enemy.direction *= -1;
        }
        const swoop = Math.max(0, 220 - distance) / 220 * 65;
        enemy.y = enemy.baseY + Math.sin(enemy.phase) * 20 + swoop;
        if (enemyTouchesPlayer(enemy) && enemy.contactCooldown === 0) {
          enemy.contactCooldown = 0.9;
          damagePlayer(playerCenter < enemy.x ? -1 : 1);
        }
      }
      clampEnemyToZone(enemy);
    });
    enemies = enemies.filter(function (enemy) { return enemy.alive; });
  }

  function updateEnemySpawns(delta) {
    spawnTimer -= delta;
    if (spawnTimer > 0) return;
    if (enemies.filter(function (enemy) { return enemy.alive; }).length < data.enemySpawning.maxAlive) {
      spawnRandomEnemy();
    }
    spawnTimer = randomSpawnDelay(data.enemySpawning.cooldown);
  }

  function updateCamera() {
    const desiredX = player.x + data.player.width / 2 - data.canvas.width * 0.42;
    cameraX = Math.max(0, Math.min(data.world.width - data.canvas.width, desiredX));
  }

  function updateWorldStatus() {
    stairChoice.hidden = true;
    if (worldMode === "street") {
      const building = getNearbyStreetBuilding();
      const nearDoor = Boolean(building) && gameState === "playing";
      interactPrompt.hidden = !nearDoor;
      if (nearDoor) interactPrompt.textContent = "Press E or tap the " + building.name + " door to enter";
      return;
    }
    if (worldMode === "finish") {
      interactPrompt.hidden = true;
      return;
    }
    const floor = getCurrentFloor();
    const building = getActiveBuilding();
    const currentFloor = getCurrentFloorIndex();
    let prompt = "";
    if (isNearGroundDoor()) {
      prompt = "Press E or tap the ground-floor door to return to the street";
    } else {
      const nearStairs = isNearStair("up") || isNearStair("down");
      const canGoUp = currentFloor < building.floors.length - 1;
      const canGoDown = currentFloor > 0;
      stairUpButton.hidden = !canGoUp;
      stairDownButton.hidden = !canGoDown;
      if (nearStairs) {
        stairChoice.hidden = false;
        prompt = "Choose Up or Down, or use W/S or the arrow keys";
      } else if (isNearQuizStation() && !sessionProgress.completedFloors.has(floor.id)) {
        prompt = "Press E or tap the station to " + (activeBuildingId === "ada-university" ? "build " : "start ") + floor.title;
      }
    }
    interactPrompt.hidden = !prompt || gameState !== "playing";
    if (prompt) interactPrompt.textContent = prompt;
  }

  function update(delta) {
    if (gameState !== "playing") return;
    if (worldMode === "street") {
      updatePlayer(delta);
      if (worldMode === "street") {
        updateEnemies(delta);
        updateEnemySpawns(delta);
      }
      updateCamera();
    } else if (worldMode === "interior") {
      updateInteriorPlayer(delta);
      cameraX = 0;
    }
    updateWorldStatus();
  }

  function drawBackground() {
    const width = data.canvas.width;
    const height = data.canvas.height;
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, palette.background);
    sky.addColorStop(1, palette.surface);
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    context.save();
    context.globalAlpha = 0.3;
    context.fillStyle = palette.accent;
    for (let index = 0; index < 24; index += 1) {
      const x = ((index * 137 - cameraX * 0.18) % (width + 80) + width + 80) % (width + 80);
      const y = 42 + (index * 47) % 190;
      context.fillRect(Math.round(x), y, 3, 3);
    }
    context.globalAlpha = 0.22;
    context.fillStyle = palette.muted;
    for (let index = 0; index < 12; index += 1) {
      const x = ((index * 213 - cameraX * 0.1) % (width + 160) + width + 160) % (width + 160) - 80;
      const buildingHeight = 90 + (index * 37) % 110;
      context.fillRect(x, data.world.groundY - buildingHeight - 10, 120, buildingHeight);
      context.fillStyle = palette.background;
      for (let row = 0; row < 3; row += 1) {
        context.fillRect(x + 15, data.world.groundY - buildingHeight + 18 + row * 24, 8, 8);
        context.fillRect(x + 48, data.world.groundY - buildingHeight + 18 + row * 24, 8, 8);
        context.fillRect(x + 82, data.world.groundY - buildingHeight + 18 + row * 24, 8, 8);
      }
      context.fillStyle = palette.muted;
    }
    context.restore();
  }

  function drawGround() {
    const startX = Math.floor(cameraX / 42) * 42;
    for (let x = startX; x < cameraX + data.canvas.width + 42; x += 42) {
      context.fillStyle = palette.surface;
      context.fillRect(x, data.world.groundY, 42, data.canvas.height - data.world.groundY);
      context.fillStyle = x % 84 === 0 ? palette.accent : palette.lime;
      context.globalAlpha = 0.7;
      context.fillRect(x, data.world.groundY, 42, 7);
      context.globalAlpha = 1;
      context.strokeStyle = palette.background;
      context.lineWidth = 2;
      context.strokeRect(x, data.world.groundY + 7, 42, data.canvas.height - data.world.groundY - 7);
    }
  }

  function drawDoor(x, floorY, width, height, accent) {
    const top = floorY - height;
    context.fillStyle = accent;
    context.fillRect(x, top, width, height);
    context.fillStyle = palette.background;
    context.fillRect(x + 4, top + 4, width - 8, height - 4);
    context.fillStyle = palette.surface;
    context.fillRect(x + 7, top + 7, width - 14, height - 7);
    context.strokeStyle = accent;
    context.lineWidth = 2;
    context.strokeRect(x + 8, top + 8, width - 16, height - 16);
    context.beginPath();
    context.moveTo(x + 8, top + height * 0.55);
    context.lineTo(x + width - 8, top + height * 0.55);
    context.stroke();
    context.fillStyle = accent;
    context.beginPath();
    context.arc(x + width - 12, top + height * 0.6, 2.5, 0, Math.PI * 2);
    context.fill();
  }

  function drawHouseWindow(x, y, accent) {
    context.fillStyle = palette.background;
    context.fillRect(x, y, 50, 29);
    context.fillStyle = accent;
    context.globalAlpha = 0.62;
    context.fillRect(x + 4, y + 4, 42, 21);
    context.globalAlpha = 1;
    context.strokeStyle = palette.text;
    context.lineWidth = 2;
    context.strokeRect(x + 3, y + 3, 44, 23);
    context.beginPath();
    context.moveTo(x + 25, y + 4);
    context.lineTo(x + 25, y + 25);
    context.moveTo(x + 4, y + 14);
    context.lineTo(x + 46, y + 14);
    context.stroke();
  }

  function drawBuildingExterior(house, time, showStepItLogo) {
    const screenX = house.x;
    const groundY = data.world.groundY;
    const floorHeight = (groundY - house.top) / house.floors.length;
    const roofAccent = house.floors[0].accent;
    context.fillStyle = palette.surface;
    context.fillRect(screenX, house.top, house.width, groundY - house.top);
    context.strokeStyle = roofAccent;
    context.lineWidth = 4;
    context.strokeRect(screenX, house.top, house.width, groundY - house.top);

    house.floors.forEach(function (floor, index) {
      const rowTop = house.top + (house.floors.length - 1 - index) * floorHeight;
      const isComplete = sessionProgress.completedFloors.has(floor.id);
      context.fillStyle = floor.wall;
      context.fillRect(screenX + 4, rowTop + 3, house.width - 8, floorHeight - 3);
      context.strokeStyle = floor.accent;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(screenX + 4, rowTop + floorHeight);
      context.lineTo(screenX + house.width - 4, rowTop + floorHeight);
      context.stroke();
      context.fillStyle = isComplete ? floor.accent : palette.text;
      context.font = "700 10px 'JetBrains Mono', monospace";
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillText(floor.label, screenX + 20, rowTop + floorHeight / 2, 150);

      [190, 278, 366, 454].forEach(function (offset) {
        const windowX = screenX + offset;
        const overlapsDoor = index === 0
          && windowX < house.door.x + house.door.width
          && windowX + 50 > house.door.x;
        if (offset + 50 < house.width && !overlapsDoor) {
          drawHouseWindow(windowX, rowTop + floorHeight / 2 - 14, floor.accent);
        }
      });
      if (isComplete) {
        context.fillStyle = floor.accent;
        context.font = "700 16px 'JetBrains Mono', monospace";
        context.textAlign = "right";
        context.fillText("✓", screenX + house.width - 18, rowTop + floorHeight / 2);
      }
    });

    context.fillStyle = roofAccent;
    context.beginPath();
    context.moveTo(screenX - 24, house.top + 1);
    context.lineTo(screenX + house.width / 2, house.top - 54);
    context.lineTo(screenX + house.width + 24, house.top + 1);
    context.closePath();
    context.fill();
    context.strokeStyle = palette.text;
    context.lineWidth = 3;
    context.stroke();
    context.fillStyle = palette.background;
    context.fillRect(screenX + house.width / 2 - 86, house.top - 25, 172, 23);
    context.strokeStyle = palette.text;
    context.lineWidth = 1;
    context.strokeRect(screenX + house.width / 2 - 86, house.top - 25, 172, 23);
    if (showStepItLogo && logoLoaded) {
      context.drawImage(stepItLogo, screenX + house.width / 2 - 76, house.top - 22, 152, 17);
    } else {
      context.fillStyle = palette.text;
      context.font = "700 11px 'JetBrains Mono', monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(house.name, screenX + house.width / 2, house.top - 13, 162);
    }

    const door = house.door;
    drawDoor(door.x, door.y + door.height, door.width, door.height, palette.lime);
    context.fillStyle = palette.lime;
    context.font = "700 9px 'JetBrains Mono', monospace";
    context.textAlign = "center";
    context.fillText("ENTER", door.x + door.width / 2, door.y - 6 + Math.sin(time / 320) * 2);
  }

  function drawStepItHouse(time) {
    drawBuildingExterior(data.stepItHouse, time, true);
  }

  function drawAdaUniversity(time) {
    drawBuildingExterior(data.adaUniversity, time, false);
  }

  function drawInteriorStair(x, lowerFloorY, accent) {
    const opacity = context.globalAlpha;
    context.fillStyle = accent;
    for (let step = 0; step < 7; step += 1) {
      const stepHeight = 9;
      const stepWidth = 9;
      context.fillRect(x + step * stepWidth, lowerFloorY - (step + 1) * stepHeight, stepWidth + 1, stepHeight);
    }
    context.fillStyle = palette.text;
    context.globalAlpha = opacity * 0.55;
    context.fillRect(x, lowerFloorY - 3, 72, 2);
    context.globalAlpha = opacity;
  }

  function drawFloorLabel(label, x, y, maxWidth) {
    const words = label.split(" ");
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const candidate = line ? line + " " + word : word;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    });
    if (line) lines.push(line);
    lines.slice(0, 2).forEach(function (labelLine, index) {
      context.fillText(labelLine, x, y + index * 12, maxWidth);
    });
  }

  function drawProjectPhoto(floor, roomTop) {
    const image = projectImages.get(floor.id);
    if (!image || !image.complete || !image.naturalWidth) return;
    const frame = { x: 640, y: roomTop + 7, width: 90, height: 50 };
    const inner = { x: frame.x + 4, y: frame.y + 4, width: frame.width - 8, height: frame.height - 8 };
    const scale = Math.min(inner.width / image.naturalWidth, inner.height / image.naturalHeight);
    const imageWidth = image.naturalWidth * scale;
    const imageHeight = image.naturalHeight * scale;
    context.fillStyle = palette.surface;
    context.fillRect(frame.x, frame.y, frame.width, frame.height);
    context.fillStyle = palette.background;
    context.fillRect(inner.x, inner.y, inner.width, inner.height);
    context.drawImage(image, inner.x + (inner.width - imageWidth) / 2, inner.y + (inner.height - imageHeight) / 2, imageWidth, imageHeight);
    context.strokeStyle = floor.accent;
    context.lineWidth = 2;
    context.strokeRect(frame.x, frame.y, frame.width, frame.height);
  }

  function drawInterior(time) {
    const house = getActiveBuilding();
    const interior = house.interior;
    const floor = getCurrentFloor();
    const currentFloorIndex = getCurrentFloorIndex();
    const visitedFloors = sessionProgress.visitedFloors[activeBuildingId];
    context.fillStyle = palette.background;
    context.fillRect(0, 0, data.canvas.width, data.canvas.height);

    house.floors.forEach(function (buildingFloor, index) {
      if (!visitedFloors.has(index)) return;
      const floorY = getInteriorFloorY(index);
      const isCurrent = index === currentFloorIndex;
      const roomTop = floorY - interior.floorGap;
      context.save();
      context.globalAlpha = isCurrent ? 1 : 0.24;
      context.fillStyle = buildingFloor.wall;
      context.fillRect(interior.left + 5, roomTop + 4, interior.right - interior.left - 10, interior.floorGap - 5);
      context.fillStyle = buildingFloor.accent;
      context.fillRect(interior.left + 7, floorY - 5, interior.right - interior.left - 14, 5);
      context.fillStyle = palette.text;
      context.font = "700 10px 'JetBrains Mono', monospace";
      context.textAlign = "left";
      context.textBaseline = "top";
      drawFloorLabel(buildingFloor.label, interior.left + 80, roomTop + 10, 130);
      context.fillStyle = buildingFloor.accent;
      context.font = "700 9px 'JetBrains Mono', monospace";
      context.textAlign = "right";
      context.fillText(sessionProgress.completedFloors.has(buildingFloor.id) ? "COMPLETE" : "FLOOR " + (index + 1), interior.right - 24, roomTop + 12);

      [650, 720, 790].forEach(function (windowX) {
        context.fillStyle = palette.background;
        context.fillRect(windowX, roomTop + 30, 42, 24);
        context.fillStyle = buildingFloor.accent;
        context.globalAlpha *= 0.35;
        context.fillRect(windowX + 4, roomTop + 34, 34, 16);
        context.globalAlpha = isCurrent ? 1 : 0.24;
        context.strokeStyle = buildingFloor.accent;
        context.lineWidth = 1;
        context.strokeRect(windowX, roomTop + 30, 42, 24);
      });
      drawProjectPhoto(buildingFloor, roomTop);

      const station = interior.quizStation;
      context.fillStyle = buildingFloor.accent;
      context.fillRect(station.x + 14, floorY - 33, station.width - 28, 20);
      context.fillStyle = palette.background;
      context.fillRect(station.x + 18, floorY - 29, station.width - 36, 12);
      context.fillStyle = palette.text;
      context.fillRect(station.x + station.width / 2 - 2, floorY - 13, 4, 7);
      context.fillRect(station.x + 12, floorY - 6, station.width - 24, 3);
      if (buildingFloor.id === "circuits-project") {
        buildingFloor.quiz.forEach(function (gateQuestion, gateIndex) {
          const lampX = station.x + 20 + gateIndex * 15;
          context.beginPath();
          context.arc(lampX, floorY - 49, 5, 0, Math.PI * 2);
          context.fillStyle = collectedItems.has(gateQuestion.item) ? palette.lime : palette.background;
          context.fill();
          context.strokeStyle = buildingFloor.accent;
          context.lineWidth = 1;
          context.stroke();
        });
      }

      if (index === 0) {
        const groundDoor = interior.groundDoor;
        drawDoor(groundDoor.x, floorY, groundDoor.width, groundDoor.height, palette.lime);
      }
      if (index < house.floors.length - 1 && (isCurrent || visitedFloors.has(index + 1))) {
        drawInteriorStair(interior.upStair.x, floorY, buildingFloor.accent);
      }
      if (index > 0 && (isCurrent || visitedFloors.has(index - 1))) {
        drawInteriorStair(interior.downStair.x, floorY, house.floors[index - 1].accent);
      }
      context.restore();
    });

    context.fillStyle = palette.text;
    context.font = "700 10px 'JetBrains Mono', monospace";
    context.textAlign = "left";
    context.fillText(house.name + " / " + floor.label + " FLOOR", 20, 25);
    context.fillStyle = palette.muted;
    context.textAlign = "right";
    context.fillText("E: DOOR OR STATION / STAIRS: W S OR ARROWS", data.canvas.width - 20, 25);
    context.fillStyle = floor.accent;
    context.font = "700 9px 'JetBrains Mono', monospace";
    context.textAlign = "center";
    context.fillText(activeBuildingId === "ada-university" ? "BUILD" : "QUIZ", interior.quizStation.x + interior.quizStation.width / 2, getInteriorFloorY(currentFloorIndex) - 40 + Math.sin(time / 320) * 2);
    drawPlayer(time);
  }

  function drawEnemyHealth(enemy, x, y) {
    context.fillStyle = palette.background;
    context.fillRect(x - 11, y, 22, 5);
    for (let index = 0; index < 2; index += 1) {
      context.fillStyle = index < enemy.hp ? palette.lime : palette.muted;
      context.fillRect(x - 9 + index * 11, y + 1, 8, 3);
    }
  }

  function drawEnemy(enemy, time) {
    if (!enemy.alive) return;
    const x = Math.round(enemy.x);
    const groundY = data.world.groundY;
    const flash = enemy.hitFor > 0;
    if (enemy.type === "glitch-creeper") {
      if (enemy.exploded) {
        context.save();
        context.globalAlpha = Math.max(0, enemy.explosionFor / 0.45);
        context.fillStyle = palette.lime;
        context.beginPath();
        context.arc(x, groundY - 24, 110 * (1 - enemy.explosionFor / 0.45), 0, Math.PI * 2);
        context.fill();
        context.fillStyle = palette.text;
        for (let index = 0; index < 8; index += 1) {
          const angle = index * Math.PI / 4;
          context.fillRect(x + Math.cos(angle) * 54, groundY - 24 + Math.sin(angle) * 54, 8, 8);
        }
        context.restore();
        return;
      }
      const bodyColor = flash ? palette.text : enemy.fuse !== null && Math.floor(time / 90) % 2 ? "#c7f35f" : "#43ad59";
      context.fillStyle = bodyColor;
      context.fillRect(x - 15, groundY - 50, 30, 46);
      context.fillRect(x - 19, groundY - 43, 8, 28);
      context.fillRect(x + 11, groundY - 43, 8, 28);
      context.fillStyle = flash ? palette.text : "#b9ef6b";
      context.fillRect(x - 9, groundY - 41, 6, 6);
      context.fillRect(x + 3, groundY - 41, 6, 6);
      context.fillRect(x - 5, groundY - 29, 10, 6);
      context.fillStyle = flash ? palette.text : "#24753f";
      context.fillRect(x - 12, groundY - 8, 9, 8);
      context.fillRect(x + 3, groundY - 8, 9, 8);
      drawEnemyHealth(enemy, x, groundY - 64);
      return;
    }
    if (enemy.type === "bug-zombie") {
      context.fillStyle = flash ? palette.text : "#8074bd";
      context.fillRect(x - 12, groundY - 51, 24, 20);
      context.fillStyle = flash ? palette.text : "#5e518f";
      context.fillRect(x - 15, groundY - 31, 30, 27);
      context.fillStyle = palette.text;
      context.fillRect(x - 9, groundY - 46, 5, 5);
      context.fillRect(x + 4, groundY - 46, 5, 5);
      context.fillStyle = palette.background;
      context.fillRect(x - 7, groundY - 35, 14, 4);
      context.fillStyle = flash ? palette.text : palette.accent;
      context.fillRect(x - 21, groundY - 28, 7, 24);
      context.fillRect(x + 14, groundY - 28, 7, 24);
      context.fillRect(x - 10, groundY - 8, 8, 8);
      context.fillRect(x + 2, groundY - 8, 8, 8);
      drawEnemyHealth(enemy, x, groundY - 64);
      return;
    }
    const wingLift = Math.round(Math.sin(time / 170 + enemy.phase) * 4);
    const flyY = Math.round(enemy.y);
    context.fillStyle = flash ? palette.text : palette.muted;
    context.fillRect(x - 13, flyY - 8 - wingLift, 9, 5);
    context.fillRect(x + 4, flyY - 8 + wingLift, 9, 5);
    context.fillStyle = flash ? palette.text : palette.accent;
    context.fillRect(x - 7, flyY - 4, 14, 10);
    context.fillRect(x - 3, flyY + 5, 3, 5);
    context.fillRect(x + 3, flyY + 5, 3, 5);
    context.fillStyle = palette.text;
    context.fillRect(x - 4, flyY - 2, 3, 3);
    context.fillRect(x + 2, flyY - 2, 3, 3);
    drawEnemyHealth(enemy, x, flyY - 18);
  }

  function drawPlayer(time) {
    if (player.invulnerableFor > 0 && Math.floor(time / 90) % 2) return;
    const x = Math.round(player.x);
    const walking = player.grounded && Math.abs(player.vx) > 15;
    const stride = walking ? Math.sin(time / 75) * 4 : 0;
    const bob = walking ? Math.abs(Math.sin(time / 75)) * 2 : 0;
    const y = Math.round(player.y + bob);
    context.fillStyle = "#d5c7ff";
    context.fillRect(x + 5, y + 1, 24, 19);
    context.fillStyle = palette.accent;
    context.fillRect(x + 2, y + 18, 30, 23);
    context.fillStyle = palette.surface;
    context.fillRect(x + (player.facing === 1 ? 21 : 8), y + 8, 4, 4);
    context.fillStyle = palette.text;
    context.fillRect(x + 11, y + 9, 3, 3);
    context.fillRect(x + 21, y + 9, 3, 3);
    context.fillRect(x + 5 + stride, y + 39 + Math.max(0, -stride), 9, 9);
    context.fillRect(x + 21 - stride, y + 39 + Math.max(0, stride), 9, 9);
    context.fillStyle = palette.lime;
    context.fillRect(x + (player.facing === 1 ? 2 : 25), y + 23, 7, 4);
    if (player.attackFor > 0) {
      context.save();
      context.translate(x + (player.facing === 1 ? 30 : 3), y + 27);
      context.scale(player.facing, 1);
      context.fillStyle = palette.lime;
      context.fillRect(0, -4, 35, 7);
      context.fillStyle = palette.text;
      context.fillRect(28, -8, 18, 5);
      context.fillStyle = palette.accent;
      context.fillRect(0, -6, 7, 11);
      context.restore();
    }
  }

  function drawFinishArea() {
    const area = data.finishArea;
    context.fillStyle = palette.surface;
    context.fillRect(area.x, data.world.groundY - 172, area.width, 172);
    context.strokeStyle = palette.lime;
    context.lineWidth = 5;
    context.strokeRect(area.x, data.world.groundY - 172, area.width, 172);
    context.fillStyle = palette.accent;
    context.fillRect(area.x + 36, data.world.groundY - 148, area.width - 72, 8);
    context.fillStyle = palette.text;
    context.font = "700 22px 'JetBrains Mono', monospace";
    context.textAlign = "center";
    context.fillText("FINISH", area.x + area.width / 2, data.world.groundY - 106);
    context.fillStyle = palette.muted;
    context.font = "12px 'JetBrains Mono', monospace";
    context.fillText("ADA UNIVERSITY / RESUME COMPLETE", area.x + area.width / 2, data.world.groundY - 76);
    context.fillStyle = palette.lime;
    for (let index = 0; index < 5; index += 1) {
      context.fillRect(area.x + 52 + index * 44, data.world.groundY - 42 - (index % 2) * 12, 12, 12);
    }
  }

  function drawConstructionBarrier() {
    const barrier = data.constructionBarrier;
    const groundY = data.world.groundY;
    const x = barrier.x;
    const width = barrier.width;
    const panelY = groundY - barrier.height;
    context.fillStyle = palette.surface;
    context.fillRect(x, panelY, width, 46);
    context.strokeStyle = palette.accent;
    context.lineWidth = 3;
    context.strokeRect(x, panelY, width, 46);
    context.fillStyle = palette.text;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 12px 'JetBrains Mono', monospace";
    context.fillText("CLOSED", x + width / 2, panelY + 13);
    context.fillStyle = palette.muted;
    context.font = "700 7px 'JetBrains Mono', monospace";
    context.fillText("UNDER CONSTRUCTION", x + width / 2, panelY + 32);

    [x + 20, x + width - 20].forEach(function (centerX) {
      context.fillStyle = palette.lime;
      context.beginPath();
      context.moveTo(centerX, panelY + 52);
      context.lineTo(centerX - 15, panelY + 78);
      context.lineTo(centerX + 15, panelY + 78);
      context.closePath();
      context.fill();
      context.fillStyle = palette.background;
      context.beginPath();
      context.moveTo(centerX, panelY + 59);
      context.lineTo(centerX - 9, panelY + 75);
      context.lineTo(centerX + 9, panelY + 75);
      context.closePath();
      context.fill();
      context.fillStyle = palette.text;
      context.font = "700 12px 'JetBrains Mono', monospace";
      context.fillText("!", centerX, panelY + 71);
    });

    const postTop = groundY - 78;
    [x + 12, x + width - 22].forEach(function (postX) {
      context.fillStyle = palette.accent;
      context.fillRect(postX, postTop, 10, groundY - postTop);
      context.fillStyle = palette.surface;
      context.fillRect(postX - 5, groundY - 8, 20, 8);
    });
    const tapeX = x + 8;
    const tapeY = groundY - 59;
    const tapeWidth = width - 16;
    context.fillStyle = palette.lime;
    context.fillRect(tapeX, tapeY, tapeWidth, 23);
    context.save();
    context.beginPath();
    context.rect(tapeX, tapeY, tapeWidth, 23);
    context.clip();
    context.fillStyle = palette.background;
    for (let stripeX = tapeX - 14; stripeX < tapeX + tapeWidth; stripeX += 30) {
      context.beginPath();
      context.moveTo(stripeX, tapeY + 23);
      context.lineTo(stripeX + 14, tapeY + 23);
      context.lineTo(stripeX + 30, tapeY);
      context.lineTo(stripeX + 16, tapeY);
      context.closePath();
      context.fill();
    }
    context.restore();
    context.strokeStyle = palette.text;
    context.lineWidth = 2;
    context.strokeRect(tapeX, tapeY, tapeWidth, 23);
  }

  function drawWorld(time) {
    if (!context) return;
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, data.canvas.width, data.canvas.height);
    if (worldMode === "interior") {
      drawInterior(time);
      return;
    }
    drawBackground();
    context.save();
    context.translate(-cameraX, 0);
    drawGround();
    drawStepItHouse(time);
    drawAdaUniversity(time);
    if (worldMode === "finish") drawFinishArea();
    if (worldMode === "street") {
      enemies.forEach(function (enemy) { drawEnemy(enemy, time); });
      drawConstructionBarrier();
    }
    drawPlayer(time);
    context.restore();
    context.fillStyle = palette.text;
    context.font = "10px 'JetBrains Mono', monospace";
    context.textAlign = "left";
    context.fillText(worldMode === "finish" ? "ADA UNIVERSITY / RESUME COMPLETE" : "STEP IT ACADEMY  →  ADA UNIVERSITY", 20, 25);
  }

  function handleCanvasClick(event) {
    if (gameState !== "playing") return;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * data.canvas.width / bounds.width;
    const y = (event.clientY - bounds.top) * data.canvas.height / bounds.height;
    if (worldMode === "street") {
      const worldX = x + cameraX;
      const building = getBuildings().find(function (candidate) {
        const door = candidate.door;
        return worldX >= door.x && worldX <= door.x + door.width && y >= door.y && y <= door.y + door.height;
      });
      if (building) {
        enterBuilding(building);
        return;
      }
      attack();
      return;
    }
    if (worldMode !== "interior") return;

    const building = getActiveBuilding();
    const interior = building.interior;
    const currentFloor = getCurrentFloorIndex();
    const floorY = getInteriorFloorY(currentFloor);
    const groundDoor = interior.groundDoor;
    if (currentFloor === 0 && x >= groundDoor.x && x <= groundDoor.x + groundDoor.width
      && y >= floorY - groundDoor.height && y <= floorY) {
      exitBuilding();
      return;
    }
    if (currentFloor < building.floors.length - 1
      && x >= interior.upStair.x && x <= interior.upStair.x + interior.upStair.width
      && y >= floorY - interior.floorGap && y <= floorY) {
      player.x = interior.upStair.x + interior.upStair.width / 2 - data.player.width / 2;
      player.y = floorY - data.player.height;
      player.vy = 0;
      player.grounded = true;
      interact();
      canvas.focus();
      return;
    }
    if (currentFloor > 0
      && x >= interior.downStair.x && x <= interior.downStair.x + interior.downStair.width
      && y >= floorY - interior.floorGap && y <= floorY) {
      player.x = interior.downStair.x + interior.downStair.width / 2 - data.player.width / 2;
      player.y = floorY - data.player.height;
      player.vy = 0;
      player.grounded = true;
      interact();
      canvas.focus();
      return;
    }
    const station = interior.quizStation;
    if (x >= station.x && x <= station.x + station.width && y >= floorY - 40 && y <= floorY) {
      player.x = station.x + station.width / 2 - data.player.width / 2;
      interact();
      return;
    }
    attack();
  }

  function frame(time) {
    const delta = lastFrame ? Math.min((time - lastFrame) / 1000, 0.04) : 0;
    lastFrame = time;
    update(delta);
    drawWorld(time);
    window.requestAnimationFrame(frame);
  }

  function clearKeys() {
    keys.clear();
  }

  document.getElementById("start-game").addEventListener("click", startGame);
  document.getElementById("skip-from-start").addEventListener("click", skipGame);
  document.getElementById("resume-game").addEventListener("click", resumeGame);
  document.getElementById("restart-paused").addEventListener("click", resetGame);
  document.getElementById("skip-paused").addEventListener("click", skipGame);
  document.getElementById("restart-game-over").addEventListener("click", resetGame);
  document.getElementById("skip-game-over").addEventListener("click", skipGame);
  stairUpButton.addEventListener("click", function () { useStairs("up"); });
  stairDownButton.addEventListener("click", function () { useStairs("down"); });
  floorMenuToggle.addEventListener("click", function () {
    floorMenuExpanded = !floorMenuExpanded;
    syncFloorMenuViewport(false);
  });
  window.addEventListener("resize", function () { syncFloorMenuViewport(false); });
  quizNext.addEventListener("click", advanceQuiz);

  document.addEventListener("keydown", function (event) {
    const target = event.target;
    if (target.matches("input, textarea, select, button, [contenteditable='true']") && event.code !== "Escape") return;
    if (event.code === "Escape") {
      event.preventDefault();
      if (gameState === "paused") resumeGame();
      else openPauseMenu();
      return;
    }
    if (gameState !== "playing") return;
    const nearAnyStair = worldMode === "interior" && (isNearStair("up") || isNearStair("down"));
    if (nearAnyStair && ["ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(event.code)) {
      event.preventDefault();
      if (event.code === "ArrowUp" || event.code === "KeyW") useStairs("up");
      if (event.code === "ArrowDown" || event.code === "KeyS") useStairs("down");
      return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW"].includes(event.code)) {
      event.preventDefault();
      if (event.code === "ArrowLeft" || event.code === "KeyA") keys.add("arrowleft");
      if (event.code === "ArrowRight" || event.code === "KeyD") keys.add("arrowright");
      if ((event.code === "ArrowUp" || event.code === "KeyW") && !event.repeat) jump();
    }
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) attack();
    }
    if (event.code === "KeyE" || event.code === "Enter") {
      event.preventDefault();
      interact();
    }
  });

  document.addEventListener("keyup", function (event) {
    if (event.code === "ArrowLeft" || event.code === "KeyA") keys.delete("arrowleft");
    if (event.code === "ArrowRight" || event.code === "KeyD") keys.delete("arrowright");
  });

  canvas.addEventListener("click", handleCanvasClick);
  window.addEventListener("blur", clearKeys);

  document.querySelectorAll("[data-game-action]").forEach(function (button) {
    const action = button.dataset.gameAction;
    if (action === "left" || action === "right") {
      button.addEventListener("pointerdown", function (event) {
        event.preventDefault();
        keys.add(action === "left" ? "arrowleft" : "arrowright");
        button.setPointerCapture(event.pointerId);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (eventName) {
        button.addEventListener(eventName, function () {
          keys.delete(action === "left" ? "arrowleft" : "arrowright");
        });
      });
    }
    button.addEventListener("click", function () {
      if (action === "jump") jump();
      if (action === "attack") attack();
      if (action === "interact") interact();
    });
  });

  updateLives();
  updateCollectedItems();
  if (!context) {
    setStatus("Canvas is unavailable. Use Skip the game to view the text resume.");
  }
  window.requestAnimationFrame(frame);
})();
