document.addEventListener("DOMContentLoaded", () => {
    
    const heroContainer = document.getElementById('hero-container');
    const header = document.getElementById('main-header');
    const tabsContainer = document.getElementById('tabs-container');
    const enterBtn = document.getElementById('enter-btn');
    const welcomeText = document.getElementById('welcome-text'); // Grab the new welcome text

    const textMap = [
        "XXX..................................XXX",
        "X......................................X",
        "X.........................X............X",
        "X.................X.....XXX............X",
        "X.................X......XX............X",
        "X................XX......XX............X",
        "X......XXXXX....XXXXXX...XX...XXX......X",
        "X.....XX....X....XX......XX..X..XX.....X",
        "X.....XX....XX...XX......XX.X...XX.....X",
        "X...........XX...XX......XXX....XX.....X",
        "X.......XXXXXX...XX......XX.....XX.....X",
        "X.....XX....XX...XX......XX.....XX.....X",
        "X....XX.....XX...XX......XX.....XX.....X",
        "X....XX....XXX...XX......XX.....XX.....X",
        "X....XXX..X.XX...XX..X...XX.....XX.....X",
        "X.....XXXX..XXX...XXX...XXXX...XXXX....X",
        "X......................................X",
        "X......................................X",
        "XXX..................................XXX"
    ];

    try {
        const app = new PIXI.Application({
            width: 2000,
            height: 400,
            backgroundAlpha: 0, 
            resolution: 1
        });
        heroContainer.appendChild(app.view);

        const particleContainer = new PIXI.Container();
        app.stage.addChild(particleContainer);
        
        const blockSize = 5; 
        const spacing = 0;   
        const totalSize = blockSize + spacing;

        const allCells = [];
        const unrevealedCells = new Set();
        let activeFrontier = [];

        for (let y = 0; y < textMap.length; y++) {
            const row = textMap[y];
            for (let x = 0; x < row.length; x++) {
                if (row[x] === 'X') {
                    const cell = new PIXI.Graphics();
                    cell.beginFill(0x000000); 
                    cell.drawRect(0, 0, blockSize, blockSize);
                    cell.endFill();

                    cell.x = x * totalSize;
                    cell.y = y * totalSize;
                    cell.alpha = 0; 

                    cell.gridX = x;
                    cell.gridY = y;

                    particleContainer.addChild(cell);
                    allCells.push(cell);
                    unrevealedCells.add(cell);
                }
            }
        }

        const mapWidth = textMap[0].length * totalSize;
        const mapHeight = textMap.length * totalSize;
        particleContainer.x = (app.screen.width - mapWidth) / 2;
        particleContainer.y = (app.screen.height - mapHeight) / 2;

        const islands = [];
        const visitedCells = new Set();

        allCells.forEach(startCell => {
            if (visitedCells.has(startCell)) return;

            const currentIsland = [];
            const queue = [startCell];
            visitedCells.add(startCell);

            while (queue.length > 0) {
                const cell = queue.shift();
                currentIsland.push(cell);

                allCells.forEach(neighbor => {
                    if (!visitedCells.has(neighbor)) {
                        const dx = Math.abs(cell.gridX - neighbor.gridX);
                        const dy = Math.abs(cell.gridY - neighbor.gridY);
                        
                        if (dx <= 1 && dy <= 1) {
                            visitedCells.add(neighbor);
                            queue.push(neighbor);
                        }
                    }
                });
            }
            islands.push(currentIsland);
        });

        islands.sort((a, b) => {
            const minXa = Math.min(...a.map(cell => cell.gridX));
            const minXb = Math.min(...b.map(cell => cell.gridX));
            return minXa - minXb;
        });

        let finishedIslands = 0; 

        islands.forEach(island => {
            const totalJumps = 2; 
            
            function jumpPixel(jumpsLeft) {
                const randomPixel = island[Math.floor(Math.random() * island.length)];
                
                if (jumpsLeft > 0) {
                    gsap.to(randomPixel, {
                        alpha: 1,
                        duration: 0.4, 
                        ease: "sine.inOut",
                        yoyo: true,
                        repeat: 1, 
                        onComplete: () => {
                            jumpPixel(jumpsLeft - 1);
                        }
                    });
                } else {
                    gsap.to(randomPixel, {
                        alpha: 1,
                        duration: 0.4,
                        ease: "sine.inOut",
                        onComplete: () => {
                            unrevealedCells.delete(randomPixel);
                            activeFrontier.push(randomPixel);
                            
                            finishedIslands++;
                            
                            if (finishedIslands === islands.length) {
                                app.ticker.add(crawlTicker);
                            }
                        }
                    });
                }
            }
            
            jumpPixel(totalJumps);
        });

        let frameCount = 0;
        const speed = 12; 

        const crawlTicker = () => {
            frameCount++;
            if (frameCount % speed !== 0) return;

            if (unrevealedCells.size === 0) {
                app.ticker.remove(crawlTicker);
                
                gsap.to(enterBtn, { 
                    opacity: 1, 
                    duration: 1, 
                    ease: "power2.out", 
                    delay: 1.5,
                    onComplete: () => {
                        enterBtn.style.pointerEvents = "auto";
                    }
                });
                
                return;
            }

            let nextFrontier = [];

            activeFrontier.forEach(activeCell => {
                let potentialTargets = [];

                unrevealedCells.forEach(unrevealedCell => {
                    const dx = Math.abs(activeCell.gridX - unrevealedCell.gridX);
                    const dy = Math.abs(activeCell.gridY - unrevealedCell.gridY);

                    if (dx <= 2 && dy <= 2) {
                        potentialTargets.push(unrevealedCell);
                    }
                });

                potentialTargets.sort(() => Math.random() - 0.5);
                
                const influenceCount = Math.floor(Math.random() * 3) + 2; 
                const selectedTargets = potentialTargets.slice(0, influenceCount);

                selectedTargets.forEach(unrevealedCell => {
                    if(unrevealedCells.has(unrevealedCell)) {
                        unrevealedCells.delete(unrevealedCell);
                        nextFrontier.push(unrevealedCell);
                        
                        const pulses = 1;
                        gsap.to(unrevealedCell, { 
                            alpha: 1, 
                            duration: 0.4, 
                            ease: "sine.inOut", 
                            yoyo: true, 
                            repeat: pulses * 2 
                        });
                    }
                });
            });

            if (nextFrontier.length === 0 && unrevealedCells.size > 0) {
                const remainingCells = Array.from(unrevealedCells);
                const newSpark = remainingCells[Math.floor(Math.random() * remainingCells.length)];
                
                unrevealedCells.delete(newSpark);
                nextFrontier.push(newSpark);
                
                const pulses = 1;
                gsap.to(newSpark, { 
                    alpha: 1, 
                    duration: 0.4, 
                    ease: "sine.inOut", 
                    yoyo: true, 
                    repeat: pulses * 2 
                });
            }

            activeFrontier = nextFrontier;
        };

    } catch (error) {
        console.error("Animation failed.", error);
        header.style.opacity = 1;
        tabsContainer.style.opacity = 1;
        enterBtn.style.display = 'none'; 
        heroContainer.innerHTML = "<h1>hi, i'm [name].</h1>";
    }

    enterBtn.addEventListener('click', () => {
        
        gsap.to(enterBtn, {
            opacity: 0,
            duration: 0.3,
            onComplete: () => {
                enterBtn.style.display = 'none'; 
                
                welcomeText.style.display = 'block';
                tabsContainer.style.display = 'flex';

                gsap.to(heroContainer, { 
                    marginTop: "15vh", 
                    duration: 1.2, 
                    ease: "power3.inOut" 
                });

                gsap.to(header, { opacity: 1, duration: 1, delay: 0.2, ease: "power2.out" });
                gsap.to(welcomeText, { opacity: 1, duration: 1, delay: 0.3, ease: "power2.out" });
                gsap.to(tabsContainer, { opacity: 1, duration: 1, delay: 0.5, ease: "power2.out" });
            }
        });
    });

    const tabBtns = document.querySelectorAll('.tab-btn');
    const contentArea = document.getElementById('content-area');

    const tabContent = {
        mod_0: `<iframe src="https://ath114.github.io/mod0/" class="iframe-container" frameborder="0"></iframe>`,
        mod_2: `<iframe src="https://ath114.github.io/music-player/" class="iframe-container" frameborder="0"></iframe>`,
        mod_3: `<iframe src="https://ath114.github.io/mod_3/" class="iframe-container" frameborder="0"></iframe>`,
        mod_4: `<iframe src="https://ath114.github.io/mod4/" class="iframe-container" frameborder="0"></iframe>`,
        mod_6: `<iframe src="https://ath114.github.io/mod6/" class="iframe-container" frameborder="0"></iframe>`,
        mod_8: `<iframe src="https://ath114.github.io/mod8/" class="iframe-container" frameborder="0"></iframe>`
    };

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            gsap.to(contentArea, {
                opacity: 0,
                duration: 0.4,
                onComplete: () => {
                    const target = btn.getAttribute('data-target');
                    contentArea.innerHTML = tabContent[target];
                    gsap.to(contentArea, { opacity: 1, duration: 0.3 });
                }
            });
        });
    });
});