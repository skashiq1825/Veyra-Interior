gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis();

lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// tab wapas aane par auto-refresh band
ScrollTrigger.config({
  autoRefreshEvents: "DOMContentLoaded,load,resize"
});

// jab bhi ScrollTrigger refresh ho, Lenis bhi height dobara naape
ScrollTrigger.addEventListener("refresh", () => lenis.resize());

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) lenis.resize();
});


const holder =
  document.querySelector(".popup-image-holder");


const COLS = 8;
const ROWS = 6;

const TOTAL_TILES =
  COLS * ROWS;

const RENDER_DURATION = 2500;




const tiles = [];

for (let i = 0; i < TOTAL_TILES; i++) {

  const tile =
    document.createElement("div");

  tile.classList.add("render-tile");

  holder.appendChild(tile);

  tiles.push(tile);
}



const holderWidth =
  holder.offsetWidth;

const holderHeight =
  holder.offsetHeight;



const tileWidth =
  holderWidth / COLS;

const tileHeight =
  holderHeight / ROWS;



tiles.forEach((tile, index) => {

  const col =
    index % COLS;

  const row =
    Math.floor(index / COLS);


  tile.style.width =
    `${tileWidth}px`;

  tile.style.height =
    `${tileHeight}px`;

  tile.style.left =
    `${col * tileWidth}px`;

  tile.style.top =
    `${row * tileHeight}px`;

});

function shuffle(array) {

  for (
    let i = array.length - 1;
    i > 0;
    i--
  ) {

    const j =
      Math.floor(
        Math.random() * (i + 1)
      );


    [
      array[i],
      array[j]
    ] = [
        array[j],
        array[i]
      ];

  }

  return array;
}



function renderHolderImage() {

  return new Promise((resolve) => {

    gsap.delayedCall(0.05, () => {




      const order = [];

      for (
        let i = 0;
        i < TOTAL_TILES;
        i++
      ) {

        order.push(i);

      }

      shuffle(order);




      let rendered = 0;

      const startTime =
        performance.now();




      function renderFrame(currentTime) {




        const elapsed =
          currentTime - startTime;




        const timeProgress =
          Math.min(
            elapsed / RENDER_DURATION,
            1
          );



        const progress =
          1 -
          Math.pow(
            1 - timeProgress,
            3
          );



        const target =
          Math.min(
            Math.ceil(
              progress *
              TOTAL_TILES
            ),
            TOTAL_TILES
          );




        while (
          rendered < target
        ) {

          const tile =
            tiles[
            order[rendered]
            ];


          tile.classList.add(
            "rendered"
          );


          rendered++;

        }



        const blur =
          7 -
          (7 * progress);




        const grayscale =
          0.8 -
          (0.8 * progress);


        holder.style.filter =
          `blur(${blur}px) grayscale(${grayscale})`;




        if (
          timeProgress < 1
        ) {

          requestAnimationFrame(
            renderFrame
          );

          return;

        }




        tiles.forEach(tile => {

          tile.classList.remove(
            "current"
          );

          tile.classList.add(
            "rendered"
          );

          tile.style.opacity =
            "0";

        });




        holder.style.filter =
          "none";



        resolve();

      }


      requestAnimationFrame(
        renderFrame
      );

    });

  });

}
function firstAnimation() {

  return new Promise(resolve => {

    var namesideanimationtimeline = gsap.timeline({
      onComplete: resolve
    });

    namesideanimationtimeline.from(".namebox-left span", {
      y: 90,
      stagger: 0.05,
      duration: 0.3,
      delay:1
    });
    namesideanimationtimeline.from(".namebox-right span", {
      y: 90,
      stagger: 0.05,
      duration: 0.3
    }, "<0.3");

    namesideanimationtimeline.from(".loading-name-box", {
      gap: "2vw",
      duration: 1,
      ease: "power2.out"
    });
    namesideanimationtimeline.from(".popup-image-holder", {
      scale: "0",
      opacity: 0,
      duration: 0.5,
      ease: "power2.out"

    }, "<0.1");

  });

}


// paused gsap.from: nav turant chhup jaata hai, animation baad mein chalegi
const navReveal = gsap.from("nav:not(.menupagenav)", {
  y: -70,
  opacity: 0,
  duration: 0.8,
  ease: "power2.out",
  paused: true
});

