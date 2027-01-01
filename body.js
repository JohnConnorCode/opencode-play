/* A local illustrated body, native controls, and one cancelable voice. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const parts = {
    brain: {
      name: "Brain",
      system: "nervous",
      family: "Nervous system",
      icon: "⚡",
      color: "#b99ae8",
      fact: "Your brain helps you think and remember. It sends messages that tell your body to move.",
      detail:
        "The brain, spinal cord, and nerves work together. Nerve cells carry signals between your brain and the rest of your body.",
      notice:
        "Notice: when you decide to wave, your brain sends a message to the muscles in your arm.",
      source:
        "https://www.ninds.nih.gov/health-information/public-education/brain-basics",
      experiment: "message",
      question: "Which part sends messages that help you think and move?",
      hint: "Look for the message center inside the head.",
    },
    lungs: {
      extraSource: "https://www.nhlbi.nih.gov/health/lungs/respiratory-system",
      name: "Lungs",
      system: "breathing",
      family: "Respiratory system",
      icon: "◌",
      color: "#55bccc",
      fact: "Your lungs take oxygen from the air into your blood. They help you breathe out, too.",
      detail:
        "Your right lung has three sections called lobes; your slightly smaller left lung has two. Airways branch into smaller tubes, ending in tiny air sacs called alveoli. Here, oxygen enters blood and carbon dioxide leaves it. The diaphragm underneath helps move air in and out.",
      notice:
        "Notice: the lungs grow larger as the diaphragm moves down in this breathing model.",
      source: "https://www.nhlbi.nih.gov/health/lungs/breathing-benefits",
      experiment: "breath",
      question: "Which parts take oxygen from the air into your blood?",
      hint: "Find the two parts that fill with air in your chest.",
    },
    heart: {
      extraSource: "https://www.nhlbi.nih.gov/health/heart/anatomy",
      name: "Heart",
      system: "circulation",
      family: "Circulatory system",
      icon: "♥",
      color: "#e66d88",
      fact: "Your heart pumps blood around your body. Blood brings oxygen and nutrients where they are needed.",
      detail:
        "Your heart has four chambers. The upper two, called atria, collect blood. The lower two, called ventricles, pump it out. One side sends blood to the lungs; the other sends it around the body. Valves help keep blood moving in the right direction.",
      notice:
        "Notice: the loop visits the heart twice. Blood goes through the heart on its way to the lungs and again on its way to the body.",
      source: "https://www.nhlbi.nih.gov/health/heart/blood-flow",
      experiment: "blood",
      question: "Which part pumps blood around your body?",
      hint: "Look for the pumping muscle between the lungs.",
    },
    stomach: {
      extraSource:
        "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/stomach",
      name: "Stomach",
      system: "digestion",
      family: "Digestive system",
      icon: "◒",
      color: "#df995c",
      fact: "Your stomach squeezes and mixes the food you eat with digestive juices.",
      detail:
        "Digestion starts in your mouth. After you swallow, muscles push food down the esophagus into the stomach. The stomach slowly passes the mixture into the small intestine.",
      notice:
        "Notice: food and air follow different paths. Food goes down the esophagus; air goes down the windpipe.",
      source:
        "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",
      experiment: "food",
      question:
        "Which part mixes food with digestive juices after you swallow?",
      hint: "Find the curved pouch below the lungs.",
    },
    intestines: {
      extraSource:
        "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/small-intestine",
      name: "Intestines",
      system: "digestion",
      family: "Digestive system",
      icon: "〰",
      color: "#ce8893",
      fact: "Your intestines take nutrients and water from food. The leftovers become poop.",
      detail:
        "Muscles squeeze food forward through these long tubes. Their folds help a long digestive path fit inside your belly.",
      notice:
        "Notice: the thin, winding tube is the small intestine. The thicker tube around it is the large intestine.",
      source:
        "https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works",
      experiment: "food",
      question:
        "Which parts absorb nutrients and water as food travels through?",
      hint: "Look for the winding tubes in the belly.",
    },
    liver: {
      name: "Liver",
      system: "digestion",
      family: "Digestive system",
      icon: "◆",
      color: "#bb8c49",
      fact: "Your liver makes bile, a liquid that helps you digest fats.",
      detail:
        "Food does not pass through the liver. It is a helper organ for digestion, making bile that travels through small tubes called bile ducts.",
      notice:
        "Notice: the helper route joins the food route in the small intestine.",
      source:
        "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/bile",
      experiment: "bile",
      question: "Which helper organ makes bile to help digest fats?",
      hint: "Find the large helper organ above the intestines.",
    },
    bones: {
      name: "Bones",
      system: "movement",
      family: "Musculoskeletal system",
      icon: "╱",
      color: "#b39d70",
      fact: "Your bones hold you up and protect parts inside you. Joints help your bones move.",
      detail:
        "Your skull protects your brain. Your ribs help protect your heart and lungs. Bones themselves do not bend; moving joints let bones change position.",
      notice:
        "Notice: in the elbow model, the bones stay straight as the joint bends.",
      source:
        "https://www.niams.nih.gov/health-topics/educational-resources/health-lesson-learning-about-joints",
      experiment: "joint",
      question:
        "Which parts form a frame and help protect your brain, heart, and lungs?",
      hint: "Find the hard frame underneath the muscles.",
    },
    muscles: {
      name: "Muscles",
      system: "movement",
      family: "Musculoskeletal system",
      icon: "↗",
      color: "#d76a83",
      fact: "Your muscles pull on your bones to help you move. Try bending your arm!",
      detail:
        "Muscles work with bones and joints. To bend an elbow, one muscle contracts and pulls while another relaxes. To straighten it, their roles change.",
      notice:
        "Notice: the muscle on the front of the upper arm changes shape when the elbow bends.",
      source:
        "https://www.niams.nih.gov/health-topics/educational-resources/health-lesson-learning-about-muscles",
      experiment: "muscle",
      question: "Which parts pull on bones to help you lift an arm?",
      hint: "Look for the parts that contract to move bones.",
    },
  };
  Object.assign(parts, {
    kidneys: {
      name: "Kidneys",
      system: "urinary",
      family: "Urinary system",
      icon: "\u25d1",
      color: "#ad6360",
      fact: "Your kidneys clean waste and extra water out of your blood. They turn it into pee.",
      detail:
        "Two kidneys sit near the back of your belly, below your ribs. Tiny filters keep useful substances in your blood. Waste and extra water travel as urine down two tubes, called ureters, to the bladder.",
      notice:
        "Look behind the other belly organs to find the kidneys. The two narrow tubes lead down to the bladder.",
      source:
        "https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work",
      experiment: "pee",
      question: "Which parts clean waste and extra water out of your blood?",
      hint: "Find the two bean-shaped parts near your back.",
    },
    bladder: {
      name: "Bladder",
      system: "urinary",
      family: "Urinary system",
      icon: "\u25e1",
      color: "#dbaa77",
      fact: "Your bladder holds pee until it is time to go to the toilet.",
      detail:
        "The bladder is a hollow, muscular pouch low in your belly. It stretches as urine arrives from the kidneys. When you pee, muscles help push urine out through a tube called the urethra.",
      notice:
        "The pouch gets bigger as it fills. This animation shows the idea, not a real bladder size or speed.",
      source:
        "https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works",
      experiment: "bladder",
      question: "Which part holds pee until you go to the toilet?",
      hint: "Find the small pouch low in the belly.",
    },
    pancreas: {
      name: "Pancreas",
      system: "digestion",
      family: "Digestive system",
      icon: "\u27b0",
      color: "#d9a076",
      fact: "Your pancreas makes juices that help break down food.",
      detail:
        "The pancreas sits behind the stomach. It makes digestive enzymes and hormones, including insulin. These hormones help your body manage blood sugar.",
      notice:
        "Food passes through the intestine. Digestive juices reach it from the pancreas through a small duct.",
      source:
        "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/pancreas",
      experiment: "enzyme",
      question:
        "Which part behind the stomach makes juices to help break down food?",
      hint: "Look for the long helper behind the stomach.",
    },
    spleen: {
      name: "Spleen",
      system: "circulation",
      family: "Blood & immune systems",
      icon: "\u25c6",
      color: "#a36586",
      fact: "Your spleen helps protect you from germs and removes old blood cells.",
      detail:
        "The spleen sits on the left side of your body, near the stomach and under the ribs. It filters blood, removes old or damaged red blood cells, and helps fight germs.",
      notice:
        "The spleen is a helper for your blood and immune system. Food does not pass through it.",
      source:
        "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/spleen",
      experiment: "filter",
      question:
        "Which helper near the stomach filters blood and helps fight germs?",
      hint: "Find the small purple helper beside the stomach.",
    },
    eyes: {
      name: "Eyes",
      system: "nervous",
      family: "Eyes & nervous system",
      icon: "\u25c9",
      color: "#8bafc9",
      fact: "Your eyes notice light and send messages to your brain. Together, they help you see.",
      detail:
        "Light passes through the cornea, pupil, and lens. The retina at the back of the eye changes light into signals. The optic nerve carries those signals to the brain. The colored iris helps control how much light enters.",
      notice:
        "Follow the light into the eye, then the message toward the brain. Light itself does not travel along the optic nerve.",
      source:
        "https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work",
      experiment: "sight",
      question: "Which parts notice light and help you see?",
      hint: "Find the two parts at the front of your face.",
    },
  });
  const keys = Object.keys(parts),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const visibleParts = new Set(keys.filter((id) => id !== "muscles"));
  function refreshLayers() {
    document.querySelectorAll("[data-visible-part]").forEach((button) => {
      const id = button.dataset.visiblePart,
        shown = visibleParts.has(id);
      button.setAttribute("aria-pressed", String(shown));
      button.setAttribute(
        "aria-label",
        `${parts[id].name}: ${shown ? "shown. Hide" : "hidden. Show"} in the body`,
      );
      button.querySelector(".layer-state").textContent = shown ? "On" : "Off";
    });
    $("experimentAction").disabled = !visibleParts.has(selected);
  }
  const systems = {
    all: ["Inside the body", "heart"],
    nervous: ["Messages & nerves", "brain"],
    breathing: ["Breathing team", "lungs"],
    circulation: ["Blood on the move", "heart"],
    digestion: ["The food journey", "stomach"],
    movement: ["Bones & muscles", "bones"],
    urinary: ["Kidneys & bladder", "kidneys"],
  };
  const heartRooms = [
    {
      id: "FJ2424",
      name: "Right atrium",
      job: "Collect",
      color: 0x7bc8f1,
      caption: "Blood from your body fills this upper room.",
      theta: -0.5,
    },
    {
      id: "FJ2423",
      name: "Right ventricle",
      job: "Pump",
      color: 0x4d9ed7,
      caption: "This lower room pumps blood to your lungs to collect oxygen.",
      theta: 0,
    },
    {
      id: "FJ2425",
      name: "Left atrium",
      job: "Collect",
      color: 0xf3a28f,
      caption: "Blood from your lungs brings oxygen into this upper room.",
      theta: Math.PI,
    },
    {
      id: "FJ2422",
      name: "Left ventricle",
      job: "Pump",
      color: 0xe77478,
      caption: "This strong lower room pumps oxygen-rich blood to your body.",
      theta: 0.65,
    },
  ];
  const experiments = {
    gases: {
      title: "Air meets blood",
      icon: "◌",
      intro: "Visit a tiny air sac and the blood vessels around it.",
      first: "Let air in",
      steps: [
        "Air travels down a tiny tube and fills the air sacs.",
        "Oxygen enters the blood. Carbon dioxide moves into the air sacs at the same time.",
        "Air carries carbon dioxide back out of your lungs.",
      ],
      actions: ["Share oxygen", "Let air out", "Try again"],
    },
    chambers: {
      title: "A drop’s heart journey",
      icon: "♥",
      intro:
        "Two rooms collect blood. Two pump it out. Follow a drop, or pick a room.",
      first: "Follow a drop",
      steps: heartRooms.map((room) => room.caption),
      actions: [
        "Send it to the lungs",
        "Back from the lungs",
        "Pump to the body",
        "Follow again",
      ],
    },
    blood: {
      title: "Follow the blood",
      icon: "♥",
      intro: "Follow one loop through the heart, lungs, and body.",
      first: "Start the loop",
      steps: [
        "Heart → lungs. Blood goes to the lungs to collect oxygen.",
        "Lungs → heart. Oxygen-rich blood returns to the heart.",
        "Heart → body. The heart pumps oxygen-rich blood to the body.",
        "Body → heart. Blood returns, ready for another trip to the lungs.",
      ],
      actions: ["Next stop", "Next stop", "Next stop", "Follow again"],
    },
    breath: {
      title: "See a breath",
      icon: "◌",
      intro: "Watch the lungs and the diaphragm underneath them.",
      first: "Breathe in",
      steps: [
        "Air moves in. The diaphragm moves down and the lungs expand. Oxygen from the air can enter the blood.",
        "Air moves out. The diaphragm relaxes upward and the lungs get smaller. Carbon dioxide leaves with the air.",
      ],
      actions: ["Breathe out", "Breathe in"],
    },
    food: {
      title: "Follow a bite",
      icon: "◒",
      intro: "Food changes as it travels. Follow the route one stop at a time.",
      first: "Take a bite",
      steps: [
        "Mouth. Teeth break food into smaller pieces. Saliva begins digestion.",
        "Esophagus. Muscles push swallowed food down to the stomach.",
        "Stomach. Muscles mix the food with digestive juices.",
        "Small intestine. More digestion happens here. Nutrients move into the blood.",
        "Large intestine. Water is absorbed. What is left becomes waste.",
      ],
      actions: [
        "Swallow",
        "Visit the stomach",
        "Visit the small intestine",
        "Visit the large intestine",
        "Follow another bite",
      ],
    },
    message: {
      title: "Send a message",
      icon: "⚡",
      intro: "Send a signal from the brain through the nerves to the arm.",
      first: "Send a signal",
      steps: ["Brain → nerves → muscles. A message helps the arm move."],
      actions: ["Send again"],
    },
    bile: {
      title: "Meet a digestion helper",
      icon: "◆",
      intro: "Follow bile from the liver to the small intestine.",
      first: "Follow the helper route",
      steps: [
        "Liver → small intestine. Bile helps break fats into smaller droplets so they can be digested.",
      ],
      actions: ["Follow again"],
    },
    joint: {
      title: "Try a moving joint",
      icon: "╱",
      intro: "Watch the elbow. Do the bones bend, or does the joint move?",
      first: "Bend the elbow",
      steps: [
        "The elbow joint bends. The bones stay straight as they change position.",
        "The elbow straightens. Joints make many body movements possible.",
      ],
      actions: ["Straighten the elbow", "Bend the elbow"],
    },
    muscle: {
      title: "Give the arm a lift",
      icon: "↗",
      intro: "Watch the muscle on the front of the upper arm.",
      first: "Lift the arm",
      steps: [
        "The front muscle contracts and pulls. The lower arm moves at the elbow.",
        "The arm straightens as the muscles change their jobs.",
      ],
      actions: ["Lower the arm", "Lift the arm"],
    },
  };
  // Shared by the lesson controls, picture view, and 3D highlighting.
  const experimentTeams = {
    blood: ["heart", "lungs"],
    food: ["stomach", "intestines"],
    bile: ["liver", "intestines"],
    enzyme: ["pancreas", "intestines"],
    pee: ["kidneys", "bladder"],
    bladder: ["kidneys", "bladder"],
    filter: ["heart", "spleen"],
    sight: ["eyes", "brain"],
    message: ["brain", "bones", "muscles", "nerves"],
    joint: ["bones", "muscles"],
    muscle: ["bones", "muscles"],
  };
  const pictureSteps = {
    blood: [
      { label: "To lungs", from: "heart", to: "lungs" },
      { label: "To heart", from: "lungs", to: "heart" },
      { label: "To body", from: "heart", to: "body" },
      { label: "Back", from: "body", to: "heart" },
    ],
    breath: [{ label: "Breathe in" }, { label: "Breathe out" }],
    joint: [{ label: "Bend" }, { label: "Straighten" }],
    muscle: [{ label: "Lift" }, { label: "Lower" }],
  };
  function stepPicture(kind, index) {
    const entry = pictureSteps[kind][index];
    const body = `<svg class="step-body" viewBox="0 0 36 52" aria-hidden="true"><circle cx="18" cy="7" r="5"/><path d="M11 17Q18 13 25 17L29 32M11 17 7 32m11-16v19m0 0-7 14m7-14 7 14"/></svg>`;
    if (kind === "blood") {
      const picture = (id, className) =>
        id === "body"
          ? body.replace('class="step-body"', `class="step-body ${className}"`)
          : `<img class="${className}" src="models/previews/${id}.png" alt=""/>`;
      return `<span class="step-route">${picture(entry.from, "step-origin")}<svg class="step-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10h14m-5-5 5 5-5 5"/></svg>${picture(entry.to, "step-destination")}</span>`;
    }
    if (kind === "breath") {
      const incoming = index === 0;
      return `<svg class="step-breath" viewBox="0 0 76 64" aria-hidden="true"><path class="step-lungs" d="${incoming ? "M31 19Q18 13 13 29L10 45Q12 54 30 49ZM45 19Q58 13 63 29L66 45Q64 54 46 49Z" : "M31 22Q22 17 19 30L18 43Q21 49 30 45ZM45 22Q54 17 57 30L58 43Q55 49 46 45Z"}"/><path class="step-airway" d="M38 16v15m0-2-12 10m12-10 12 10"/><path class="step-diaphragm" d="${incoming ? "M11 58Q38 53 65 58" : "M16 58Q38 41 60 58"}"/><path class="step-air" d="${incoming ? "M38 2v10m-4-4 4 4 4-4" : "M38 12V2m-4 4 4-4 4 4"}"/></svg>`;
    }
    const bent = index === 0;
    return `<svg class="step-arm" viewBox="0 0 76 64" aria-hidden="true"><path class="step-bone-outline" d="M26 8 32 32 ${bent ? "57 18" : "38 57"}"/><path class="step-bone" d="M26 8 32 32 ${bent ? "57 18" : "38 57"}"/>${kind === "muscle" ? `<path class="step-muscle" d="M27 13Q${bent ? "41 18" : "34 18"} 31 27"/>` : ""}<circle class="step-joint" cx="32" cy="32" r="4"/><path class="step-air" d="${bent ? "M52 48Q65 40 62 28m-4 3 4-3 4 3" : "M62 28Q66 42 52 48m5 0-5 0 0-5"}"/></svg>`;
  }
  Object.assign(experiments, {
    pee: {
      title: "Follow the pee",
      icon: "◑",
      intro: "See how the kidneys and bladder work together.",
      first: "Clean the blood",
      steps: [
        "Kidneys filter waste and extra water from blood. This becomes pee.",
        "Pee travels down two tubes called ureters.",
        "The bladder holds the pee until it is time to go.",
      ],
      actions: ["Follow the tubes", "Fill the bladder", "Try again"],
    },
    bladder: {
      title: "Fill and empty",
      icon: "◡",
      intro: "The bladder can stretch like a small balloon.",
      first: "Fill the bladder",
      steps: [
        "Pee arrives from the kidneys. The bladder gently stretches.",
        "When you pee, the bladder empties and gets smaller.",
      ],
      actions: ["Empty the bladder", "Fill again"],
    },
    enzyme: {
      title: "Help with a bite",
      icon: "➰",
      intro: "Follow digestive juices to the small intestine.",
      first: "Send the juices",
      steps: [
        "Juices from the pancreas help break down food in the small intestine.",
      ],
      actions: ["Send again"],
    },
    filter: {
      title: "Meet a blood helper",
      icon: "◆",
      intro: "Follow blood as it visits the spleen.",
      first: "Visit the spleen",
      steps: [
        "The spleen filters blood and helps remove old or damaged blood cells.",
      ],
      actions: ["Visit again"],
    },
    sight: {
      title: "Follow the light",
      icon: "◉",
      intro: "Light becomes a message for your brain.",
      first: "Let light in",
      steps: [
        "Light enters the eye and reaches the retina at the back.",
        "The optic nerve carries a message to the brain. You see!",
      ],
      actions: ["Send the message", "Try again"],
    },
  });
  function read(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch (_) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(
        key,
        typeof value === "string" ? value : JSON.stringify(value),
      );
    } catch (_) {
      $("saveStatus").textContent = "Progress stays for this visit";
    }
  }
  function count(value) {
    const number = Number(value);
    return Number.isFinite(number)
      ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(number)))
      : 0;
  }
  const stored = read("body-explorer", {}),
    progress = {
      explored: keys.filter(
        (id) => Array.isArray(stored?.explored) && stored.explored.includes(id),
      ),
      solved: keys.filter(
        (id) => Array.isArray(stored?.solved) && stored.solved.includes(id),
      ),
    };
  let stars = count(read("kid-stars", 0)),
    selected = "heart",
    lungDetail = false,
    system = "all",
    experimentStep = -1,
    quest = null,
    paused = false,
    closeup = false,
    inside = false,
    scene;
  function syncProgress() {
    const newer = read("body-explorer", {});
    for (const field of ["explored", "solved"])
      if (Array.isArray(newer?.[field]))
        progress[field] = keys.filter(
          (id) => progress[field].includes(id) || newer[field].includes(id),
        );
    // Stars are cumulative across these activities. A readable store can
    // still reject writes when full; keep this visit's earned stars then.
    stars = Math.max(stars, count(read("kid-stars", stars)));
  }
  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function stopVoice() {
    window.SpaceSpeech?.stop();
  }
  function refreshProgress() {
    $("stars").textContent = stars;
    $("discoveredCount").textContent =
      `${progress.explored.length} of ${keys.length} parts explored`;
    $("collectionTrack").replaceChildren(
      ...keys.map((id) => {
        const dot = document.createElement("span");
        dot.classList.toggle("visited", progress.explored.includes(id));
        dot.setAttribute(
          "title",
          `${parts[id].name}${progress.explored.includes(id) ? " explored" : ""}`,
        );
        return dot;
      }),
    );
    document.querySelectorAll("[data-part]").forEach((button) => {
      button.classList.toggle(
        "visited",
        progress.explored.includes(button.dataset.part),
      );
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.part === selected),
      );
    });
  }
  function award(id) {
    syncProgress();
    if (progress.solved.includes(id)) {
      refreshProgress();
      return false;
    }
    progress.solved.push(id);
    save("body-explorer", progress);
    stars = count(stars + 1);
    save("kid-stars", String(stars));
    const all = read("aury-activity", {}),
      now = new Date(),
      day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const log =
      all && typeof all === "object" && !Array.isArray(all) ? all : {};
    log[day] = {
      ...(log[day] && typeof log[day] === "object" ? log[day] : {}),
    };
    for (const field of ["stars", "body"])
      log[day][field] = count(count(log[day][field]) + 1);
    save("aury-activity", log);
    refreshProgress();
    return true;
  }
  function label(id, side, top) {
    const button = document.createElement("button");
    button.className = `part-label ${side}`;
    button.dataset.part = id;
    button.textContent = parts[id].name;
    button.style.top = `${top}%`;
    button.classList.toggle("selected", id === selected);
    button.addEventListener("click", () => select(id));
    return button;
  }
  function labels() {
    const layout =
      lungDetail || (inside && selected === "heart")
        ? []
        : closeup
          ? [[selected, "left", 12]]
          : system === "all"
            ? [
                ["brain", "left", 10],
                ["lungs", "right", 31],
                ["heart", "left", 43],
                ["stomach", "right", 56],
              ]
            : system === "digestion"
              ? [
                  ["liver", "left", 43],
                  ["stomach", "right", 51],
                  ["intestines", "left", 62],
                ]
              : system === "urinary"
                ? [
                    ["kidneys", "left", 30],
                    ["bladder", "right", 62],
                  ]
                : system === "movement"
                  ? [
                      ["bones", "left", 25],
                      ["muscles", "right", 42],
                    ]
                  : [
                      [
                        systems[system][1],
                        "right",
                        system === "nervous" ? 12 : 36,
                      ],
                    ];
    $("partLabels").replaceChildren(
      ...layout
        .filter(([id]) => visibleParts.has(id))
        .map((args) => label(...args)),
    );
    refreshProgress();
    scene?.invalidate();
  }
  function setSystem(next, part) {
    const explicit = !!part;
    part = part || systems[next]?.[1];
    if (!systems[next]) return;
    stopVoice();
    system = next;
    if (!explicit && next !== "all")
      keys
        .filter((id) => parts[id].system === next)
        .forEach((id) => visibleParts.add(id));
    document
      .querySelectorAll("[data-system]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.system === system),
        ),
      );
    $("viewLabel").textContent = systems[system][0];
    labels();
    scene?.setSystem(system, part);
    const frame = explicit && closeup;
    select(part, true, explicit, frame);
    if (!explicit) scene?.whole();
  }
  function select(id, discover = true, answerQuest = true, frame = closeup) {
    if (!parts[id]) return;
    syncProgress();
    stopVoice();
    selected = id;
    visibleParts.add(id);
    refreshLayers();
    lungDetail = false;
    inside = false;
    scene?.resetExperiment();
    experimentStep = -1;
    const part = parts[id];
    $("partTitle").textContent = part.name;
    $("partSystem").textContent = part.family;
    $("partFact").textContent = part.fact;
    $("partDetail").textContent = part.detail;
    $("partNotice").textContent = part.notice;
    $("partSource").href = part.source;
    $("partSourceExtra").hidden = !part.extraSource;
    if (part.extraSource) $("partSourceExtra").href = part.extraSource;
    $("hearGuide").setAttribute(
      "aria-label",
      `Hear about ${part.name.toLowerCase()}`,
    );
    $("hearGuide").disabled = !window.SpaceSpeech?.supported;
    document.querySelector(".closer").open = false;
    if (discover && !progress.explored.includes(id)) {
      progress.explored.push(id);
      save("body-explorer", progress);
    }
    scene?.select(id, system);
    if (discover && frame) scene?.focus();
    renderExperiment();
    labels();
    refreshProgress();
    if (answerQuest && quest && !quest.answered && !quest.done) answer(id);
  }
  function renderExperiment() {
    const data = experiments[experimentKind()];
    $("experimentTitle").textContent = data.title;
    $("experimentProgress").hidden =
      experimentStep < 0 || data.steps.length < 3;
    $("experimentProgress").textContent =
      `Step ${experimentStep + 1} of ${data.steps.length}`;
    $("experimentIcon").textContent = data.icon;
    $("experimentCaption").textContent =
      experimentStep < 0 ? data.intro : data.steps[experimentStep];
    const actionLabel =
      experimentStep < 0 ? data.first : data.actions[experimentStep];
    $("experimentActionLabel").textContent = actionLabel;
    $("experimentAction").setAttribute("aria-label", actionLabel);
    $("experimentAction").title = actionLabel;
    $("experimentPicture").src = `models/previews/${selected}.png`;
    $("experimentPart").textContent = parts[selected].name;
    experimentPanel.dataset.started = String(experimentStep >= 0);
    $("resetExperiment").hidden = experimentStep < 0;
    renderPictureSteps();
    const chamberMode = inside && selected === "heart";
    const tools = document.querySelector(".inside-tools");
    if ((chamberMode || lungDetail) && mobileLayout.matches)
      $("modelArea").after(tools);
    else $("modelArea").append(tools);
    $("heartRooms").hidden = !chamberMode;
    $("heartRoomLabel").hidden = !chamberMode || experimentStep < 0;
    if (chamberMode && experimentStep >= 0) {
      $("heartRoomLabel").textContent =
        `${experimentStep + 1} · ${heartRooms[experimentStep].name}`;
      $("heartRoomLabel").style.setProperty(
        "--room-color",
        `#${heartRooms[experimentStep].color.toString(16)}`,
      );
    }
    $("heartRooms")
      .querySelectorAll("button")
      .forEach((button, index) => {
        button.setAttribute(
          "aria-pressed",
          String(chamberMode && experimentStep === index),
        );
      });
    document
      .querySelector(".body-stage")
      .classList.toggle("heart-inside", chamberMode);
    document
      .querySelector(".body-stage")
      .classList.toggle("lung-detail", lungDetail);
    $("lungDetailLabel").hidden = !lungDetail;
    $("lungLegend").hidden = !lungDetail;
    $("lungSteps").hidden = !lungDetail;
    $("lungSteps")
      .querySelectorAll("button")
      .forEach((button, index) => {
        button.setAttribute(
          "aria-pressed",
          String(lungDetail && experimentStep === index),
        );
        button.setAttribute(
          "aria-label",
          `${button.textContent.trim()}. ${experiments.gases.steps[index]}`,
        );
      });
    if (!window.SpaceSpeech?.active)
      $("hearGuide").setAttribute(
        "aria-label",
        lungDetail
          ? "Hear about air sacs"
          : `Hear about ${parts[selected].name.toLowerCase()}`,
      );
  }
  function experimentKind() {
    return lungDetail
      ? "gases"
      : inside && selected === "heart"
        ? "chambers"
        : parts[selected].experiment;
  }
  function renderPictureSteps() {
    const kind = experimentKind(),
      entries = pictureSteps[kind],
      panel = $("experimentSteps");
    panel.hidden = !entries;
    if (!entries) return;
    panel.setAttribute(
      "aria-label",
      experiments[kind].title + ". Choose a step",
    );
    panel.style.setProperty("--steps", entries.length);
    if (panel.dataset.kind !== kind) {
      panel.dataset.kind = kind;
      panel.replaceChildren(
        ...entries.map((entry, index) => {
          const button = document.createElement("button");
          button.dataset.experimentStep = index;
          button.setAttribute(
            "aria-label",
            `${entry.label}. ${experiments[kind].steps[index]}`,
          );
          button.innerHTML =
            stepPicture(kind, index) + `<span>${entry.label}</span>`;
          button.addEventListener("click", () => startExperiment(index));
          return button;
        }),
      );
    }
    panel.querySelectorAll("button").forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === experimentStep));
      button.disabled = !visibleParts.has(selected);
    });
  }
  function startExperiment(index) {
    const kind = experimentKind(),
      data = experiments[kind];
    if (
      !Number.isInteger(index) ||
      !data.steps[index] ||
      !visibleParts.has(selected)
    )
      return;
    stopVoice();
    for (const id of experimentTeams[kind] || [])
      if (parts[id]) visibleParts.add(id);
    refreshLayers();
    experimentStep = index;
    renderExperiment();
    scene?.refreshVisibility();
    if (mobileLayout.matches)
      document
        .querySelector(".body-stage")
        .scrollIntoView({ block: "start", behavior: "instant" });
    scene?.experiment(kind, experimentStep);
  }
  function chooseLungStep(index) {
    if (!lungDetail || !experiments.gases.steps[index] || !scene?.ready) return;
    startExperiment(index);
  }
  $("lungSteps")
    .querySelectorAll("button")
    .forEach((button) =>
      button.addEventListener("click", () =>
        chooseLungStep(Number(button.dataset.lungStep)),
      ),
    );
  function chooseHeartRoom(index) {
    if (!inside || selected !== "heart" || !heartRooms[index] || !scene?.ready)
      return;
    startExperiment(index);
  }
  $("heartRooms").replaceChildren(
    ...heartRooms.map((room, index) => {
      const button = document.createElement("button");
      button.dataset.heartRoom = index;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute(
        "aria-label",
        `Room ${index + 1}: ${room.name}. ${room.caption}`,
      );
      button.style.setProperty("--room-color", `#${room.color.toString(16)}`);
      const badge = document.createElement("span");
      badge.textContent = index + 1;
      badge.setAttribute("aria-hidden", "true");
      const job = document.createElement("b");
      job.textContent = room.job;
      button.append(badge, job);
      button.addEventListener("click", () => chooseHeartRoom(index));
      return button;
    }),
  );
  $("experimentAction").addEventListener("click", () => {
    startExperiment(
      (experimentStep + 1) % experiments[experimentKind()].steps.length,
    );
  });
  $("resetExperiment").addEventListener("click", () => {
    stopVoice();
    experimentStep = -1;
    scene?.resetExperiment();
    if (lungDetail || (inside && selected === "heart")) scene?.focus();
    renderExperiment();
  });
  document
    .querySelectorAll("[data-system]")
    .forEach((button) =>
      button.addEventListener("click", () => setSystem(button.dataset.system)),
    );
  $("hearGuide").addEventListener("click", () => {
    if (window.SpaceSpeech?.active) stopVoice();
    else {
      const part = parts[selected];
      window.SpaceSpeech?.say(
        lungDetail
          ? `${experiments.gases.title}. ${experimentStep >= 0 ? experiments.gases.steps[experimentStep] : experiments.gases.intro}`
          : inside && selected === "heart" && experimentStep >= 0
            ? `${heartRooms[experimentStep].name}. ${heartRooms[experimentStep].caption}`
            : experimentStep >= 0
              ? `${experiments[experimentKind()].title}. ${experiments[experimentKind()].steps[experimentStep]}`
              : `${part.name}. ${part.fact}`,
      );
    }
  });
  window.addEventListener("spaceaudiochange", () => {
    const active = !!window.SpaceSpeech?.active;
    $("hearGuide").classList.toggle("playing", active);
    $("hearClue").textContent = active ? "■ Stop audio" : "♫ Hear the clue";
    $("hearClue").setAttribute(
      "aria-label",
      active ? "Stop audio" : "Hear the clue",
    );
    $("hearGuide").setAttribute(
      "aria-label",
      active
        ? "Stop audio"
        : lungDetail
          ? "Hear about air sacs"
          : `Hear about ${parts[selected].name.toLowerCase()}`,
    );
    audioSettings();
  });
  function audioSettings() {
    const audio = window.SpaceSpeech;
    const device = $("bodyVoice").querySelector('[value="native:auto"]');
    device.disabled = !audio?.voices?.length;
    device.textContent = device.disabled
      ? "Device voice unavailable"
      : "Device voice";
    $("bodyVoice").value = audio?.voice || "body-warm";
    $("bodySlowVoice").checked = !!audio?.slow;
    $("bodyVoiceNote").textContent =
      audio?.message ||
      (audio?.voice === "native:auto"
        ? audio.voices.length
          ? `${audio.voices.length} English device ${audio.voices.length === 1 ? "voice" : "voices"} available. Warm and Bright also work here.`
          : "Your device voice is unavailable. Hear uses Warm until it returns."
        : "Warm and Bright work without an installed device voice.");
    $("bodyAudioNotice").textContent = audio?.message || "";
    $("bodyAudioNotice").hidden = !audio?.message;
    $("hearGuide").disabled = $("hearClue").disabled = !audio?.supported;
  }
  $("bodyVoice").addEventListener("change", (event) =>
    window.SpaceSpeech?.configure({ voice: event.target.value }),
  );
  $("bodySlowVoice").addEventListener("change", (event) =>
    window.SpaceSpeech?.configure({ slow: event.target.checked }),
  );
  document
    .querySelector(".body-voice-settings")
    .addEventListener("toggle", stopVoice);
  audioSettings();
  const dialog = $("partsDialog");
  $("partsGrid").replaceChildren(
    ...keys.map((id) => {
      const button = document.createElement("button");
      button.dataset.part = id;
      button.style.setProperty("--part-color", parts[id].color);
      const icon = document.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      const picture = document.createElement("img");
      picture.src = `models/previews/${id}.png`;
      picture.alt = "";
      picture.width = 112;
      picture.height = 112;
      icon.append(picture);
      const text = document.createElement("div"),
        name = document.createElement("b"),
        job = document.createElement("small");
      name.textContent = parts[id].name;
      job.textContent = {
        brain: "Think & send signals",
        lungs: "Bring in oxygen",
        heart: "Pump blood",
        stomach: "Mix food",
        intestines: "Absorb nutrients & water",
        liver: "Help digest fats",
        bones: "Support & protect",
        muscles: "Pull to move",
        kidneys: "Clean the blood",
        bladder: "Hold pee",
        pancreas: "Make digestive juices",
        spleen: "Filter blood & fight germs",
        eyes: "Notice light",
      }[id];
      text.append(name, job);
      button.append(icon, text);
      button.addEventListener("click", () => {
        dialog.close();
        const nextSystem = parts[id].system;
        setSystem(nextSystem, id);
        $("announcement").textContent = `${parts[id].name}. ${parts[id].fact}`;
      });
      return button;
    }),
  );
  $("openParts").addEventListener("click", () => {
    stopVoice();
    dialog.showModal();
  });
  dialog
    .querySelector("[data-close]")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    stopVoice();
    scene?.invalidate();
  });
  function showQuestion() {
    refreshLabMode();
    renderExperiment();
    stopVoice();
    scene?.resetExperiment();
    experimentStep = -1;
    system = "all";
    document
      .querySelectorAll("[data-system]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.system === "all"),
        ),
      );
    scene?.setSystem();
    scene?.whole();
    renderExperiment();
    quest.answered = false;
    $("questCard").classList.remove("complete");
    $("questCard").hidden = false;
    $("nextQuestion").hidden = true;
    $("questFeedback").textContent = "";
    $("questInstruction").hidden = false;
    const id = quest.questions[quest.index];
    $("questCount").textContent =
      `Discovery ${quest.index + 1} of ${quest.questions.length}`;
    $("questTitle").textContent = parts[id].question;
    $("hearClue").hidden = false;
    const choices = shuffle([
      id,
      ...shuffle(keys.filter((key) => key !== id)).slice(0, 2),
    ]);
    $("questAnswers").replaceChildren(
      ...choices.map((key) => {
        const button = document.createElement("button");
        const image = document.createElement("img");
        image.src = `models/previews/${key}.png`;
        image.alt = "";
        const name = document.createElement("span");
        name.textContent = parts[key].name;
        button.append(image, name);
        button.dataset.answer = key;
        button.addEventListener("click", () => {
          if (quest?.answered || quest?.done) return;
          setSystem(parts[key].system, key);
        });
        return button;
      }),
    );
  }
  $("hearClue").addEventListener("click", () => {
    if (window.SpaceSpeech?.active) stopVoice();
    else if (quest && !quest.done)
      window.SpaceSpeech?.say(parts[quest.questions[quest.index]].question);
  });
  $("hearClue").disabled = !window.SpaceSpeech?.supported;
  const ribbon = $("organRibbon");
  ribbon.replaceChildren(
    ...keys.map((id) => {
      const button = document.createElement("button");
      button.dataset.part = id;
      button.setAttribute(
        "aria-label",
        `Explore ${parts[id].name.toLowerCase()}`,
      );
      const image = document.createElement("img");
      image.src = `models/previews/${id}.png`;
      image.alt = "";
      const name = document.createElement("span");
      name.textContent = parts[id].name;
      button.append(image, name);
      button.addEventListener("click", () => setSystem("all", id));
      return button;
    }),
  );
  $("layerChoices").replaceChildren(
    ...keys.map((id) => {
      const button = document.createElement("button");
      button.dataset.visiblePart = id;
      button.innerHTML = `<img src="models/previews/${id}.png" alt=""/><span>${parts[id].name}</span><svg class="layer-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="m3 3 18 18"/></svg><small class="layer-state"></small>`;
      button.addEventListener("click", () => {
        stopVoice();
        if (visibleParts.has(id)) visibleParts.delete(id);
        else visibleParts.add(id);
        experimentStep = -1;
        scene?.resetExperiment();
        if (closeup) scene?.whole();
        scene?.refreshVisibility();
        refreshLayers();
        renderExperiment();
        labels();
      });
      return button;
    }),
  );
  $("bodyLayers").addEventListener("toggle", stopVoice);
  function answer(id) {
    if (!quest || quest.answered || quest.done) return;
    const target = quest.questions[quest.index];
    if (id !== target) {
      $("questFeedback").textContent =
        `${parts[id].name} has a different job. ${parts[target].hint} Try again.`;
      const button = $("questAnswers").querySelector(`[data-answer="${id}"]`);
      if (button) {
        button.classList.add("wrong");
        button.disabled = true;
      }
      return;
    }
    stopVoice();
    quest.answered = true;
    const earned = award(id);
    if (earned) quest.earned++;
    $("questFeedback").textContent = earned
      ? "You found it! +1 star."
      : "You found it! You already earned this discovery’s star.";
    $("questAnswers")
      .querySelectorAll("button")
      .forEach((button) => {
        button.disabled = true;
        button.classList.toggle("correct", button.dataset.answer === id);
      });
    $("nextQuestion").hidden = false;
    $("nextQuestion").textContent =
      quest.index === quest.questions.length - 1
        ? "Finish discoveries"
        : "Next discovery →";
  }
  function endChallenge() {
    stopVoice();
    quest = null;
    $("questCard").hidden = true;
    $("startChallenge").disabled = false;
    $("startChallenge").innerHTML = challengeLabel;
    refreshLabMode();
    scene?.resetExperiment();
    experimentStep = -1;
    renderExperiment();
  }
  $("startChallenge").addEventListener("click", () => {
    stopVoice();
    syncProgress();
    refreshProgress();
    const fresh = shuffle(keys.filter((id) => !progress.solved.includes(id))),
      questions = [
        ...fresh,
        ...shuffle(keys.filter((id) => progress.solved.includes(id))),
      ].slice(0, 3);
    quest = { questions, index: 0, answered: false, done: false, earned: 0 };
    $("startChallenge").disabled = true;
    $("startChallenge").textContent = "Challenge in progress";
    system = "all";
    document
      .querySelectorAll("[data-system]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.system === "all"),
        ),
      );
    $("viewLabel").textContent = systems.all[0];
    labels();
    scene?.setSystem(system, selected);
    showQuestion();
    if (matchMedia("(max-width:650px)").matches)
      document.querySelector(".body-stage").scrollIntoView({
        block: "start",
        behavior: motion.matches ? "instant" : "smooth",
      });
  });
  $("endChallenge").addEventListener("click", endChallenge);
  $("nextQuestion").addEventListener("click", () => {
    if (!quest || !quest.answered) return;
    if (quest.done) {
      endChallenge();
      return;
    }
    stopVoice();
    if (++quest.index < quest.questions.length) {
      showQuestion();
      return;
    }
    quest.done = true;
    $("questCard").classList.add("complete");
    $("questCount").textContent = "3 discoveries complete";
    $("questTitle").textContent = "Nicely figured out!";
    $("questInstruction").hidden = true;
    $("hearClue").hidden = true;
    $("questAnswers").replaceChildren();
    $("questFeedback").textContent = quest.earned
      ? `You earned ${quest.earned} ${quest.earned === 1 ? "star" : "stars"}. Keep exploring when you’re ready.`
      : "Great remembering! Your stars from these discoveries are already saved.";
    $("nextQuestion").textContent = "Explore on →";
  });
  function pause() {
    paused = !paused;
    $("pauseMotion").setAttribute("aria-pressed", String(paused));
    $("pauseMotion").setAttribute(
      "aria-label",
      paused ? "Resume model motion" : "Pause model motion",
    );
    $("pauseMotion").textContent = paused ? "Move" : "Pause";
    scene?.setPaused(paused);
  }
  $("pauseMotion").addEventListener("click", pause);
  window.addEventListener("storage", () => {
    syncProgress();
    refreshProgress();
  });
  // On phones, keep the experiment beside the model so its animation remains
  // visible when the child presses the button. Move the same native controls.
  const mobileLayout = matchMedia("(max-width:650px)"),
    experimentPanel = document.querySelector(".experiment"),
    hearButton = $("hearGuide"),
    challengeLabel = $("startChallenge").innerHTML;
  function refreshLabMode() {
    experimentPanel.hidden = mobileLayout.matches && !!quest;
  }
  function arrangeLab() {
    const focused = document.activeElement;
    if (mobileLayout.matches) {
      document
        .querySelector(".stage-footer")
        .insertBefore(
          experimentPanel,
          document.querySelector(".camera-controls"),
        );
      experimentPanel.before($("questCard"));
      document
        .querySelector(".experiment-actions")
        .insertBefore(hearButton, $("experimentAction"));
      document.querySelector(".discovery").append($("startChallenge"));
      document.querySelector(".stage-footer").after($("bodyLayers"));
      $("bodyLayers").append(document.querySelector(".system-picker"));
      $("bodyLayers").append(document.querySelector(".view-options"));
    } else {
      document.querySelector(".discovery").prepend($("questCard"));
      document
        .querySelector(".guide")
        .insertBefore(experimentPanel, document.querySelector(".closer"));
      document.querySelector(".guide-heading").append(hearButton);
      document.querySelector(".page-heading").append($("startChallenge"));
      document
        .querySelector(".page-heading")
        .after(document.querySelector(".system-picker"));
      document.querySelector(".stage-footer").before($("bodyLayers"));
      $("bodyLayers").before(document.querySelector(".view-options"));
    }
    refreshLabMode();
    if (focused === hearButton || experimentPanel.contains(focused))
      focused.focus({ preventScroll: true });
    scene?.invalidate();
  }
  mobileLayout.addEventListener("change", arrangeLab);
  arrangeLab();
  select("heart", false);
  labels();
  scene = buildScene();
  scene.setSystem(system, selected);
  scene.select(selected, system);
  scene.render();
  window.BodyExplorer = {
    parts,
    select,
    setSystem,
    get state() {
      return {
        selected,
        system,
        experimentStep,
        paused,
        closeup,
        inside,
        lungDetail,
        visibleParts: [...visibleParts],
        explored: [...progress.explored],
        solved: [...progress.solved],
        quest: quest ? { ...quest, questions: [...quest.questions] } : null,
      };
    },
    scene,
  };

  function buildScene() {
    const canvas = $("bodyCanvas"),
      area = $("modelArea"),
      illustration = $("bodyIllustration"),
      lines = $("callouts");
    const groups = {},
      anchors = {},
      views = {},
      organSizes = {},
      chamberViews = {},
      meshes = [],
      runners = [],
      paths = {};
    let renderer,
      world,
      camera,
      controls,
      loaded = false,
      lost = false,
      hidden = document.hidden;
    let raf = 0,
      needsRender = false,
      lastFrame = 0,
      cameraFlight = null,
      action = null,
      calloutKey = "",
      frameSize = "";
    let lungExpansion = 0,
      armAngle = 0,
      bladderFill = 0,
      isolated = false,
      turning = false,
      modelLoading = false,
      pendingFocus = false,
      wholeFramed = false;
    let atlasRoot = null,
      updatingControls = false;
    let forearm, biceps, triceps, heart, lungs, diaphragm, bladder, lungLab;
    const palette = {
      brain: 0xd4a998,
      heart: 0xa84a51,
      lungs: 0xc88486,
      stomach: 0xd2a29a,
      intestines: 0xc79f99,
      liver: 0x8b514c,
      kidneys: 0xa66362,
      bladder: 0xd3b18b,
      pancreas: 0xdbb990,
      spleen: 0x8d647b,
      eyes: 0xf4eee1,
      bones: 0xe1d3b1,
      muscles: 0x974d4b,
      skin: 0xe6c9b1,
      diaphragm: 0xb8827b,
      nerves: 0xe4c884,
    };
    const fallbackPoints = {
      brain: [0.5, 0.125],
      lungs: [0.54, 0.37],
      heart: [0.54, 0.4],
      stomach: [0.56, 0.48],
      liver: [0.47, 0.45],
      intestines: [0.5, 0.55],
      bones: [0.5, 0.33],
      muscles: [0.65, 0.37],
      kidneys: [0.45, 0.49],
      bladder: [0.5, 0.61],
      pancreas: [0.57, 0.5],
      spleen: [0.61, 0.46],
      eyes: [0.54, 0.13],
    };
    const clipping = window.THREE
      ? new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)
      : null;
    function viewTools() {
      $("resetView").setAttribute("aria-pressed", String(wholeFramed));
      $("focusPart").setAttribute("aria-pressed", String(closeup));
      $("focusPart").setAttribute(
        "aria-label",
        `Look closer at ${parts[selected].name.toLowerCase()}`,
      );
      const peek =
        loaded &&
        !lost &&
        closeup &&
        ["heart", "lungs", "eyes"].includes(selected);
      $("insideView").hidden = !peek;
      $("insideView").setAttribute("aria-pressed", String(inside));
      $("insideView").textContent = lungDetail
        ? "Back to lungs"
        : inside
          ? "Show outside"
          : selected === "lungs"
            ? "See airways"
            : selected === "eyes"
              ? "See the lens"
              : "See chambers";
      $("anatomyNote").hidden = !peek || !inside;
      $("anatomyNote").textContent = lungDetail
        ? "Teaching model · enlarged shapes and colored gases."
        : selected === "heart"
          ? "Four chambers · teaching colors. Blood is always red."
          : selected === "lungs"
            ? "Airways branch inside the lungs. Tiny alveoli are smaller than this model can show."
            : "The lens focuses light toward the retina at the back.";
      $("airSacs").hidden = !peek || selected !== "lungs" || inside || !lungLab;
      $("isolatePart").setAttribute("aria-pressed", String(isolated));
      $("isolatePart").textContent = isolated
        ? "◎ Show the team"
        : "◎ Just this part";
      $("autoRotate").setAttribute("aria-pressed", String(turning));
      $("autoRotate").textContent = turning
        ? "■ Stop turning"
        : "↻ Turn slowly";
    }
    function fallbackStyle() {
      illustration.querySelectorAll("[data-illustration]").forEach((g) => {
        const id = g.dataset.illustration;
        g.style.display =
          (parts[id] && !visibleParts.has(id)) ||
          (id === "nerves" && !visibleParts.has("brain"))
            ? "none"
            : "";
        g.style.opacity =
          system === "all" || parts[id]?.system === system
            ? id === selected
              ? "1"
              : ".8"
            : ".1";
      });
    }
    function fallback(on) {
      canvas.hidden = on;
      illustration.toggleAttribute("hidden", !on);
      for (const id of [
        "turnLeft",
        "turnRight",
        "resetView",
        "focusPart",
        "zoomIn",
        "zoomOut",
        "isolatePart",
        "autoRotate",
      ])
        $(id).disabled = on;
      area.closest(".body-stage").classList.toggle("scene-ready", !on);
      $("sceneHint").textContent = on
        ? "Picture view · choose a part"
        : "Drag to turn · pinch to zoom";
      if (on) {
        if (lungDetail || (inside && selected === "heart")) experimentStep = -1;
        lungDetail = false;
        if (lungLab) lungLab.group.visible = false;
        closeup = false;
        inside = false;
        cameraFlight = null;
        wholeFramed = false;
        $("viewLabel").textContent = systems[system][0];
        renderExperiment();
        labels();
      }
      viewTools();
      fallbackStyle();
    }
    function drawLines() {
      const rect = area.getBoundingClientRect();
      if (!rect.width) return;
      const key = [
        system,
        selected,
        closeup,
        ...visibleParts,
        rect.width,
        rect.height,
        loaded,
        lost,
        ...(camera?.position.toArray() || []),
        ...(controls?.target.toArray() || []),
      ].join("|");
      if (key === calloutKey) return;
      calloutKey = key;
      lines.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
      const nodes = [];
      area.querySelectorAll(".part-label").forEach((button) => {
        const id = button.dataset.part,
          point = anchors[id]?.clone();
        let [x, y] = (fallbackPoints[id] || [0.5, 0.5]).map(
          (v, i) => v * (i ? rect.height : rect.width),
        );
        if (loaded && !lost && point) {
          point.project(camera);
          x = (point.x / 2 + 0.5) * rect.width;
          y = (-point.y / 2 + 0.5) * rect.height;
        }
        const off =
          !Number.isFinite(x) ||
          !Number.isFinite(y) ||
          x < 0 ||
          x > rect.width ||
          y < 0 ||
          y > rect.height ||
          (loaded && point && (point.z < -1 || point.z > 1));
        button.hidden = off;
        if (off) return;
        const box = button.getBoundingClientRect(),
          startX = button.classList.contains("left")
            ? box.right - rect.left
            : box.left - rect.left,
          startY = box.top + box.height / 2 - rect.top;
        const line = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "path",
          ),
          dot = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "circle",
          );
        line.setAttribute(
          "d",
          `M${startX} ${startY}H${(startX + x) / 2}L${x} ${y}`,
        );
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
        dot.setAttribute("r", "3");
        nodes.push(line, dot);
      });
      lines.replaceChildren(...nodes);
    }
    function render(immediate = false) {
      if (hidden || updatingControls) return;
      if (immediate !== true) {
        needsRender = true;
        requestFrame();
        return;
      }
      needsRender = false;
      // The context can disappear before its loss event reaches this page.
      if (renderer && loaded && !lost && !renderer.getContext().isContextLost())
        renderer.render(world, camera);
      else fallbackStyle();
      drawLines();
      requestFrame();
    }
    function style() {
      fallbackStyle();
      if (!loaded) return;
      atlasRoot.visible = !lungDetail;
      if (lungLab) lungLab.group.visible = lungDetail;
      const kind =
        experimentStep >= 0 && !(inside && selected === "heart")
          ? parts[selected].experiment
          : "";
      const teammates = experimentTeams[kind] || [];
      for (const mesh of meshes) {
        const { part: id, role, structure } = mesh.userData,
          mat = mesh.material;
        const chosen = id === selected,
          team = teammates.includes(id),
          matching = parts[id]?.system === system;
        let opacity = chosen
          ? 1
          : team
            ? 0.96
            : system === "all"
              ? 0.83
              : matching
                ? 0.85
                : 0.055;
        if (id === "bones")
          opacity = chosen
            ? 1
            : system === "movement" || teammates.includes("bones")
              ? 0.34
              : 0.075;
        if (id === "muscles")
          opacity = chosen
            ? 1
            : system === "movement" || teammates.includes("muscles")
              ? selected === "bones"
                ? 0.22
                : 0.72
              : 0.35;
        if (id === "skin") opacity = closeup ? 0.012 : 0.045;
        if (id === "diaphragm") opacity = selected === "lungs" ? 0.42 : 0.07;
        if (id === "nerves") opacity = selected === "brain" ? 0.45 : 0.015;
        if (id === "lungs" && !chosen && !team && system === "all")
          opacity = 0.55;
        if (closeup && !chosen && !team)
          opacity = id === "diaphragm" && selected === "lungs" ? 0.42 : 0.008;
        mesh.visible =
          !isolated ||
          chosen ||
          team ||
          (id === "diaphragm" && selected === "lungs");
        if (
          closeup &&
          !chosen &&
          !team &&
          !(id === "diaphragm" && selected === "lungs")
        )
          mesh.visible = false;
        if (id === "heart" && role === "chamber") {
          mesh.visible = chosen && inside;
          const active =
            experimentStep >= 0 && heartRooms[experimentStep]?.id === structure;
          opacity = experimentStep < 0 || active ? 1 : 0.38;
        }
        if (id === "eyes" && role === "lens") mesh.visible = chosen && inside;
        if (id === "eyes" && role === "pupil")
          mesh.visible = !inside && mesh.visible;
        if (
          (parts[id] && !visibleParts.has(id)) ||
          (id === "nerves" && !visibleParts.has("brain")) ||
          (id === "diaphragm" && !visibleParts.has("lungs"))
        )
          mesh.visible = false;
        if (id === "eyes" && role === "cornea") opacity = chosen ? 0.18 : 0.055;
        if (id === "lungs" && role === "airway")
          opacity = chosen
            ? 0.9
            : team
              ? 0.75
              : closeup
                ? 0.008
                : system === "all"
                  ? 0.18
                  : matching
                    ? 0.65
                    : 0.02;
        if (inside && chosen) {
          if (id === "lungs" && role === "outer") opacity = 0.055;
          if (id === "heart" && role === "outer") opacity = 0.07;
          if (
            id === "heart" &&
            experimentStep >= 0 &&
            ["artery", "vein", "valve"].includes(role)
          )
            opacity = 0.28;
          if (id === "eyes" && ["sclera", "cornea"].includes(role))
            opacity = 0.09;
        }
        mat.opacity = opacity;
        mat.transparent = opacity < 1 || (id === "eyes" && role === "cornea");
        mat.depthWrite = opacity > 0.5;
        mat.emissive.setHex(
          chosen && id === "heart" && role === "chamber"
            ? 0x081219
            : chosen
              ? 0x0e0706
              : 0,
        );
        mat.clippingPlanes =
          inside && chosen && id === "heart" && role === "outer"
            ? [clipping]
            : [];
        mesh.renderOrder = opacity > 0.5 ? 0 : id === "skin" ? 3 : 2;
      }
      viewTools();
      render();
    }
    function resize() {
      if (renderer && !lost) {
        const r = area.getBoundingClientRect();
        if (r.width && r.height) {
          const size = `${r.width}:${r.height}`,
            changed = size !== frameSize;
          frameSize = size;
          renderer.setSize(r.width, r.height, false);
          camera.aspect = r.width / r.height;
          camera.updateProjectionMatrix();
          if (
            changed &&
            loaded &&
            closeup &&
            (lungDetail ||
              experimentStep < 0 ||
              (inside && selected === "heart"))
          )
            focus();
        }
      }
      calloutKey = "";
      render();
    }
    function frameTo(
      at,
      distance,
      name,
      focused = true,
      theta = 0,
      fitted = false,
    ) {
      if (!loaded || lost) return;
      turning = false;
      closeup = focused;
      wholeFramed = !focused && distance >= 12;
      $("viewLabel").textContent = name;
      controls.minDistance = 0.8;
      const radius = Math.min(
        18,
        distance * (fitted ? 1 : Math.max(1, 0.8 / camera.aspect)),
      );
      cameraFlight = {
        start: performance.now(),
        fromTarget: controls.target.clone(),
        target: new THREE.Vector3(...at),
        from: new THREE.Spherical().setFromVector3(
          camera.position.clone().sub(controls.target),
        ),
        radius,
        theta,
      };
      cameraFlight.from.theta =
        THREE.MathUtils.euclideanModulo(
          cameraFlight.from.theta + Math.PI,
          Math.PI * 2,
        ) - Math.PI;
      style();
      labels();
      if (motion.matches || paused || hidden) {
        updateCamera(1);
        cameraFlight = null;
        render();
      } else requestFrame();
    }
    function updateCamera(p) {
      if (!cameraFlight) return;
      const f = cameraFlight,
        e = 1 - (1 - p) ** 3;
      controls.target.copy(f.fromTarget).lerp(f.target, e);
      camera.position
        .setFromSpherical(
          new THREE.Spherical(
            Math.exp(
              THREE.MathUtils.lerp(
                Math.log(f.from.radius),
                Math.log(f.radius),
                e,
              ),
            ),
            THREE.MathUtils.lerp(f.from.phi, Math.PI / 2, e),
            THREE.MathUtils.lerp(f.from.theta, f.theta, e),
          ),
        )
        .add(controls.target);
      if (p === 1) controls.minDistance = closeup ? 0.8 : 7;
      updateControls();
    }
    function updateControls() {
      // OrbitControls emits change synchronously. The caller draws once after
      // all camera, organ, and particle updates, rather than drawing twice.
      updatingControls = true;
      try {
        controls.update();
      } finally {
        updatingControls = false;
      }
    }
    function focus() {
      if (!loaded || lost) {
        pendingFocus = true;
        return;
      }
      pendingFocus = false;
      if (lungDetail && lungLab) {
        frameTo(
          [0, 0.08, 0],
          fittedDistance(lungLab.size),
          "Inside a lung",
          true,
          0,
          true,
        );
        return;
      }
      if (inside && selected === "heart" && experimentStep >= 0) {
        focusRoom(experimentStep);
        return;
      }
      if (views[selected])
        frameTo(
          views[selected][0],
          ["bones", "muscles"].includes(selected)
            ? views[selected][1]
            : fittedDistance(organSizes[selected]),
          inside && selected === "heart"
            ? "Inside the heart"
            : `${parts[selected].name} up close`,
          true,
          selected === "kidneys" ? -0.35 : 0,
          !["bones", "muscles"].includes(selected),
        );
    }
    function fittedDistance(size, theta = 0) {
      const height = area.clientHeight,
        usable = Math.max(
          0.45,
          (height -
            ((lungDetail || (inside && selected === "heart")) &&
            mobileLayout.matches
              ? 36
              : inside
                ? 85
                : 58)) /
            height,
        ),
        width =
          Math.abs(size.x * Math.cos(theta)) +
          Math.abs(size.z * Math.sin(theta));
      return Math.max(
        0.8,
        Math.max(size.y / usable, width / (camera.aspect * 0.84)) /
          (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) +
          size.z / 2,
      );
    }
    function focusRoom(index) {
      const room = heartRooms[index],
        view = chamberViews[room.id];
      if (!view) return;
      frameTo(
        view.center,
        fittedDistance(view.size, room.theta),
        "Inside the heart",
        true,
        room.theta,
        true,
      );
    }
    function whole() {
      stopVoice();
      pendingFocus = false;
      if (lungDetail || (inside && selected === "heart")) {
        experimentStep = -1;
        resetExperiment();
      }
      inside = false;
      lungDetail = false;
      isolated = false;
      wholeFramed = true;
      renderExperiment();
      frameTo([0, 0.12, 0], 13.1, systems[system][0], false);
    }
    function resetExperiment() {
      action = null;
      lungLab?.reset();
      lungExpansion = 0;
      armAngle = 0;
      bladderFill = 0;
      delete illustration.dataset.experiment;
      illustration
        .querySelector('[data-illustration="lungs"]')
        .removeAttribute("transform");
      runners.forEach((dot) => (dot.visible = false));
      if (loaded) {
        lungs?.scale.set(1, 1, 1);
        heart?.scale.setScalar(1);
        bladder?.scale.setScalar(1);
        if (diaphragm) diaphragm.position.copy(diaphragm.userData.rest);
        if (forearm) forearm.rotation.x = 0;
        for (const muscle of [biceps, triceps])
          if (muscle) muscle.scale.set(1, 1, 1);
        style();
      }
      render();
    }
    function restoreExperiment() {
      play(experimentKind(), experimentStep);
      // Picture-view actions already reached their final pose. Transfer the
      // latest choice to 3D without delayed motion or narration.
      if (action) updateAction(1);
      action = null;
      render();
    }
    function play(kind, step) {
      if (kind === "blood") inside = false;
      if (!loaded || lost) {
        illustration.dataset.experiment = kind;
        if (kind === "breath") {
          lungExpansion = step === 0 ? 1 : 0;
          illustration
            .querySelector('[data-illustration="lungs"]')
            .setAttribute(
              "transform",
              step === 0
                ? "translate(200 211) scale(1.12 1.06) translate(-200 -211)"
                : "",
            );
        }
        return;
      }
      runners.forEach((dot) => (dot.visible = false));
      runners.forEach((dot) => {
        dot.scale.setScalar(kind === "chambers" ? 0.3 : 1);
        dot.material.color.setHex(
          kind === "chambers" ? heartRooms[step].color : 0xffdd85,
        );
      });
      if (kind === "gases") {
        lungLab?.begin(step);
        focus();
      } else if (kind === "chambers") focusRoom(step);
      else if (kind === "blood")
        step < 2
          ? frameTo([0, 2.02, 0.05], 4.4, "Heart & lungs together")
          : frameTo([0, 0.12, 0], 13.1, "Blood around the body", false);
      else if (["joint", "muscle", "message"].includes(kind))
        frameTo(
          kind === "message" ? [0.6, 2.4, 0] : [1.05, 0.8, 0.1],
          kind === "message" ? 6.8 : 5.1,
          kind === "message" ? "A message in motion" : "Elbow in motion",
          true,
          0.65,
        );
      else if (kind === "food")
        step < 2
          ? frameTo([0.08, 2.5, 0.1], 5.8, "From mouth to stomach")
          : frameTo(
              ...views[step === 2 ? "stomach" : "intestines"],
              step === 2 ? "Mixing in the stomach" : "The intestine journey",
            );
      else if (["pee", "bladder"].includes(kind))
        frameTo(
          [0, 0.72, -0.02],
          3.6,
          "Kidneys & bladder together",
          true,
          -0.2,
        );
      else if (kind === "bile" || kind === "enzyme")
        frameTo([0, 1.2, 0.1], 3.4, "Digestion helpers together");
      else if (kind === "sight")
        frameTo([0, 3.45, 0], 2.8, "Eyes & brain together");
      else focus();
      action = {
        kind,
        step,
        start: performance.now(),
        duration: kind === "gases" ? 2.8 : kind === "message" ? 2.7 : 2.1,
        fromLung: lungExpansion,
        toLung: kind === "breath" ? (step === 0 ? 1 : 0) : lungExpansion,
        fromArm: armAngle,
        toArm: ["joint", "muscle"].includes(kind)
          ? step === 0
            ? 1.55
            : 0
          : armAngle,
        fromBladder: bladderFill,
        toBladder:
          kind === "bladder"
            ? step === 0
              ? 1
              : 0
            : kind === "pee" && step === 2
              ? 1
              : bladderFill,
      };
      if (motion.matches || paused || hidden) {
        updateAction(1);
        action = null;
        render();
      } else requestFrame();
    }
    function updateAction(p) {
      if (!action) return;
      const a = action,
        e = 1 - (1 - p) ** 3;
      if (a.kind === "gases") lungLab?.update(a.step, p);
      lungExpansion = THREE.MathUtils.lerp(a.fromLung, a.toLung, e);
      armAngle = THREE.MathUtils.lerp(a.fromArm, a.toArm, e);
      bladderFill = THREE.MathUtils.lerp(a.fromBladder, a.toBladder, e);
      if (a.kind === "message")
        armAngle = Math.sin(Math.max(0, (p - 0.55) / 0.45) * Math.PI) * 1.4;
      lungs?.scale.set(
        1 + lungExpansion * 0.09,
        1 + lungExpansion * 0.045,
        1 + lungExpansion * 0.075,
      );
      if (diaphragm)
        diaphragm.position.y = diaphragm.userData.rest.y - lungExpansion * 0.09;
      if (forearm) forearm.rotation.x = -armAngle;
      if (biceps)
        biceps.scale.set(
          1 + armAngle * 0.1,
          1 - armAngle * 0.1,
          1 + armAngle * 0.1,
        );
      if (triceps)
        triceps.scale.set(
          1 - armAngle * 0.025,
          1 + armAngle * 0.09,
          1 - armAngle * 0.025,
        );
      bladder?.scale.setScalar(1 + bladderFill * 0.38);
      const path = paths[a.kind]?.[a.step];
      runners.forEach((dot, i) => {
        const t = p - i * 0.06;
        dot.visible = !!path && t >= 0 && t <= 1 && p < 1;
        if (dot.visible) dot.position.copy(path.getPoint(t));
      });
    }
    function requestFrame() {
      const active =
        needsRender ||
        (loaded &&
          !lost &&
          !motion.matches &&
          !paused &&
          (cameraFlight ||
            action ||
            turning ||
            (selected === "heart" && closeup && !quest && !dialog.open)));
      if (active && !raf && !hidden) raf = requestAnimationFrame(frame);
    }
    function frame(now) {
      raf = 0;
      if (hidden) return;
      let changed = false;
      // A media-query value can change before its change event is delivered.
      if (motion.matches && (action || cameraFlight || turning)) {
        finishMotion();
        turning = false;
        viewTools();
        changed = true;
      }
      if (
        loaded &&
        !lost &&
        !motion.matches &&
        !paused &&
        now - lastFrame > 32
      ) {
        const delta = Math.min(0.06, (now - lastFrame) / 1000);
        lastFrame = now;
        if (cameraFlight) {
          const p = Math.min(1, (now - cameraFlight.start) / 680);
          updateCamera(p);
          if (p >= 1) cameraFlight = null;
        }
        if (action) {
          const p = Math.min(
            1,
            (now - action.start) / (action.duration * 1000),
          );
          updateAction(p);
          if (p >= 1) action = null;
        }
        if (turning && !cameraFlight) turn(delta * 0.18, false);
        if (heart)
          heart.scale.setScalar(1 + Math.max(0, Math.sin(now * 0.006)) * 0.025);
        changed = true;
      }
      if (needsRender || changed) render(true);
      requestFrame();
    }
    function turn(angle, manual = true) {
      if (!loaded || lost) return;
      if (manual) {
        stopVoice();
        cameraFlight = null;
        turning = false;
        controls.minDistance = closeup ? 0.8 : 7;
        viewTools();
      }
      const sphere = new THREE.Spherical().setFromVector3(
        camera.position.clone().sub(controls.target),
      );
      sphere.theta += angle;
      camera.position.setFromSpherical(sphere).add(controls.target);
      updateControls();
      if (manual) render();
    }
    function zoom(factor) {
      if (!loaded || lost) return;
      stopVoice();
      cameraFlight = null;
      turning = false;
      controls.minDistance = closeup ? 0.8 : 7;
      viewTools();
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(
        THREE.MathUtils.clamp(
          offset.length() * factor,
          controls.minDistance,
          18,
        ),
      );
      camera.position.copy(offset.add(controls.target));
      updateControls();
      render();
    }
    function finishMotion() {
      if (action) {
        updateAction(1);
        action = null;
      }
      if (cameraFlight) {
        updateCamera(1);
        cameraFlight = null;
      }
    }
    function material(part, role, structure) {
      let color = palette[part] || 0xc7a28c;
      if (role === "artery") color = 0xb85956;
      if (role === "vein") color = 0x69899f;
      if (role === "airway") color = 0xe6ceb3;
      if (role === "chamber")
        color =
          heartRooms.find((room) => room.id === structure)?.color || 0xc98889;
      if (role === "valve") color = 0xefd5b7;
      if (role === "iris") color = 0x47778b;
      if (role === "cornea") color = 0xe5f2ef;
      if (role === "lens") color = 0xefe6d3;
      if (role === "optic nerve") color = 0xe4c894;
      if (role === "ureter" || role === "duct") color = 0xe6ca9d;
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).convertSRGBToLinear(),
        roughness: part === "bones" ? 0.63 : 0.49,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      // Restrained surface grain preserves the atlas normals and readable folds.
      if (!["skin", "eyes", "nerves"].includes(part))
        m.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace(
              "#include <common>",
              "#include <common>\nvarying vec3 atlasPosition;",
            )
            .replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\natlasPosition = position;",
            );
          shader.fragmentShader = shader.fragmentShader
            .replace(
              "#include <common>",
              "#include <common>\nvarying vec3 atlasPosition;",
            )
            .replace(
              "#include <color_fragment>",
              "#include <color_fragment>\nfloat grain = sin(atlasPosition.x*380.0)*sin(atlasPosition.y*430.0)*sin(atlasPosition.z*410.0);\ndiffuseColor.rgb *= 0.975 + grain*0.025;",
            );
        };
      return m;
    }
    async function downloadAtlas(compressed) {
      const controller = new AbortController();
      let watchdog;
      const keepAlive = () => {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => controller.abort(), 20000);
      };
      try {
        keepAlive();
        const response = await fetch(
          `models/body-atlas.glb${compressed ? ".gz" : ""}`,
          { signal: controller.signal },
        );
        if (!response.ok || !response.body)
          throw Error("Atlas download failed");
        keepAlive();
        const length = Number(response.headers.get("Content-Length")),
          reader = response.body.getReader();
        let received = 0;
        const stream = new ReadableStream({
          async pull(output) {
            try {
              const { done, value } = await reader.read();
              if (done) return output.close();
              keepAlive();
              received += value.byteLength;
              $("loadProgress").textContent = length
                ? `${Math.min(100, Math.round((received / length) * 100))}% · real organ, bone, and muscle shapes`
                : `${(received / 1000000).toFixed(1)} MB · opening the detailed model`;
              output.enqueue(value);
            } catch (error) {
              output.error(error);
            }
          },
          cancel(reason) {
            return reader.cancel(reason);
          },
        });
        const data = await new Response(
          compressed
            ? stream.pipeThrough(new DecompressionStream("gzip"))
            : stream,
        ).arrayBuffer();
        return await new Promise((resolve, reject) =>
          new THREE.GLTFLoader().parse(data, "", resolve, reject),
        );
      } finally {
        clearTimeout(watchdog);
        controller.abort();
      }
    }
    function clearAtlas(gltf) {
      const geometries = new Set(),
        materials = new Set();
      for (const root of [atlasRoot, gltf?.scene])
        root?.traverse((node) => {
          if (node.geometry) geometries.add(node.geometry);
          for (const m of [node.material].flat()) if (m) materials.add(m);
        });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((m) => m.dispose());
      if (atlasRoot) world.remove(atlasRoot);
      atlasRoot = null;
      for (const data of [
        groups,
        anchors,
        views,
        organSizes,
        chamberViews,
        paths,
      ])
        for (const key of Object.keys(data)) delete data[key];
      meshes.length = runners.length = 0;
      forearm = biceps = triceps = heart = lungs = diaphragm = bladder = null;
    }
    async function loadAtlas() {
      if (modelLoading || !renderer) return;
      modelLoading = true;
      area.prepend($("modelLoading"));
      $("modelLoading").hidden = false;
      $("modelLoading").classList.remove("load-failed");
      $("retryModel").hidden = true;
      $("modelLoading").querySelector("b").textContent =
        "Opening your body atlas…";
      $("loadProgress").textContent = "You can choose a part while we load.";
      let gltf;
      try {
        if (typeof DecompressionStream === "function") {
          try {
            gltf = await downloadAtlas(true);
          } catch (_) {
            // Native gzip support can still fail on a damaged response. The
            // standard local GLB is also the transport recovery path.
            gltf = await downloadAtlas(false);
          }
        } else gltf = await downloadAtlas(false);
        gltf.scene.updateMatrixWorld(true);
        const nodes = [];
        gltf.scene.traverse((node) => {
          if (node.isMesh) nodes.push(node);
        });
        if (!keys.every((id) => nodes.some((n) => n.userData.part === id)))
          throw Error("Incomplete body atlas");
        if (
          !heartRooms.every((room) =>
            nodes.some(
              (n) =>
                n.userData.part === "heart" &&
                n.userData.role === "chamber" &&
                n.userData.structure === room.id,
            ),
          )
        )
          throw Error("Incomplete heart chambers");
        for (const node of nodes) {
          node.geometry.computeBoundingBox();
          const box = node.geometry.boundingBox;
          if (
            !node.geometry.attributes.position?.count ||
            ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)
          )
            throw Error("Invalid body geometry");
        }
        atlasRoot = new THREE.Group();
        world.add(atlasRoot);
        for (const node of nodes) {
          const { part, role, sources, structure } = node.userData;
          if (!part) continue;
          // Three r128 transforms normalized integer attributes in-place as
          // integers. Decode packed normals before transforming the geometry.
          const normal = node.geometry.attributes.normal;
          if (normal?.normalized) {
            const values = new Float32Array(normal.array.length);
            const divisor = normal.array instanceof Int8Array ? 127 : 32767;
            for (let i = 0; i < values.length; i++)
              values[i] = Math.max(-1, normal.array[i] / divisor);
            node.geometry.setAttribute(
              "normal",
              new THREE.BufferAttribute(values, 3),
            );
          }
          node.geometry.applyMatrix4(node.matrixWorld);
          node.position.set(0, 0, 0);
          node.rotation.set(0, 0, 0);
          node.scale.set(1, 1, 1);
          node.geometry.computeBoundingBox();
          node.geometry.computeBoundingSphere();
          for (const m of [node.material].flat()) m?.dispose();
          node.material = material(part, role, structure);
          node.userData = { part, role, sources, structure };
          if (part === "heart" && role === "chamber" && structure) {
            const box = node.geometry.boundingBox;
            chamberViews[structure] = {
              center: box.getCenter(new THREE.Vector3()).toArray(),
              size: box.getSize(new THREE.Vector3()),
            };
          }
          if (!groups[part]) {
            groups[part] = new THREE.Group();
            groups[part].name = part;
            atlasRoot.add(groups[part]);
          }
          groups[part].add(node);
          meshes.push(node);
        }
        for (const [id, group] of Object.entries(groups)) {
          const bounds = new THREE.Box3();
          const main = group.children.filter(
            (n) =>
              n.userData.role === "outer" ||
              (id === "eyes" && n.userData.role === "sclera"),
          );
          for (const node of main.length ? main : group.children)
            bounds.union(node.geometry.boundingBox);
          const center = bounds.getCenter(new THREE.Vector3()),
            size = bounds.getSize(new THREE.Vector3());
          group.position.copy(center);
          group.children.forEach((node) => node.position.sub(center));
          group.userData.rest = center.clone();
          if (parts[id]) {
            anchors[id] = center.clone();
            organSizes[id] = size;
            views[id] = [
              center.toArray(),
              Math.max(1.2, Math.max(size.x, size.y, size.z) * 2.1),
            ];
          }
        }
        // The pupil is an opening. A dark disk behind each reference iris
        // represents its unlit interior; it adds no invented organ geometry.
        const iris = meshes.find((mesh) => mesh.userData.role === "iris");
        if (iris) {
          const position = iris.geometry.attributes.position;
          for (const side of [-1, 1]) {
            const bounds = new THREE.Box3();
            for (let i = 0; i < position.count; i++) {
              const point = new THREE.Vector3().fromBufferAttribute(
                position,
                i,
              );
              if (Math.sign(point.x) === side) bounds.expandByPoint(point);
            }
            const center = bounds.getCenter(new THREE.Vector3());
            const radius = bounds.getSize(new THREE.Vector3()).x * 0.18;
            const pupil = new THREE.Mesh(
              new THREE.CircleGeometry(radius, 32),
              material("eyes", "pupil"),
            );
            pupil.material.color.setHex(0x050709);
            pupil.position.copy(center).sub(groups.eyes.position);
            pupil.position.z += 0.003;
            pupil.userData = { part: "eyes", role: "pupil", sources: [] };
            groups.eyes.add(pupil);
            meshes.push(pupil);
          }
        }
        // Whole-frame organs keep their original adult reference proportions.
        views.bones = [[0, 1.6, 0], 7.2];
        views.muscles = [[1.02, 1.65, 0.03], 4.6];
        anchors.bones = new THREE.Vector3(0, 2.1, 0);
        anchors.muscles = new THREE.Vector3(1.02, 1.95, 0.05);
        views.stomach[1] = 1.9;
        views.heart[1] = 1.8;
        views.kidneys[1] = 2.5;
        views.lungs[1] = 3.9;
        lungs = groups.lungs;
        heart = groups.heart;
        diaphragm = groups.diaphragm;
        bladder = groups.bladder;
        // The forearm is a real rigid set of radius, ulna, wrist, hand, and
        // associated muscle meshes. Rotate about the elbow, never bend bones.
        forearm = new THREE.Group();
        forearm.position.set(0.99, 1.18, -0.17);
        atlasRoot.add(forearm);
        for (const mesh of meshes.filter(
          (n) => n.userData.role === "forearm",
        )) {
          world.updateMatrixWorld(true);
          forearm.attach(mesh);
        }
        for (const role of ["biceps", "triceps"]) {
          const bucket = new THREE.Group();
          atlasRoot.add(bucket);
          const pieces = meshes.filter((n) => n.userData.role === role);
          const bounds = new THREE.Box3();
          world.updateMatrixWorld(true);
          for (const mesh of pieces) bounds.expandByObject(mesh);
          if (pieces.length) {
            bucket.position.copy(bounds.getCenter(new THREE.Vector3()));
            for (const mesh of pieces) {
              world.updateMatrixWorld(true);
              bucket.attach(mesh);
            }
          }
          if (role === "biceps") biceps = bucket;
          else triceps = bucket;
        }
        clipping.constant = anchors.heart.z;
        const curve = (points) =>
          new THREE.CatmullRomCurve3(
            points.map((p) =>
              Array.isArray(p) ? new THREE.Vector3(...p) : p.clone(),
            ),
          );
        // Conceptual routes between the real cavity centers. Lung returns are
        // separate from the right-to-left connection, which passes via lungs.
        const rooms = heartRooms.map(
          (room) => new THREE.Vector3(...chamberViews[room.id].center),
        );
        paths.chambers = [
          curve([
            rooms[0].clone().add(new THREE.Vector3(-0.06, 0.18, 0)),
            rooms[0],
          ]),
          curve([
            rooms[0],
            rooms[1],
            rooms[1].clone().add(new THREE.Vector3(0, 0.08, 0.04)),
          ]),
          curve([
            rooms[2].clone().add(new THREE.Vector3(0, 0.14, -0.08)),
            rooms[2],
          ]),
          curve([
            rooms[2],
            rooms[3],
            rooms[3].clone().add(new THREE.Vector3(0, 0.16, 0)),
          ]),
        ];
        const at = (id) => anchors[id].clone(),
          front = (id) => at(id).add(new THREE.Vector3(0, 0, 0.34));
        const mouth = [0, 3.19, 0.28],
          chest = [0, 2.73, 0.22],
          belly = [0, 0.84, 0.46],
          kidney = front("kidneys").add(new THREE.Vector3(-0.27, 0, -0.12)),
          bladderPoint = front("bladder");
        paths.blood = [
          curve([front("heart"), [-0.35, 2.24, 0.45], front("lungs")]),
          curve([front("lungs"), [0.38, 2.3, 0.44], front("heart")]),
          curve([front("heart"), [0.35, 1.1, 0.46], [0.25, -2.3, 0.24]]),
          curve([[0.25, -2.3, 0.24], [-0.4, 0.8, 0.46], front("heart")]),
        ];
        paths.food = [
          curve([[0.12, 3.23, 0.65], mouth]),
          curve([mouth, chest, front("stomach")]),
          curve([
            front("stomach"),
            front("stomach").add(new THREE.Vector3(0.15, -0.13, 0.05)),
          ]),
          curve([
            front("stomach"),
            [0.25, 1.1, 0.43],
            belly,
            [-0.23, 0.55, 0.48],
          ]),
          curve([
            [-0.25, 0.55, 0.48],
            [-0.4, 1.08, 0.4],
            [0.39, 1.08, 0.42],
            [0.39, 0.35, 0.35],
            [0, 0.21, 0.3],
          ]),
        ];
        paths.message = [
          curve([
            front("brain"),
            [0, 2.8, 0.28],
            [0.62, 2.45, 0.25],
            [1.0, 1.95, 0.32],
          ]),
        ];
        paths.bile = [curve([front("liver"), front("pancreas"), belly])];
        paths.enzyme = [curve([front("pancreas"), [0.23, 1.05, 0.34], belly])];
        paths.pee = [
          curve([front("heart"), [-0.34, 1.43, 0.34], kidney]),
          curve([kidney, [-0.24, 0.52, 0.17], bladderPoint]),
          curve([
            bladderPoint.clone().add(new THREE.Vector3(0, 0.15, 0)),
            bladderPoint,
          ]),
        ];
        paths.filter = [
          curve([front("heart"), [0.35, 1.9, 0.4], front("spleen")]),
        ];
        paths.sight = [
          curve([[0, 3.39, 1.1], front("eyes"), at("eyes")]),
          curve([at("eyes"), [0, 3.4, -0.03], front("brain")]),
        ];
        for (let i = 0; i < 5; i++) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.035, 12, 8),
            new THREE.MeshBasicMaterial({ color: 0xffdd85, depthTest: false }),
          );
          dot.renderOrder = 10;
          dot.visible = false;
          atlasRoot.add(dot);
          runners.push(dot);
        }
        loaded = true;
        modelLoading = false;
        $("modelLoading").hidden = true;
        fallback(lost);
        resize();
        if (experimentStep >= 0) restoreExperiment();
        else if (pendingFocus || closeup) focus();
        else if (quest || wholeFramed) whole();
        else if (mobileLayout.matches) {
          frameTo([0, 2.03, 0], 7, "Head, chest & belly", false);
          updateCamera(1);
          cameraFlight = null;
          render();
        } else whole();
        style();
        requestFrame();
      } catch (error) {
        clearAtlas(gltf);
        modelLoading = false;
        loaded = false;
        fallback(true);
        $("modelLoading").querySelector("b").textContent =
          "The picture view is ready";
        $("loadProgress").textContent =
          "The 3D atlas could not open. You can still explore every part.";
        $("retryModel").hidden = false;
        $("modelLoading").classList.add("load-failed");
        area
          .closest(".body-stage")
          .querySelector(".stage-footer")
          .prepend($("modelLoading"));
        render();
      }
    }
    illustration.addEventListener("click", (event) => {
      const id = event.target.closest("[data-illustration]")?.dataset
        .illustration;
      if (parts[id]) select(id);
    });
    $("turnLeft").addEventListener("click", () => turn(-0.42));
    $("turnRight").addEventListener("click", () => turn(0.42));
    $("resetView").addEventListener("click", () => {
      stopVoice();
      whole();
    });
    $("focusPart").addEventListener("click", () => {
      stopVoice();
      focus();
    });
    $("zoomIn").addEventListener("click", () => zoom(0.86));
    $("zoomOut").addEventListener("click", () => zoom(1.16));
    $("insideView").addEventListener("click", () => {
      stopVoice();
      if (lungDetail) {
        lungDetail = false;
        inside = false;
        experimentStep = -1;
        resetExperiment();
        renderExperiment();
        focus();
        return;
      }
      inside = !inside;
      if (selected === "heart") {
        experimentStep = -1;
        resetExperiment();
        renderExperiment();
        focus();
        if (mobileLayout.matches)
          document
            .querySelector(".body-stage")
            .scrollIntoView({ block: "start", behavior: "instant" });
      }
      style();
    });
    $("airSacs").addEventListener("click", () => {
      if (!loaded || lost || selected !== "lungs" || !lungLab) return;
      stopVoice();
      lungDetail = true;
      inside = true;
      experimentStep = -1;
      resetExperiment();
      renderExperiment();
      focus();
      if (mobileLayout.matches)
        document
          .querySelector(".body-stage")
          .scrollIntoView({ block: "start", behavior: "instant" });
    });
    $("isolatePart").addEventListener("click", () => {
      stopVoice();
      isolated = !isolated;
      if (isolated && !closeup) focus();
      style();
    });
    $("autoRotate").addEventListener("click", () => {
      stopVoice();
      turning = !turning;
      if (turning && paused) pause();
      viewTools();
      requestFrame();
    });
    $("autoRotate").hidden = motion.matches;
    $("retryModel").addEventListener("click", () => {
      stopVoice();
      loadAtlas();
    });
    canvas.addEventListener("keydown", (event) => {
      const map = {
        ArrowLeft: () => turn(-0.42),
        ArrowRight: () => turn(0.42),
        "+": () => zoom(0.86),
        "=": () => zoom(0.86),
        "-": () => zoom(1.16),
        Home: whole,
      };
      if (map[event.key]) {
        event.preventDefault();
        map[event.key]();
      }
    });
    try {
      if (!window.THREE || !THREE.GLTFLoader) throw Error("No WebGL");
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.localClippingEnabled = true;
      world = new THREE.Scene();
      lungLab = window.BodyLungDetail?.create(THREE);
      if (lungLab) world.add(lungLab.group);
      camera = new THREE.PerspectiveCamera(38, 1, 0.05, 80);
      camera.position.set(0, 0.12, 13.1);
      world.add(new THREE.HemisphereLight(0xe8f3ff, 0x483322, 0.65));
      for (const [color, intensity, position] of [
        [0xffeadb, 1.45, [-4, 6, 7]],
        [0xd3e6ff, 0.45, [4, 1, 5]],
        [0xa9cee8, 0.8, [3, 5, -5]],
      ]) {
        const light = new THREE.DirectionalLight(color, intensity);
        light.position.set(...position);
        world.add(light);
      }
      // A soft grounding shadow gives the atlas a stable place in the scene.
      const shadowCanvas = document.createElement("canvas");
      shadowCanvas.width = 128;
      shadowCanvas.height = 128;
      const ctx = shadowCanvas.getContext("2d"),
        gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gradient.addColorStop(0, "rgba(0,0,0,.55)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 1.8),
        new THREE.MeshBasicMaterial({
          map: new THREE.CanvasTexture(shadowCanvas),
          transparent: true,
          depthWrite: false,
        }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0, -3.93, 0);
      world.add(shadow);
      controls = new THREE.OrbitControls(camera, canvas);
      controls.target.set(0, 0.12, 0);
      controls.enablePan = false;
      controls.enableDamping = false;
      controls.minDistance = 7;
      controls.maxDistance = 18;
      controls.minPolarAngle = 0.65;
      controls.maxPolarAngle = 2.45;
      controls.addEventListener("change", render);
      controls.addEventListener("start", () => {
        stopVoice();
        cameraFlight = null;
        turning = false;
        controls.minDistance = closeup ? 0.8 : 7;
        viewTools();
      });
      const fingers = window.Fingers(); // hand.js: a thumb that only lies there blocks no tap, and the body's controls do not see it.
      window.Fingers.calm(canvas);
      const ray = new THREE.Raycaster();
      canvas.addEventListener("pointerdown", (event) => {
        if (event.isPrimary) fingers.clear();
        if (event.button === 0) fingers.down(event.pointerId, event.clientX, event.clientY, event.timeStamp, event.pointerType === "touch" ? Math.max(event.width, event.height) : 0);
      });
      canvas.addEventListener("pointermove", (event) => fingers.move(event.pointerId, event.clientX, event.clientY));
      canvas.addEventListener("pointerup", (event) => {
        const up = fingers.up(event.pointerId, event.timeStamp),
          tap = up.tap && up.went < 8;
        if (!tap || !loaded || lost) return;
        const r = canvas.getBoundingClientRect();
        world.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        ray.setFromCamera(
          new THREE.Vector2(
            ((event.clientX - r.left) / r.width) * 2 - 1,
            (-(event.clientY - r.top) / r.height) * 2 + 1,
          ),
          camera,
        );
        if (lungDetail) {
          if (ray.intersectObjects(lungLab.pickables, false).length)
            chooseLungStep(1);
          return;
        }
        const hit = ray.intersectObjects(
          meshes.filter(
            (mesh) =>
              parts[mesh.userData.part] &&
              mesh.visible &&
              mesh.material.opacity > 0.32,
          ),
          false,
        )[0];
        if (
          inside &&
          selected === "heart" &&
          hit?.object.userData.role === "chamber"
        ) {
          const index = heartRooms.findIndex(
            (room) => room.id === hit.object.userData.structure,
          );
          if (index >= 0) chooseHeartRoom(index);
        } else if (hit && !(inside && hit.object.userData.part === selected))
          select(hit.object.userData.part);
      });
      canvas.addEventListener("pointercancel", (event) => fingers.up(event.pointerId, event.timeStamp, true));
      canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        lost = true;
        cancelAnimationFrame(raf);
        raf = 0;
        resetExperiment();
        experimentStep = -1;
        renderExperiment();
        stopVoice();
        turning = false;
        fallback(true);
        render();
      });
      canvas.addEventListener("webglcontextrestored", () => {
        stopVoice();
        lost = false;
        fallback(!loaded);
        resize();
        if (loaded && experimentStep >= 0) restoreExperiment();
        else if (pendingFocus) focus();
        else whole();
        requestFrame();
      });
      resize();
      loadAtlas();
    } catch (error) {
      renderer?.dispose();
      renderer = null;
      $("modelLoading").hidden = true;
      fallback(true);
      render();
    }
    new ResizeObserver(resize).observe(area);
    document.addEventListener("visibilitychange", () => {
      hidden = document.hidden;
      if (hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (action && !paused) {
          updateAction(1);
          action = null;
        }
        turning = false;
        if (cameraFlight) {
          updateCamera(1);
          cameraFlight = null;
        }
        runners.forEach((dot) => (dot.visible = false));
        viewTools();
      } else {
        resize();
        requestFrame();
      }
    });
    motion.addEventListener("change", () => {
      cancelAnimationFrame(raf);
      raf = 0;
      turning = false;
      $("autoRotate").hidden = motion.matches;
      if (motion.matches) finishMotion();
      render();
      requestFrame();
    });
    return {
      // UI changes share one frame. Explicit rendering stays available for
      // preview capture and inspection, including with motion paused.
      render: () => render(true),
      invalidate: () => render(),
      setSystem: () => {
        resetExperiment();
        style();
        render();
      },
      refreshVisibility: style,
      select: () => {
        turning = false;
        style();
        render();
      },
      focus,
      whole,
      experiment: play,
      resetExperiment,
      setPaused(value) {
        if (value) {
          if (action) action.pausedAt = performance.now();
          if (cameraFlight) {
            updateCamera(1);
            cameraFlight = null;
          }
          cancelAnimationFrame(raf);
          raf = 0;
        } else {
          if (action?.pausedAt) {
            action.start += performance.now() - action.pausedAt;
            delete action.pausedAt;
          }
          requestFrame();
        }
        render();
      },
      get ready() {
        return loaded && !!renderer && !lost;
      },
      get camera() {
        return camera;
      },
      get pose() {
        return {
          lungExpansion,
          armAngle,
          bladderFill,
          animating: !!action,
          airSacs: lungLab?.state,
          heartScale: heart?.scale.x || 1,
          bicepsLength: (biceps?.scale.y || 1) * 0.46,
          tricepsLength: (triceps?.scale.y || 1) * 0.38,
        };
      },
      get view() {
        return {
          target: controls?.target.toArray(),
          distance:
            camera && controls
              ? camera.position.distanceTo(controls.target)
              : 0,
          moving: !!cameraFlight,
          isolated,
          turning,
        };
      },
      get atlas() {
        return {
          meshes: meshes.length,
          triangles: meshes.reduce(
            (n, m) => n + (m.geometry.index?.count || 0) / 3,
            0,
          ),
          sourceIds: meshes.flatMap((m) => m.userData.sources || []),
          anchors: Object.fromEntries(
            Object.entries(anchors).map(([id, v]) => [id, v.toArray()]),
          ),
          views,
          chambers: heartRooms.map((room) => ({
            id: room.id,
            name: room.name,
            ...chamberViews[room.id],
          })),
        };
      },
    };
  }
  // After five quiet seconds the hand shows one thing to do, once: a part he has not looked at yet. Never in a challenge, where it would have to be the answer.
  window.Hand?.once(() => (!$("questCard").hidden || document.querySelector("dialog[open]") ? null : window.Hand.seen("#organRibbon [data-part]:not(.visited)") || window.Hand.seen("#organRibbon [data-part]")));
})();
