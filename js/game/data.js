window.gameData = {
  canvas: { width: 1100, height: 570 },
  world: { width: 3000, groundY: 478 },
  player: { width: 34, height: 48, speed: 250, jumpSpeed: 510, gravity: 1500, maxLives: 3 },
  stepItHouse: {
    id: "step-it",
    name: "STEP IT ACADEMY",
    x: 520,
    width: 500,
    top: 76,
    door: { x: 945, y: 430, width: 48, height: 48 },
    interior: {
      left: 165,
      right: 935,
      top: 92,
      bottom: 478,
      floorGap: 64,
      groundDoor: { x: 174, width: 48, height: 48 },
      downStair: { x: 390, width: 72 },
      upStair: { x: 816, width: 68 },
      quizStation: { x: 510, width: 82 }
    },
    floors: [
      {
        id: "programming",
        zoneId: "step-it",
        label: "PROGRAMMING",
        title: "Programming",
        wall: "#211936",
        accent: "#a78bfa",
        quiz: [
          { question: "Which course in my Step IT programming list uses visual blocks?", options: ["Scratch", "SketchUp", "Photoshop"], answer: "Scratch", item: "Scratch" },
          { question: "Which course focused on app development with Python?", options: ["Python app development", "Game Design", "Arduino"], answer: "Python app development", item: "Python app development" },
          { question: "Which course title appears in my programming list?", options: ["IT Start", "Video Lab", "LEGO Basic"], answer: "IT Start", item: "IT Start" }
        ]
      },
      {
        id: "robotics",
        zoneId: "step-it",
        label: "ROBOTICS + ELECTRONICS",
        title: "Robotics and electronics",
        wall: "#132a31",
        accent: "#38bdf8",
        quiz: [
          { question: "Which electronics platform is in my course list?", options: ["Arduino", "Photoshop", "WordPress websites"], answer: "Arduino", item: "Arduino" },
          { question: "Which small programmable board did I study?", options: ["BBC micro:bit", "Scratch", "SketchUp"], answer: "BBC micro:bit", item: "BBC micro:bit" },
          { question: "Which course title belongs to robotics and electronics?", options: ["Robot Construction", "Visual Effects", "Game Design"], answer: "Robot Construction", item: "Robot Construction" }
        ]
      },
      {
        id: "games",
        zoneId: "step-it",
        label: "GAMES",
        title: "Games",
        wall: "#302017",
        accent: "#fb923c",
        quiz: [
          { question: "Which game course did I study?", options: ["Game Design", "Digital Art", "Web Design Junior"], answer: "Game Design", item: "Game Design" },
          { question: "Which development levels were part of my studies?", options: ["Junior and Senior", "Beginner and Expert", "Level One and Two"], answer: "Junior and Senior", item: "Game Development (Junior and Senior)" },
          { question: "Which course group does Game Development belong to?", options: ["Games", "3D", "Web"], answer: "Games", item: "Game Development" }
        ]
      },
      {
        id: "3d",
        zoneId: "step-it",
        label: "3D",
        title: "3D",
        wall: "#20283c",
        accent: "#60a5fa",
        quiz: [
          { question: "Which 3D course covered modeling a world?", options: ["3D World Modeling", "Video Lab", "IT Start"], answer: "3D World Modeling", item: "3D World Modeling" },
          { question: "Which 3D course focused on sculpting?", options: ["3D Sculpting", "Robot Construction", "Wix & Canva"], answer: "3D Sculpting", item: "3D Sculpting" },
          { question: "Which 3D tool is in my course list?", options: ["SketchUp", "Arduino", "GIMP"], answer: "SketchUp", item: "SketchUp" }
        ]
      },
      {
        id: "design-media",
        zoneId: "step-it",
        label: "DESIGN + MEDIA",
        title: "Design and media",
        wall: "#30202b",
        accent: "#f472b6",
        quiz: [
          { question: "Which course included Photography and YouTube?", options: ["Photography & YouTube", "Python app development", "3D Sculpting"], answer: "Photography & YouTube", item: "Photography & YouTube" },
          { question: "Which course title is part of my media studies?", options: ["Video Lab", "IT Start", "LEGO Basic"], answer: "Video Lab", item: "Video Lab" },
          { question: "Which image editor did I study?", options: ["GIMP", "Arduino", "Scratch"], answer: "GIMP", item: "GIMP" }
        ]
      },
      {
        id: "web",
        zoneId: "step-it",
        label: "WEB",
        title: "Web",
        wall: "#172d25",
        accent: "#a3e635",
        quiz: [
          { question: "Which web course included Wix and Canva?", options: ["Wix & Canva", "Game Design", "Robot Construction"], answer: "Wix & Canva", item: "Wix & Canva" },
          { question: "Which junior course did I take for web design?", options: ["Web Design Junior", "Game Development", "3D World Modeling"], answer: "Web Design Junior", item: "Web Design Junior" },
          { question: "Which type of websites did I study how to build?", options: ["WordPress websites", "Bug Arena websites", "Arduino websites"], answer: "WordPress websites", item: "WordPress websites" }
        ]
      }
    ]
  },
  adaUniversity: {
    id: "ada-university",
    name: "ADA UNIVERSITY",
    x: 1570,
    width: 580,
    top: 118,
    door: { x: 2070, y: 430, width: 48, height: 48 },
    interior: {
      left: 165,
      right: 935,
      top: 92,
      bottom: 478,
      floorGap: 86,
      groundDoor: { x: 174, width: 48, height: 48 },
      downStair: { x: 390, width: 72 },
      upStair: { x: 816, width: 68 },
      quizStation: { x: 510, width: 82 }
    },
    floors: [
      {
        id: "circuits-project",
        zoneId: "circuits",
        label: "CIRCUITS",
        title: "Circuits",
        wall: "#18283a",
        accent: "#38bdf8",
        image: "assets/images/Circuits.jpg",
        quiz: [
          { question: "Build slot 1: Which gate outputs 1 when either input is 1?", options: ["OR", "AND", "NOT", "XOR"], answer: "OR", item: "OR gate" },
          { question: "Build slot 2: Which gate outputs 1 only when both inputs are 1?", options: ["OR", "AND", "NOT", "XOR"], answer: "AND", item: "AND gate" },
          { question: "Build slot 3: Which gate flips a single input of 0 to 1?", options: ["OR", "AND", "NOT", "XOR"], answer: "NOT", item: "NOT gate" },
          { question: "Build slot 4: Which gate outputs 0 when both inputs are equal?", options: ["OR", "AND", "NOT", "XOR"], answer: "XOR", item: "XOR gate" }
        ]
      },
      {
        id: "hour-of-ai-project",
        zoneId: "hour-of-ai",
        label: "HOUR OF AI",
        title: "Hour of AI",
        wall: "#25311d",
        accent: "#a3e635",
        quiz: [
          { question: "Program slot 1: What should the Bug Arena program do first?", options: ["Start", "Move right", "Turn left"], answer: "Start", item: "Program start block" },
          { question: "Program slot 2: The goal is to the right. Which block moves the bug closer?", options: ["Move right", "Move left", "Stop"], answer: "Move right", item: "Move right block" },
          { question: "Program slot 3: The bug is still left of the goal. Which block comes next?", options: ["Move right", "Turn around", "Stop"], answer: "Move right", item: "Second move-right block" },
          { question: "Program slot 4: The bug reached its goal. Which block finishes the path?", options: ["Finish", "Move left", "Start again"], answer: "Finish", item: "Finish block" }
        ]
      },
      {
        id: "lego-ev3-project",
        zoneId: "robotics",
        label: "LEGO EV3 LINE FOLLOWER",
        title: "LEGO EV3 Line Follower",
        wall: "#30231a",
        accent: "#fb923c",
        image: "assets/images/legoev3.jpg",
        quiz: [
          { question: "Robot command 1: What should the robot do to begin following the line?", options: ["Start motors", "Stop motors", "Turn around"], answer: "Start motors", item: "Start motors command" },
          { question: "Robot command 2: To follow a straight section, choose the movement block.", options: ["Move forward", "Reverse", "Wait forever"], answer: "Move forward", item: "Move forward command" },
          { question: "Robot command 3: What should the robot use to stay on the line?", options: ["Line sensor", "Camera flash", "Sound output"], answer: "Line sensor", item: "Line sensor command" },
          { question: "Robot command 4: What should happen when the line ends?", options: ["Stop motors", "Move forward", "Start again"], answer: "Stop motors", item: "Stop motors command" }
        ]
      },
      {
        id: "website-project",
        zoneId: "website",
        label: "MY WEBSITE",
        title: "My Website",
        wall: "#2c1d35",
        accent: "#f472b6",
        quiz: [
          { question: "Page block 1: Which block gives the page its content and structure?", options: ["HTML", "CSS", "JavaScript"], answer: "HTML", item: "HTML block" },
          { question: "Page block 2: Which block controls the page's appearance?", options: ["HTML", "CSS", "JavaScript"], answer: "CSS", item: "CSS block" },
          { question: "Page block 3: Which block adds interactions to the page?", options: ["HTML", "CSS", "JavaScript"], answer: "JavaScript", item: "JavaScript block" }
        ]
      }
    ]
  },
  finishArea: { x: 2580, width: 300 },
  constructionBarrier: { x: 2460, width: 180, height: 160 },
  enemySpawning: {
    types: ["glitch-creeper", "bug-zombie", "fly"],
    maxAlive: 5,
    firstDelay: { min: 1.6, max: 2.8 },
    cooldown: { min: 2.1, max: 3.8 },
    minPlayerDistance: 220,
    startPosition: 68,
    minStartDistance: 300,
    zones: [
      { start: 0, end: 520 },
      { start: 1020, end: 1570 },
      { start: 2150, end: 2440 }
    ]
  }
};