async function startLoader() {

  await firstAnimation();
  await renderHolderImage();

  // image ruki hui hai, ab 3D banao
  await window.VEYRA?.boot3D?.();
  gsap.set(".hero-sec", { opacity: 0 });

  const loadingtimeline = gsap.timeline({
    onComplete: () => {
      window.VEYRA?.show3D?.();
      // 3D reveal ke baad nav aaye
      gsap.delayedCall(1, () => navReveal.play());
    }
  });

  loadingtimeline.to(".loadingpage", {
    y: "-120%",
    rotate: "-9deg",
    duration: 1,
    delay: 0.5,
    ease: "linear"
  });
  loadingtimeline.from(".hero-sec", {
    duration: 0.7,
    opacity: 0,
    ease: "power2.in"
  }, "<0.2");
}





startLoader();

var menu = document.querySelector(".menu");
var menupage = document.querySelector(".menu-page");
var closemenu = document.querySelector(".close-menu");
var menutimeline = gsap.timeline();


var menucount = 0;
menu.addEventListener("click", () => {

  menutimeline.to(menupage, {
    width: "100%",
    opacity: 1,
    duration: 1.6,
    ease: "power2.out"


  })
  menutimeline.from(".contactinteraction", {
    scale: "0",
    opacity: 1,
    duration: 0.8,
    ease: "power2.out"


  }, "<0.6")
  menutimeline.from(".aboutinteraction", {
    scale: "0",
    opacity: 1,
    duration: 0.8,
    ease: "power2.out"


  }, "<0.2")
  menutimeline.from(".projectinteraction", {
    scale: "0",
    opacity: 1,
    duration: 0.8,
    ease: "power2.out"


  }, "<0.2")



})

closemenu.addEventListener("click", () => {




  menutimeline.to(menupage, {
    width: "0%",
    opacity: 1,
    duration: 1.6,
    ease: "power2.out"


  })

})


var infotl = gsap.timeline({
  scrollTrigger: {
    trigger: ".information",
    start: "top 30%",
    end: "top -40%",

    scrub: true,

  }
});
infotl.to(".info-image img", {
  top: "-100%",
  filter: "saturate(0)"
});

gsap.from(".info-txt-box span", {
  y: 30,
  opacity: 0,
  stagger: 0.05,
  scrollTrigger: {
    trigger: ".info-txt-box",
    start: "top 40%",
    end: "top -30%",

    scrub: true,

  }

});

gsap.to(".informationpage2 p", {

})

const imageBoxes = document.querySelectorAll(".infopageimage");

imageBoxes.forEach((box) => {

  const image = box.querySelector("img");

  const infopage2tl = gsap.timeline({
    scrollTrigger: {
      trigger: box,
      start: "top bottom",
      end: "bottom top",
      scrub: true,

    }
  });


  infopage2tl.to(box, {
    yPercent: -100,
    ease: "none"
  });


  infopage2tl.fromTo(
    image,
    {
      yPercent: -37.5
    },
    {
      yPercent: 0,
      ease: "none"
    },
    "<"
  );

});

gsap.to(".services", {
  scrollTrigger: {
    trigger: ".services",
    pin: true,
    scrub: true,
    start: "top top",
    end: "+=1900"
  }
})

var servicetimeline = gsap.timeline({
  scrollTrigger: {
    trigger: ".services",
    start: "top top",
    end: "+=1800",
    // markers:true,
    scrub: true

  }
})

servicetimeline.to(".pro1", {
  rotate: "-10deg",
  width: "60%",
  height: "60%",
  duration: 1,
  delay:1
});
servicetimeline.to(".pro1 img", {
  filter: "saturate(0.2)",

}, "<");
servicetimeline.to(".service-txt-box1",{
  y:-30,
  opacity:0,
  duration:0.3

},"<")
servicetimeline.from(".service-txt-box2",{
  y:30,
  opacity:0,
  duration:0.8

},"<0.3")

servicetimeline.to(".spro2", {
  top: "50%",
  transform: "translate(-50%,-50%)",
  duration: 1

}, "< -0.3")

servicetimeline.to(".pro2", {
  rotate: "-10deg",
  width: "60%",
  height: "60%",

  duration: 1,
  delay:1

})
servicetimeline.to(".pro2 img", {
  filter: "saturate(0.2)",

}, "<");
servicetimeline.to(".service-txt-box2",{
  y:-30,
  opacity:0,
  duration:0.3

},"<")

servicetimeline.from(".service-txt-box3",{
  y:30,
  opacity:0,
  duration:0.5

},"<0.3")

servicetimeline.to(".spro3", {
  top: "50%",
  transform: "translate(-50%,-50%)",
  duration: 1,
  

}, "< -0.3")
// servicetimeline.to(".pro3",{
//   rotate:"-10deg",
//   scale:"0.5",
//   transform:"translate(-50%,-50%",
//   duration:1

// })

var projectoverviewtimeline = gsap.timeline({
  scrollTrigger: {
    trigger: ".page-project-overview",
    start: "top top",
    end: "bottom 65%",
    pin: ".projectoverviewdescription-box",
    scrub: 1,
    // markers: true
  }
});
if (window.innerWidth > 600) {
    

 projectoverviewtimeline.from(".pos1first", {

stagger:"0.05",
y:30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
}, 0);

   projectoverviewtimeline.to(".pos1first", {


y:-30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
}, );

 projectoverviewtimeline.from(".pos1second", {

stagger:"0.05",
y:30,
opacity:0,
  duration: 0.5,
  ease: "power2.out",
  color: "#342617",

});

   projectoverviewtimeline.to(".pos1second", {


y:-30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
});

 projectoverviewtimeline.from(".pos1third", {

stagger:"0.05",
y:30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
});





} else {
    projectoverviewtimeline.from(".pos1first", {

stagger:"0.06",
y:30,
opacity:0,
  duration: 0.3,
  ease: "power2.out"
}, 0);

   projectoverviewtimeline.to(".pos1first", {


y:-30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
}, );

 projectoverviewtimeline.from(".pos1second", {

stagger:"0.05",
y:30,
opacity:0,
  duration: 0.5,
  ease: "power2.out",
  color: "#342617",

});

   projectoverviewtimeline.to(".pos1second", {


y:-30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
});

 projectoverviewtimeline.from(".pos1third", {

stagger:"0.05",
y:30,
opacity:0,
  duration: 0.5,
  ease: "power2.out"
});
}





const horizontalpage = document.querySelector(".horizontal-projectpage");


var horizontaltxttimeline = gsap.timeline({
  scrollTrigger: {
    trigger: horizontalpage,
    start: "top 50%",
    end: "top 10%",
    // markers: true,
    scrub: true,
   
  }
})
horizontaltxttimeline.from(".default-txt h4",{
opacity:0,
y:30,
stagger:"0.3"
})
horizontaltxttimeline.from(".default-txt h1",{
opacity:0,
y:30,
stagger:"0.3"
})

var horizontalpagetimeline = gsap.timeline({
  scrollTrigger: {
    trigger: horizontalpage,
    start: "top top",
    end: "+=4000",
    // markers: true,
    scrub: true,
    pin: horizontalpage
  }
})

horizontalpagetimeline.to(".horizontaldefault", {
  filter: "saturate(0)",
  duration: 0.25
})

horizontalpagetimeline.to(".horizontaldefault", {

  rotate: "-10deg",
  left: "-100%",
  bottom: "-25%",
  duration: 1


},"<")


horizontalpagetimeline.to(".hpp1", {
  // rotate:"-10deg",
  width: "100%",
  height: "100%",
  left: "0%",
  bottom: "0%",
  // left:"-100%",
  duration: 0.6

}, "<")
horizontalpagetimeline.to(".hpp1", {
  filter: "saturate(0)",
  duration: 0.25
})

horizontalpagetimeline.to(".hpp1", {
  rotate: "-10deg",
  left: "-100%",
  bottom: "-25%",
  duration: 1
}, "<")



horizontalpagetimeline.to(".hpp2", {
  // rotate:"-10deg",
  width: "100%",
  height: "100%",
  left: "0%",
  bottom: "0%",
  // left:"-100%",
  duration: 0.6

}, "<")
horizontalpagetimeline.to(".hpp2", {
  filter: "saturate(0)",
  duration: 0.25
})
horizontalpagetimeline.to(".hpp2", {

  rotate: "-10deg",
  left: "-100%",
  bottom: "-25%",
 

  duration: 1


},"<")





horizontalpagetimeline.to(".hpp3", {
  // rotate:"-10deg",
  width: "100%",
  height: "100%",
  left: "0%",
  bottom: "0%",
  // left:"-100%",
  duration: 0.6

}, "<")



const pipConfigs = [{ elem: document.querySelector(".poimage1") }, { elem: document.querySelector(".poimage2") }, { elem: document.querySelector(".poimage3") }, { elem: document.querySelector(".poimage4") }, { elem: document.querySelector(".poimage5") }]; pipConfigs.forEach((cfg) => { if (!cfg.elem) return; gsap.set(cfg.elem, { filter: "saturate(0)",opacity:"0.4" }); gsap.to(cfg.elem, { filter: "saturate(1)",opacity:"1", ease: "none", scrollTrigger: { trigger: cfg.elem, start: "top 60%", end: "+=300", scrub: true } }); });




var lastproj = gsap.timeline({
  scrollTrigger:{
    start:"top 60%",
    end:"top 0%",
    scrub:1,
    // markers:true,
    trigger:" .last-project-des"
  }
})
lastproj.from(".last-proj-des-paras h6",{
  opacity:0,
  y:30,
  // duration:0.3,
  
})
lastproj.from(".last-proj-des-paras h5",{
  opacity:0,
  y:30,
  // duration:0.3,
  
})
lastproj.from(".viewbutton",{
  opacity:0,
  y:30,
  // duration:0.3,
  
})
var firstcard = document.querySelector(".first-card");
var secondcard = document.querySelector(".second-card");
var thirdcard = document.querySelector(".third-card");
var fourthcard = document.querySelector(".fourth-card");
var moodboardtime = gsap.timeline({
  scrollTrigger: {
      trigger: ".behance-sec",
      start: "top 50%",
      end: "top 100%",
      // markers: true
  }
});

moodboardtime.to(".card", {
  top: "10%",
  opacity:1,
  duration: 0.3,
  stagger: 0.1
});

if (window.innerWidth > 599) {

  moodboardtime.to(".first-card", {
    width: "20vw",
    height: "30vw",
    duration: 0.3
  }, "<");const cards = [firstcard, secondcard, thirdcard, fourthcard];
let reveal;

fourthcard.addEventListener("mouseenter", () => {
  if (reveal) return; // baar-baar hover par naya timeline na bane

  reveal = gsap.timeline();
 const pad = window.innerWidth * 0.04;
const screenW = document.documentElement.clientWidth; // bina scrollbar ke
const cardW = firstcard.offsetWidth;
const gap = (screenW - 2 * pad - cardW) / 3;

reveal.to(cards, {
  left: (i) => `${pad + i * gap}px`,
  top: firstcard.offsetTop, // sabka top pehle card jaisa
  x: 0,
  y: 0,
  xPercent: 0,
  yPercent: 0,
  rotation: 0,
  duration: 0.5,
  ease: "power2.inOut",
  stagger: 0.05
});
});

}






gsap.from(".moodboard-txt span", {
  opacity: 0,
  y: -100,
  duration: 0.2,
  // stagger: 0.1,
  scrollTrigger: {
      trigger: ".moodboard-txt",
      start: "top 92%",
      end: "+=400",
      // markers:true,
      scrub:1

  }
});

const expCards = gsap.utils.toArray(".exp-card");

const expTimeline = gsap.timeline({
    scrollTrigger: {
        trigger: ".experience-page",
        start: "top 50%",
        end: "top 100%",
        toggleActions: "play none none reverse"
    }
});

expTimeline.to(expCards, {
    top: "5%",
    opacity: 1,
    duration: 0.5,
    stagger: 0.15,
    ease: "power2.out"
});

let expSpread;
let expIsOpened = false;

if (window.innerWidth > 599) {

    expCards.forEach((card) => {

        card.addEventListener("mouseenter", () => {

            if (expIsOpened) return;
            expIsOpened = true;

         const screenW = document.documentElement.clientWidth;
const cardW = expCards[0].offsetWidth;
const gap = window.innerWidth * 0.04;            // 4vw, pichhle cards jaisa
const total = expCards.length * cardW + (expCards.length - 1) * gap;
const start = (screenW - total) / 2;             // group center mein

expSpread = gsap.timeline();

expSpread.to(expCards, {
    left: (i) => `${start + i * (cardW + gap)}px`,
    x: 0,
    y: 0,
    xPercent: 0,
    yPercent: 0,
    rotation: 0,
    duration: 0.7,
    ease: "power3.out"
});

        });

    });

}

if (window.matchMedia("(max-width: 600px)").matches) {

// ==========================================
// CARD DECK
// ==========================================

const cardNodes = [
    document.querySelector(".first-card"),
    document.querySelector(".second-card"),
    document.querySelector(".third-card"),
    document.querySelector(".fourth-card")
].filter(Boolean);


// Current logical order
// index 0 = TOP CARD
let cardOrder = [...cardNodes];


// ==========================================
// CONFIG
// ==========================================

const swipeThreshold = 20;

const rotationMultiplier = 0.2;
const maxDragRotation = 15;

const stackYOffset = 16;
const stackScaleStep = 0.04;


// ==========================================
// SAVE ORIGINAL CSS ROTATION
// ==========================================

const cardBaseRotation = new Map();


function getCardRotation(card) {

    const style = getComputedStyle(card);

    const cssRotate = style.rotate;

    if (
        cssRotate &&
        cssRotate !== "none" &&
        cssRotate !== "0deg"
    ) {

        const match = cssRotate.match(/(-?[\d.]+)deg/);

        if (match) {
            return parseFloat(match[1]);
        }
    }

    const transform = style.transform;

    if (
        transform &&
        transform !== "none"
    ) {

        const matrix = new DOMMatrix(transform);

        return (
            Math.atan2(matrix.b, matrix.a) *
            (180 / Math.PI)
        );
    }

    return 0;
}


// Save original rotations
cardNodes.forEach(card => {

    cardBaseRotation.set(
        card,
        getCardRotation(card)
    );

});


// ==========================================
// POINTER STATE
// ==========================================

const pointerData = {

    isDown: false,

    startX: 0,
    startY: 0,

    deltaX: 0,
    deltaY: 0,

    card: null,

    pointerId: null

};


// ==========================================
// LAYOUT CARD STACK
// ==========================================

function layoutCardStack(animate = true) {

    cardOrder.forEach((card, index) => {

        const scale =
            1 - index * stackScaleStep;

        const y =
            index * stackYOffset;

        const rotation =
            index === 0
                ? 0
                : (
                    cardBaseRotation.get(card) || 0
                );

        gsap.to(card, {

            xPercent: -50,

            x: 0,

            y: y,

            scale: scale,

            rotation: rotation,

            zIndex: 100 - index,

            duration: animate ? 0.35 : 0,

            ease: "power3.out"

        });

    });

}


// ==========================================
// INITIAL GSAP SETUP
// ==========================================

cardNodes.forEach(card => {

    gsap.set(card, {

        xPercent: -50,

        x: 0,

        y: 0,

        scale: 1,

        rotation:
            cardBaseRotation.get(card) || 0,

        transformOrigin: "50% 50%"

    });

});


// Initial stack
layoutCardStack(false);


// ==========================================
// ATTACH DRAG TO TOP CARD
// ==========================================

function attachDragToTopCard() {

    detachDragFromAllCards();

    const topCard = cardOrder[0];

    if (!topCard) return;

    topCard.style.touchAction = "none";

    topCard.addEventListener(
        "pointerdown",
        handlePointerDown
    );

}


// ==========================================
// DETACH DRAG FROM ALL CARDS
// ==========================================

function detachDragFromAllCards() {

    cardNodes.forEach(card => {

        card.removeEventListener(
            "pointerdown",
            handlePointerDown
        );

    });

}


// ==========================================
// POINTER DOWN
// ==========================================

function handlePointerDown(e) {

    if (pointerData.isDown) return;

    if (
        e.button !== undefined &&
        e.button !== 0
    ) {
        return;
    }

    const card = cardOrder[0];

    if (!card) return;

    pointerData.isDown = true;

    pointerData.startX = e.clientX;
    pointerData.startY = e.clientY;

    pointerData.deltaX = 0;
    pointerData.deltaY = 0;

    pointerData.card = card;

    pointerData.pointerId = e.pointerId;

    try {

        card.setPointerCapture(e.pointerId);

    } catch (error) {}


    document.addEventListener(
        "pointermove",
        handlePointerMove,
        { passive: false }
    );

    document.addEventListener(
        "pointerup",
        handlePointerUp
    );

    document.addEventListener(
        "pointercancel",
        handlePointerUp
    );

}


// ==========================================
// POINTER MOVE
// ==========================================

function handlePointerMove(e) {

    if (
        !pointerData.isDown ||
        !pointerData.card
    ) {
        return;
    }

    e.preventDefault();

    const card = pointerData.card;

    pointerData.deltaX =
        e.clientX - pointerData.startX;

    pointerData.deltaY =
        e.clientY - pointerData.startY;


    let dragRotation =
        pointerData.deltaX * rotationMultiplier;

    dragRotation =
        gsap.utils.clamp(
            -maxDragRotation,
            maxDragRotation,
            dragRotation
        );


    gsap.set(card, {

        xPercent: -50,

        x: pointerData.deltaX,

        y: pointerData.deltaY * 0.18,

        rotation: dragRotation,

        scale: 1

    });

}


// ==========================================
// POINTER UP
// ==========================================

function handlePointerUp() {

    if (!pointerData.isDown) return;

    pointerData.isDown = false;


    document.removeEventListener(
        "pointermove",
        handlePointerMove
    );

    document.removeEventListener(
        "pointerup",
        handlePointerUp
    );

    document.removeEventListener(
        "pointercancel",
        handlePointerUp
    );


    const card = pointerData.card;

    const deltaX = pointerData.deltaX;

    const deltaY = pointerData.deltaY;

    if (!card) return;


    // ======================================
    // SWIPE SUCCESS
    // ======================================

    if (Math.abs(deltaX) >= swipeThreshold) {

        const direction =
            deltaX > 0 ? 1 : -1;

        const offscreenX =
            direction * window.innerWidth * 1.3;


        gsap.to(card, {

            xPercent: -50,

            x: offscreenX,

            y: deltaY * 0.18,

            rotation: direction * maxDragRotation,

            scale: 1,

            duration: 0.4,

            ease: "power3.in",

            onComplete: () => {

                const movedCard = cardOrder.shift();

                cardOrder.push(movedCard);

                const bottomIndex =
                    cardOrder.length - 1;

                const originalRotation =
                    cardBaseRotation.get(movedCard) || 0;


                gsap.set(movedCard, {

                    xPercent: -50,

                    x: 0,

                    y: bottomIndex * stackYOffset,

                    scale:
                        1 - bottomIndex * stackScaleStep,

                    rotation: originalRotation,

                    zIndex: 100 - bottomIndex

                });


                layoutCardStack(true);

                attachDragToTopCard();

            }

        });

    }


    // ======================================
    // SWIPE FAILED
    // ======================================

    else {

        gsap.to(card, {

            xPercent: -50,

            x: 0,

            y: 0,

            scale: 1,

            rotation: 0,

            duration: 0.4,

            ease: "elastic.out(1, 0.6)"

        });

    }


    pointerData.card = null;

}


// ==========================================
// START DECK
// ==========================================

attachDragToTopCard();

}

console.log("Spotlight script reached!");

// ===== HPP1 / HPP2 / HPP3 : gooey liquid reveal =====
const gooNoise = (() => {
    const h = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
    const mix = (a, b, t) => a + (b - a) * t;
    return (x, y, z) => {
        const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
        let u = x - X, v = y - Y, w = z - Z;
        u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
        const layer = (k) => mix(mix(h(X, Y, k), h(X + 1, Y, k), u), mix(h(X, Y + 1, k), h(X + 1, Y + 1, k), u), v);
        return mix(layer(Z), layer(Z + 1), w) * 2 - 1;
    };
})();

// mouse ki screen position; scroll se yeh nahi badalti, page badalta hai
let gooMouse = null;
const gooTrack = (e) => { gooMouse = { x: e.clientX, y: e.clientY }; };
window.addEventListener("pointermove", gooTrack, { passive: true });
window.addEventListener("pointerdown", gooTrack, { passive: true });
window.addEventListener("pointerup", (e) => { if (e.pointerType === "touch") gooMouse = null; });
window.addEventListener("pointercancel", () => { gooMouse = null; });
document.documentElement.addEventListener("pointerleave", () => { gooMouse = null; });

document.querySelectorAll(".hppbottomimgbox").forEach((box) => {

    const source = box.querySelector(".hpp-reveal");

    if (!source) {
        console.log("Reveal element missing!");
        return;
    }

    // model image aur filter CSS se hi uthaye jaate hain
    const style = getComputedStyle(source);
    const img = new Image();
    img.src = style.backgroundImage.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
    source.style.display = "none";

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:10;";
    canvas.style.filter = style.filter;
    box.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const mask = document.createElement("canvas");
    const mctx = mask.getContext("2d");

    // box ke 3 kone: inse rotate / slide hote page pe bhi sahi jagah nikalti hai
    const corners = [["0", "0"], ["100%", "0"], ["0", "100%"]].map(([l, t]) => {
        const dot = document.createElement("i");
        dot.style.cssText = `position:absolute;left:${l};top:${t};width:0;height:0;pointer-events:none;`;
        box.appendChild(dot);
        return dot;
    });

    let sx = 0, sy = 0, size = 0, last = performance.now();

    function draw(now) {
        requestAnimationFrame(draw);
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        // har frame check: cursor ke neeche abhi yeh box hai ya nahi
        const hover = !!gooMouse && box.contains(document.elementFromPoint(gooMouse.x, gooMouse.y));
        if (!hover && size === 0) return;
        if (gooMouse) {
            if (size === 0) { sx = gooMouse.x; sy = gooMouse.y; }
            sx += (gooMouse.x - sx) * 0.12;
            sy += (gooMouse.y - sy) * 0.12;
        }
        size = Math.max(0, Math.min(1, size + (hover ? dt / 0.8 : -dt / 0.7)));
        const w = box.clientWidth, hgt = box.clientHeight;
        if (canvas.width !== w || canvas.height !== hgt) { canvas.width = w; canvas.height = hgt; }
        ctx.clearRect(0, 0, w, hgt);

        // screen position ko box ke andar ki position mein badlo
        const [o, r, b] = corners.map((c) => c.getBoundingClientRect());
        const ux = r.left - o.left, uy = r.top - o.top, vx = b.left - o.left, vy = b.top - o.top;
        const det = ux * vy - uy * vx;
        if (!det) return;
        const dx = sx - o.left, dy = sy - o.top;
        const x = ((dx * vy - dy * vx) / det) * w;
        const y = ((ux * dy - uy * dx) / det) * hgt;

        if (size > 0 && img.naturalWidth) {
            // blob ka size: 0.08 badhao to bada, ghatao to chhota
            const R = Math.max(70, w * 0.08); // poora size, noise aur mask isi pe fixed
            const ease = size * size * (3 - 2 * size); // 0 se 1
            const reach = R * 1.7;
            const cell = Math.max(2, reach / 90); // mask ka ek pixel
            const n = Math.ceil((reach * 2) / cell);
            mask.width = mask.height = n;
            const data = mctx.createImageData(n, n);
            const t = now / 1400;
            const left = x - reach, top = y - reach;

            for (let j = 0; j < n; j++) {
                for (let i = 0; i < n; i++) {
                    const px = left + i * cell, py = top + j * cell;
                    let k = Math.max(0, 1 - Math.hypot(px - x, py - y) / (reach * ease));
                    if (!k) continue;
                    k = k * k * (3 - 2 * k);
                    const s = R * 0.55;
                    const noise = gooNoise(px / s, py / s, t) * 0.8 + gooNoise(px / s * 2.1, py / s * 2.1, t * 1.6) * 0.35;
                    const value = k + noise * k * (1 - k * 0.6) * 1.15 * ease; // chhota hote hue kinare shaant
                    data.data[(j * n + i) * 4 + 3] = Math.max(0, Math.min(1, (value - 0.46) / 0.08)) * 255;
                }
            }
            mctx.putImageData(data, 0, 0);
            canvas.style.opacity = Math.min(1, ease * 2.5); // aakhir mein narmi se fade

            ctx.drawImage(mask, left, top, n * cell, n * cell);
            ctx.globalCompositeOperation = "source-in";
            const scale = Math.max(w / img.naturalWidth, hgt / img.naturalHeight); // background-size: cover
            const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
            ctx.drawImage(img, (w - iw) / 2, (hgt - ih) / 2, iw, ih);
            ctx.globalCompositeOperation = "source-over";
        }
    }

    requestAnimationFrame(draw);

});

/* ===== VEYRA ENQUIRY — script.js ke END mein paste karo (ya alag file banake </body> se pehle) ===== */
(function () {
    var wrap = document.querySelector('.letsbeginboxwrapper');
    if (!wrap) return;

    /* ---------- draggable pieces ---------- */
    var board = wrap.querySelector('.en-board');
    if (board) {
        var z = 10;
        var pieces = board.querySelectorAll('.en-piece');

        var setPos = function (p, x, y) {
            x = Math.max(0, Math.min(x, board.clientWidth - p.offsetWidth));
            y = Math.max(0, Math.min(y, board.clientHeight - p.offsetHeight));
            p.style.left = (x / board.clientWidth * 100) + '%';
            p.style.top = (y / board.clientHeight * 100) + '%';
        };

        pieces.forEach(function (p) {
            p.style.left = p.dataset.x + '%';
            p.style.top = p.dataset.y + '%';

            var id = null, sx = 0, sy = 0, ox = 0, oy = 0;

            p.addEventListener('pointerdown', function (e) {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                id = e.pointerId;
                p.setPointerCapture(id);
                ox = p.offsetLeft; oy = p.offsetTop;
                sx = e.clientX; sy = e.clientY;
                p.style.zIndex = ++z;
                p.classList.add('is-drag');
            });
            p.addEventListener('pointermove', function (e) {
                if (id === null) return;
                setPos(p, ox + e.clientX - sx, oy + e.clientY - sy);
            });
            var end = function () { id = null; p.classList.remove('is-drag'); };
            p.addEventListener('pointerup', end);
            p.addEventListener('pointercancel', end);

            // keyboard: arrow keys (Shift = bada step)
            p.addEventListener('keydown', function (e) {
                var s = e.shiftKey ? 40 : 12, dx = 0, dy = 0;
                if (e.key === 'ArrowLeft') dx = -s;
                else if (e.key === 'ArrowRight') dx = s;
                else if (e.key === 'ArrowUp') dy = -s;
                else if (e.key === 'ArrowDown') dy = s;
                else return;
                e.preventDefault();
                p.style.zIndex = ++z;
                setPos(p, p.offsetLeft + dx, p.offsetTop + dy);
            });
        });
    }

    /* ---------- enquiry form ---------- */
    var stamp = wrap.querySelector('.en-stamp');
    var form = wrap.querySelector('.en-form');
    var again = wrap.querySelector('.en-again');
    if (form && stamp) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            // TODO: yahan apna backend jodo (fetch to Formspree / EmailJS / apna API).
            // Abhi sirf "thank you" state dikhata hai.
            stamp.classList.add('is-sent');
        });
        if (again) again.addEventListener('click', function () {
            form.reset();
            stamp.classList.remove('is-sent');
        });
    }
})();

const mainNav = document.querySelector("nav:not(.menupagenav)");

new IntersectionObserver(
  ([entry]) => mainNav.classList.toggle("past-hero", !entry.isIntersecting),
  { rootMargin: "-50% 0px 0px 0px" }
).observe(document.querySelector(".heroo"));
/* ===== DRAG HINT, mouse ke saath ===== */
(() => {
  const hero = document.querySelector(".hero");
  const canvas = document.getElementById("scene");
  if (!hero || !canvas || !matchMedia("(pointer: fine)").matches) return;

  const tip = document.createElement("div");
  tip.className = "drag-cursor";
  tip.textContent = "Drag to look around";
  document.body.appendChild(tip);

  // duration badhaoge toh peeche-peeche zyada der se aayega
  const moveX = gsap.quickTo(tip, "x", { duration: 0.45, ease: "power3" });
  const moveY = gsap.quickTo(tip, "y", { duration: 0.45, ease: "power3" });

  let startX = null, done = false;
  const show = (on) => tip.classList.toggle("is-on", on && !done);

  hero.addEventListener("pointermove", (e) => {
    const x = e.clientX + 18, y = e.clientY + 18;
    if (!tip.classList.contains("is-on")) gsap.set(tip, { x, y });
    moveX(x);
    moveY(y);
    show(!e.target.closest(".panel")); // buttons pe hint nahi

    if (startX !== null && Math.abs(e.clientX - startX) > 20) {
      show(false);
      done = true; // drag kar liya, ab dobara nahi aayega
    }
  });

  canvas.addEventListener("pointerdown", (e) => { startX = e.clientX; });
  window.addEventListener("pointerup", () => { startX = null; });
  hero.addEventListener("pointerleave", () => show(false));
  window.addEventListener("scroll", () => show(false), { passive: true });
})();


/* ===== NAV LETTER ROLL ===== */
document.querySelectorAll(".nav-links a").forEach((a) => {
  const t = [...a.textContent.trim()];
  a.setAttribute("aria-label", t.join(""));
  a.innerHTML =
    '<span class="roll" aria-hidden="true">' +
    t.map((c, i) =>
      `<span class="ch" data-c="${c}" style="--i:${i};--r:${t.length - 1 - i}">${c}</span>`
    ).join("") +
    "</span>";
});
/* ===== BUTTON LETTER ROLL ===== */
(() => {
  const BUTTONS = [
    "button",                 // Wide/Sofa/Close view, Send enquiry, Send another, Try again
    ".viewbutton",            // Explore All Projects
    ".vf-cta",                // Get in Touch
    ".vf-totop",              // Back to top
    ".vf-links a",            // footer links
    ".en-chips label",        // Residential, Commercial...
    ".projectinteraction",    // menu cards
    ".aboutinteraction",
    ".contactinteraction"
  ].join(",");

  document.querySelectorAll(BUTTONS).forEach((host) => {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      // icons aur arrows ko chhod do
      if (n.textContent.trim() && !n.parentElement.closest('[aria-hidden="true"], svg')) {
        nodes.push(n);
      }
    }

    nodes.forEach((node) => {
      const text = node.textContent.replace(/\s+/g, " ").trim();
      const chars = [...text];

      // custom tags isliye, taaki purana "span" wala CSS in pe na lage
      const roll = document.createElement("roll-t");
      roll.setAttribute("aria-hidden", "true");

      chars.forEach((c, i) => {
        const ch = document.createElement("roll-c");
        ch.textContent = c;
        ch.dataset.c = c;
        ch.style.setProperty("--i", i);
        ch.style.setProperty("--o", chars.length - 1 - i);
        roll.appendChild(ch);
      });

      const sr = document.createElement("roll-s"); // screen reader ke liye
      sr.className = "sr-only";
      sr.textContent = text;

      node.replaceWith(sr, roll);
      host.classList.add("has-roll");
    });
  });
})();