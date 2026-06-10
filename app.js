/**
 * Caperucita Roja - Educational Platform for 4th Grade
 * Main Application Logic
 */

const app = {
    // Application State
    state: {
        user: {
            name: '',
            avatar: 'caperucita'
        },
        score: 0,
        games: {
            1: { completed: false, score: 0 },
            2: { completed: false, score: 0 },
            3: { completed: false, score: 0 },
            4: { completed: false, score: 0 },
            5: { completed: false, score: 0 }
        },
        activeGame: null,
        readingState: {
            isPlaying: false,
            rate: 1.0,
            highlightedIndex: -1,
            utterance: null
        }
    },

    // Audio Engine (Web Audio API)
    audio: {
        ctx: null,
        
        init() {
            try {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) {
                console.error("Web Audio API not supported.", e);
            }
        },

        playTone(freq, type, duration, delay = 0) {
            if (!this.ctx) this.init();
            if (!this.ctx) return;
            
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }

            setTimeout(() => {
                const osc = this.ctx.createOscillator();
                const gainNode = this.ctx.createGain();
                
                osc.type = type;
                osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
                
                gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
                
                osc.connect(gainNode);
                gainNode.connect(this.ctx.destination);
                
                osc.start();
                osc.stop(this.ctx.currentTime + duration);
            }, delay * 1000);
        },

        playCorrect() {
            this.playTone(523.25, 'sine', 0.12, 0); // C5
            this.playTone(659.25, 'sine', 0.20, 0.08); // E5
            this.playTone(783.99, 'sine', 0.30, 0.16); // G5
        },

        playIncorrect() {
            this.playTone(220.00, 'triangle', 0.2, 0); 
            this.playTone(170.00, 'triangle', 0.3, 0.08); 
        },

        playClick() {
            this.playTone(500, 'sine', 0.04);
        },

        playSuccess() {
            const chords = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50];
            chords.forEach((freq, idx) => {
                this.playTone(freq, 'sine', 0.25, idx * 0.05);
            });
        },

        playFanfare() {
            const notes = [261.63, 329.63, 392.00, 523.25, 392.00, 523.25, 659.25];
            notes.forEach((freq, idx) => {
                this.playTone(freq, 'triangle', 0.4, idx * 0.12);
            });
        }
    },

    // Story Text Adapted for 4th Grade
    story: {
        text: `Había una vez una dulce niña que vivía cerca del bosque. Su abuela le regaló una hermosa capa de color rojo, y desde entonces todos la llamaban Caperucita Roja.
Un día, su madre le pidió que llevara una cesta con pasteles y frutas a su abuela, que estaba enferma en su cabaña.
—Camina por el sendero principal y no hables con extraños —le advirtió su mamá muy seriamente.
Caperucita entró al bosque. A mitad de su camino, se encontró con el Lobo Feroz. El lobo, con voz amable, le preguntó a dónde iba con tanta prisa.
—Voy a casa de mi abuelita, al otro lado del gran bosque —dijo la niña olvidando la advertencia.
El astuto lobo le propuso jugar a ver quién llegaba antes, sugiriéndole a Caperucita tomar el camino largo mientras él corría por el atajo. Caperucita aceptó y se detuvo a recoger flores en el camino.
Mientras tanto, el lobo llegó rápidamente a casa de la abuelita, entró y se hizo pasar por la niña para sorprenderlas. Afortunadamente, un valiente leñador que pasaba cerca escuchó ruidos extraños, descubrió al lobo y salvó a la abuela y a Caperucita, dándole al lobo una gran lección.`,
        
        words: []
    },

    init() {
        this.generateFireflies();
        this.setupEventListeners();
        this.setupTextReader();
    },

    generateFireflies() {
        const container = document.getElementById('forest-bg-container');
        const count = 50;
        for (let i = 0; i < count; i++) {
            const fly = document.createElement('div');
            fly.className = 'firefly';
            fly.style.width = fly.style.height = `${Math.random() * 4 + 2}px`;
            fly.style.left = `${Math.random() * 100}%`;
            fly.style.top = `${Math.random() * 100}%`;
            fly.style.animationDuration = `${Math.random() * 4 + 3}s`;
            fly.style.animationDelay = `${Math.random() * 3}s`;
            container.appendChild(fly);
        }
    },

    setupEventListeners() {
        // Avatar Selection
        const avatarOptions = document.querySelectorAll('.avatar-option');
        avatarOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                this.audio.playClick();
                avatarOptions.forEach(o => o.classList.remove('selected'));
                opt.classList.add('selected');
                this.state.user.avatar = opt.dataset.avatar;
            });
        });

        // Login submit
        document.getElementById('btn-login-start').addEventListener('click', () => {
            this.handleLogin();
        });

        // Speech control
        document.getElementById('btn-play').addEventListener('click', () => this.startReading());
        document.getElementById('btn-pause').addEventListener('click', () => this.pauseReading());
        document.getElementById('btn-stop').addEventListener('click', () => this.stopReading());

        document.getElementById('btn-speed-slow').addEventListener('click', () => this.changeSpeed(0.75, 'btn-speed-slow'));
        document.getElementById('btn-speed-normal').addEventListener('click', () => this.changeSpeed(1.0, 'btn-speed-normal'));
        document.getElementById('btn-speed-fast').addEventListener('click', () => this.changeSpeed(1.3, 'btn-speed-fast'));

        // Navigation
        document.getElementById('btn-logout-from-read').addEventListener('click', () => {
            this.audio.playClick();
            this.stopReading();
            this.switchView('view-login');
        });

        document.getElementById('btn-goto-games').addEventListener('click', () => {
            this.audio.playClick();
            this.stopReading();
            this.switchView('view-games');
            this.renderGamesMenu();
        });

        document.getElementById('btn-quit-game').addEventListener('click', () => {
            this.audio.playClick();
            this.exitActiveGame();
        });

        document.getElementById('btn-finish-adventure').addEventListener('click', () => {
            this.audio.playClick();
            this.showResults();
        });

        document.getElementById('btn-restart-app').addEventListener('click', () => {
            this.audio.playClick();
            this.state.score = 0;
            this.state.games = {
                1: { completed: false, score: 0 },
                2: { completed: false, score: 0 },
                3: { completed: false, score: 0 },
                4: { completed: false, score: 0 },
                5: { completed: false, score: 0 }
            };
            document.getElementById('btn-goto-games').classList.add('locked');
            document.getElementById('btn-goto-games').disabled = true;
            this.switchView('view-login');
        });
    },

    handleLogin() {
        const nameInput = document.getElementById('input-name');
        const name = nameInput.value.trim();
        const errorMsg = document.getElementById('login-error');

        if (name.length < 3) {
            this.audio.playIncorrect();
            errorMsg.innerText = "¡Tu nombre debe tener al menos 3 letras! 🎒";
            errorMsg.style.display = "block";
            nameInput.classList.add('error');
            return;
        }

        errorMsg.style.display = "none";
        this.state.user.name = name;
        
        this.audio.playSuccess();
        this.triggerConfetti(20);

        document.getElementById('user-display-name').innerText = name;
        document.getElementById('game-display-name').innerText = name;
        document.getElementById('end-user-name').innerText = name;

        const avatarSvg = this.getAvatarSvg(this.state.user.avatar);
        document.getElementById('user-display-avatar').innerHTML = avatarSvg;
        document.getElementById('game-display-avatar').innerHTML = avatarSvg;

        this.switchView('view-learning');
    },

    getAvatarSvg(type) {
        const svgs = {
            caperucita: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#ffb3b3" opacity="0.3"/><path d="M 50,22 C 35,22 30,42 30,55 C 30,68 38,70 50,70 Z" fill="#ff3333"/><path d="M 50,27 C 40,27 35,40 35,51 Z" fill="#ffe0bd"/></svg>`,
            lobo: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#cbd5e1" opacity="0.3"/><polygon points="50,80 20,48 80,48" fill="#6c757d"/></svg>`,
            abuelita: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#e8daef" opacity="0.3"/><circle cx="50" cy="48" r="22" fill="#ffd5b5"/></svg>`,
            lenador: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#d4efdf" opacity="0.3"/><circle cx="50" cy="52" r="18" fill="#ffe0bd"/></svg>`
        };
        return svgs[type] || svgs.caperucita;
    },

    switchView(viewId) {
        document.querySelectorAll('.app-view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(viewId).classList.add('active');
    },

    // ================= READING ENGINE =================
    setupTextReader() {
        const textContainer = document.getElementById('text-reader-container');
        textContainer.innerHTML = '';
        
        const rawText = this.story.text;
        const wordsArray = [];
        let charAccumulator = 0;

        const regex = /([a-zA-ZáéíóúÁÉÍÓÚñÑüÜ"“”—\-\–]+|[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ"“”—\-\–]+)/g;
        let match;

        while ((match = regex.exec(rawText)) !== null) {
            const part = match[0];
            const isWord = /[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/.test(part);
            
            const startChar = charAccumulator;
            const endChar = charAccumulator + part.length;
            
            if (isWord) {
                const span = document.createElement('span');
                span.className = 'word';
                span.innerText = part;
                span.dataset.startIndex = startChar;
                span.dataset.endIndex = endChar;
                textContainer.appendChild(span);
                
                wordsArray.push({
                    element: span,
                    text: part,
                    start: startChar,
                    end: endChar
                });
            } else {
                const textNode = document.createTextNode(part);
                textContainer.appendChild(textNode);
            }
            charAccumulator += part.length;
        }

        this.story.words = wordsArray;
    },

    startReading() {
        window.speechSynthesis.cancel();
        this.audio.playClick();

        const words = this.story.words;
        const rawText = this.story.text;
        
        const utterance = new SpeechSynthesisUtterance(rawText);
        utterance.lang = 'es-ES';
        utterance.rate = this.state.readingState.rate;

        const voices = window.speechSynthesis.getVoices();
        const esVoice = voices.find(voice => voice.lang.startsWith('es'));
        if (esVoice) utterance.voice = esVoice;

        utterance.onstart = () => {
            this.state.readingState.isPlaying = true;
            document.getElementById('btn-play').classList.add('hidden');
            document.getElementById('btn-pause').classList.remove('hidden');
            document.getElementById('btn-stop').classList.remove('hidden');
        };

        utterance.onboundary = (event) => {
            if (event.name === 'word') {
                const charIndex = event.charIndex;
                this.highlightWordAtIndex(charIndex);
            }
        };

        utterance.onend = () => {
            this.state.readingState.isPlaying = false;
            this.clearHighlights();
            document.getElementById('btn-play').classList.remove('hidden');
            document.getElementById('btn-pause').classList.add('hidden');
            document.getElementById('btn-stop').classList.add('hidden');
            
            const btnGames = document.getElementById('btn-goto-games');
            btnGames.classList.remove('locked');
            btnGames.disabled = false;
            
            this.showToast("🍃 ¡Excelente lectura! Ya puedes resolver los juegos del bosque.", "success");
            this.audio.playSuccess();
            this.triggerConfetti(15);
        };

        this.state.readingState.utterance = utterance;
        window.speechSynthesis.speak(utterance);
    },

    pauseReading() {
        this.audio.playClick();
        if (this.state.readingState.isPlaying) {
            window.speechSynthesis.pause();
            document.getElementById('btn-play').classList.remove('hidden');
            document.getElementById('btn-pause').classList.add('hidden');
        } else {
            window.speechSynthesis.resume();
            document.getElementById('btn-play').classList.add('hidden');
            document.getElementById('btn-pause').classList.remove('hidden');
        }
    },

    stopReading() {
        this.audio.playClick();
        window.speechSynthesis.cancel();
        this.state.readingState.isPlaying = false;
        this.clearHighlights();
        document.getElementById('btn-play').classList.remove('hidden');
        document.getElementById('btn-pause').classList.add('hidden');
        document.getElementById('btn-stop').classList.add('hidden');
    },

    changeSpeed(speed, activeBtnId) {
        this.audio.playClick();
        this.state.readingState.rate = speed;
        
        document.querySelectorAll('.btn-speed').forEach(btn => btn.classList.remove('active'));
        document.getElementById(activeBtnId).classList.add('active');

        if (this.state.readingState.isPlaying) {
            this.startReading();
        }
    },

    highlightWordAtIndex(charIndex) {
        const words = this.story.words;
        this.clearHighlights();
        
        const matchedWord = words.find(w => charIndex >= w.start && charIndex < w.end);
        if (matchedWord) {
            matchedWord.element.classList.add('highlight');
            matchedWord.element.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }
    },

    clearHighlights() {
        this.story.words.forEach(w => w.element.classList.remove('highlight'));
    },

    // ================= GAMES =================
    renderGamesMenu() {
        document.getElementById('current-stars').innerHTML = `⭐ ${this.state.score}`;

        for (let i = 1; i <= 5; i++) {
            const statusNode = document.getElementById(`status-g${i}`);
            if (this.state.games[i].completed) {
                statusNode.innerText = `Completado (+${this.state.games[i].score} pts)`;
                statusNode.className = "game-status-badge completed";
            } else {
                statusNode.innerText = "Pendiente";
                statusNode.className = "game-status-badge";
            }
        }

        const allCompleted = Object.values(this.state.games).every(g => g.completed);
        const finishBtn = document.getElementById('btn-finish-adventure');
        if (allCompleted) {
            finishBtn.classList.remove('locked');
            finishBtn.disabled = false;
        } else {
            finishBtn.classList.add('locked');
            finishBtn.disabled = true;
        }
    },

    startGame(gameId) {
        this.audio.playClick();
        this.state.activeGame = gameId;

        document.getElementById('games-menu').classList.add('hidden');
        document.getElementById('game-sandbox').classList.remove('hidden');

        const arena = document.getElementById('game-arena');
        arena.innerHTML = '';

        if (gameId === 1) {
            this.renderGame1(arena);
        } else if (gameId === 2) {
            this.renderGame2(arena);
        } else if (gameId === 3) {
            this.renderGame3(arena);
        } else if (gameId === 4) {
            this.renderGame4(arena);
        } else if (gameId === 5) {
            this.renderGame5(arena);
        }
    },

    exitActiveGame() {
        this.state.activeGame = null;
        document.getElementById('games-menu').classList.remove('hidden');
        document.getElementById('game-sandbox').classList.add('hidden');
        this.renderGamesMenu();
    },

    // ---------------- MISSION 1: FLOWER PATH (VOCABULARY) ----------------
    renderGame1(arena) {
        const data = [
            { id: 'w1', word: 'Sendero', defId: 'd1', desc: 'Camino estrecho creado por el paso de personas o animales.' },
            { id: 'w2', word: 'Advertencia', defId: 'd2', desc: 'Un aviso o consejo para prevenir un peligro o error.' },
            { id: 'w3', word: 'Astuto', defId: 'd3', desc: 'Alguien inteligente y hábil para engañar u obtener provecho.' },
            { id: 'w4', word: 'Atajo', defId: 'd4', desc: 'Camino más corto que el principal para llegar más rápido.' }
        ];

        const words = [...data].sort(() => Math.random() - 0.5);
        const defs = [...data].sort(() => Math.random() - 0.5);

        let activeWordSelected = null;
        let activeDefSelected = null;
        let pairsMatched = 0;

        const layout = document.createElement('div');
        layout.className = 'game1-layout';
        layout.innerHTML = `
            <h2>Misión 1: Camino de Flores</h2>
            <p>Une las palabras difíciles del cuento con su definición para guiar a Caperucita hacia la cabaña.</p>
            
            <div class="visual-progress-bar">
                <div class="path-line"></div>
                <div class="character-caperucita" id="g1-cap">
                    <svg viewBox="0 0 100 100" style="width:100%;height:100%">
                        <circle cx="50" cy="50" r="40" fill="#ff3333"/>
                        <circle cx="50" cy="48" r="25" fill="#ffe0bd"/>
                        <circle cx="43" cy="45" r="2" fill="#333"/>
                        <circle cx="57" cy="45" r="2" fill="#333"/>
                    </svg>
                </div>
                <div class="character-house">🏡</div>
            </div>

            <div class="matching-lists">
                <div class="match-list" id="g1-words-col"></div>
                <div class="match-list" id="g1-defs-col"></div>
            </div>
            
            <div class="seq-feedback" id="g1-feedback"></div>
        `;
        arena.appendChild(layout);

        const wordsCol = document.getElementById('g1-words-col');
        const defsCol = document.getElementById('g1-defs-col');
        const feedback = document.getElementById('g1-feedback');
        const capNode = document.getElementById('g1-cap');

        words.forEach(item => {
            const card = document.createElement('div');
            card.className = 'match-item';
            card.dataset.id = item.id;
            card.innerText = item.word;
            card.onclick = () => {
                if (card.classList.contains('matched')) return;
                this.audio.playClick();
                
                document.querySelectorAll('#g1-words-col .match-item').forEach(c => c.classList.remove('selected'));
                if (activeWordSelected === item.id) {
                    activeWordSelected = null;
                } else {
                    card.classList.add('selected');
                    activeWordSelected = item.id;
                    checkSelection();
                }
            };
            wordsCol.appendChild(card);
        });

        defs.forEach(item => {
            const card = document.createElement('div');
            card.className = 'match-item';
            card.dataset.defId = item.defId;
            card.innerText = item.desc;
            card.onclick = () => {
                if (card.classList.contains('matched')) return;
                this.audio.playClick();
                
                document.querySelectorAll('#g1-defs-col .match-item').forEach(c => c.classList.remove('selected'));
                if (activeDefSelected === item.defId) {
                    activeDefSelected = null;
                } else {
                    card.classList.add('selected');
                    activeDefSelected = item.defId;
                    checkSelection();
                }
            };
            defsCol.appendChild(card);
        });

        const checkSelection = () => {
            if (!activeWordSelected || !activeDefSelected) return;

            const pairMatch = data.find(p => p.id === activeWordSelected && p.defId === activeDefSelected);
            const wordNode = document.querySelector(`#g1-words-col [data-id="${activeWordSelected}"]`);
            const defNode = document.querySelector(`#g1-defs-col [data-def-id="${activeDefSelected}"]`);

            if (pairMatch) {
                this.audio.playCorrect();
                wordNode.className = 'match-item matched';
                defNode.className = 'match-item matched';
                pairsMatched++;
                feedback.innerText = "¡Excelente! Palabra correctamente vinculada.";
                feedback.style.color = "var(--primary-color)";
                
                const percent = 10 + (pairsMatched * 20);
                capNode.style.left = `${percent}%`;

                this.triggerConfetti(5);

                if (pairsMatched === 4) {
                    setTimeout(() => {
                        this.state.games[1].completed = true;
                        this.state.games[1].score = 100;
                        this.state.score += 100;
                        this.audio.playSuccess();
                        this.triggerConfetti(25);
                        this.showToast("🌟 ¡Misión 1 completada! 100 puntos.", "success");
                        this.exitActiveGame();
                    }, 1500);
                }
            } else {
                this.audio.playIncorrect();
                wordNode.classList.add('error');
                defNode.classList.add('error');
                feedback.innerText = "Intenta unir otra combinación.";
                feedback.style.color = "var(--secondary-color)";

                setTimeout(() => {
                    wordNode.classList.remove('error');
                    defNode.classList.remove('error');
                }, 500);
            }

            activeWordSelected = null;
            activeDefSelected = null;
            document.querySelectorAll('.match-item').forEach(c => {
                if (!c.classList.contains('matched')) {
                    c.classList.remove('selected');
                }
            });
        };
    },

    // ---------------- MISSION 2: WOLF QUIZ (T/F) ----------------
    renderGame2(arena) {
        const questions = [
            {
                q: '¿La mamá de Caperucita le advirtió explícitamente que no hablara con extraños en el bosque?',
                correct: true // Verdadero
            },
            {
                q: '¿Caperucita Roja se desvió del camino para jugar fútbol con unos duendes mágicos?',
                correct: false // Falso
            },
            {
                q: '¿El lobo tomó el atajo largo de flores mientras le sugirió el corto a Caperucita?',
                correct: false // Falso (sugirió el largo a Caperucita para él tomar el corto)
            },
            {
                q: '¿Un valiente leñador salvó al final a la abuelita y a Caperucita tras escuchar ruidos extraños?',
                correct: true // Verdadero
            }
        ];

        let currentQIdx = 0;
        let correctAnswers = 0;

        const layout = document.createElement('div');
        layout.className = 'game2-layout';
        layout.innerHTML = `
            <div class="wolf-visual-panel">
                <div class="wolf-graphics-avatar" id="g2-wolf-img">
                    <svg viewBox="0 0 100 100" style="width:100%;height:100%">
                        <polygon points="50,80 20,48 80,48" fill="#6c757d"/>
                        <polygon points="50,80 32,48 68,48" fill="#f8f9fa"/>
                        <circle cx="38" cy="52" r="4" fill="#f1c40f"/>
                        <circle cx="62" cy="52" r="4" fill="#f1c40f"/>
                        <polygon points="46,70 54,70 50,76" fill="#111"/>
                    </svg>
                </div>
                <h4>Lobo Feroz</h4>
                <p>¿Podrás descifrar mis engaños? Responde si la frase es Verdadera o Falsa.</p>
            </div>

            <div class="question-tf-panel">
                <div class="question-counter" id="q-counter">Pregunta 1 de 4</div>
                <div class="question-text" id="q-text" style="font-size:1.15rem; font-weight:600; min-height:80px; display:flex; align-items:center;">Cargando pregunta...</div>
                
                <div class="btn-tf-row">
                    <button class="btn-tf btn-true" id="btn-tf-v">Verdadero ✔️</button>
                    <button class="btn-tf btn-false" id="btn-tf-f">Falso ❌</button>
                </div>
            </div>
        `;
        arena.appendChild(layout);

        const wolfImg = document.getElementById('g2-wolf-img');
        const qText = document.getElementById('q-text');
        const qCounter = document.getElementById('q-counter');

        const loadQuestion = () => {
            if (currentQIdx >= questions.length) {
                setTimeout(() => {
                    const finalScore = Math.round((correctAnswers / questions.length) * 100);
                    this.state.games[2].completed = true;
                    this.state.games[2].score = finalScore;
                    this.state.score += finalScore;
                    
                    this.audio.playSuccess();
                    this.triggerConfetti(20);
                    this.showToast(`🌟 Misión 2 finalizada. Obtuviste ${finalScore} puntos.`, "success");
                    this.exitActiveGame();
                }, 1000);
                return;
            }

            const currentQ = questions[currentQIdx];
            qCounter.innerText = `Pregunta ${currentQIdx + 1} de 4`;
            qText.innerText = currentQ.q;

            const buttons = document.querySelectorAll('.btn-tf');
            buttons.forEach(b => {
                b.disabled = false;
                b.classList.remove('correct');
            });

            const handleAnswer = (userAnswer) => {
                buttons.forEach(b => b.disabled = true);
                const isCorrect = (userAnswer === currentQ.correct);

                if (isCorrect) {
                    this.audio.playCorrect();
                    correctAnswers++;
                    document.getElementById(userAnswer ? 'btn-tf-v' : 'btn-tf-f').classList.add('correct');
                    this.triggerConfetti(5);
                } else {
                    this.audio.playIncorrect();
                    wolfImg.classList.add('grow');
                    setTimeout(() => wolfImg.classList.remove('grow'), 600);
                    document.getElementById(!userAnswer ? 'btn-tf-v' : 'btn-tf-f').classList.add('correct');
                }

                currentQIdx++;
                setTimeout(loadQuestion, 1400);
            };

            document.getElementById('btn-tf-v').onclick = () => handleAnswer(true);
            document.getElementById('btn-tf-f').onclick = () => handleAnswer(false);
        };

        loadQuestion();
    },

    // ---------------- MISSION 3: BASKET CATEGORIES (DRAG AND DROP GRAMMAR) ----------------
    renderGame3(arena) {
        const wordsToClassify = [
            { word: 'Manzana', cat: 'sustantivo' },
            { word: 'Correr', cat: 'verbo' },
            { word: 'Enferma', cat: 'adjetivo' },
            { word: 'Lobo', cat: 'sustantivo' },
            { word: 'Cantar', cat: 'verbo' },
            { word: 'Roja', cat: 'adjetivo' }
        ];

        let completedCount = 0;
        let points = 0;

        const layout = document.createElement('div');
        layout.className = 'game3-layout';
        layout.innerHTML = `
            <h2>Misión 3: La Cesta de la Abuelita</h2>
            <p>¡Arrastra las palabras hacia la cesta gramatical correspondiente para preparar los alimentos!</p>
            
            <div class="active-word-to-sort-box" style="flex-direction: row; gap: 15px; min-height: 80px; flex-wrap: wrap; justify-content: center; width: 100%; max-width: 800px; padding: 15px; margin: 10px 0;">
                <div id="drag-words-pool" style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;"></div>
            </div>

            <div class="sorting-bins">
                <div class="bin-container" id="bin-sustantivo">
                    <div class="bin-title">Sustantivos (Nombres) 🏷️</div>
                    <div class="bin-items-list" id="list-sustantivo"></div>
                </div>
                <div class="bin-container" id="bin-adjetivo">
                    <div class="bin-title">Adjetivos (Cualidades) ✨</div>
                    <div class="bin-items-list" id="list-adjetivo"></div>
                </div>
                <div class="bin-container" id="bin-verbo">
                    <div class="bin-title">Verbos (Acciones) 🏃</div>
                    <div class="bin-items-list" id="list-verbo"></div>
                </div>
            </div>
        `;
        arena.appendChild(layout);

        const pool = document.getElementById('drag-words-pool');

        // Create draggable elements
        wordsToClassify.forEach((item, index) => {
            const dragNode = document.createElement('div');
            dragNode.className = 'draggable-word';
            dragNode.innerText = item.word;
            dragNode.draggable = true;
            dragNode.id = `draggable-word-${index}`;
            
            dragNode.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', JSON.stringify({ index: index, word: item.word, category: item.cat }));
                dragNode.style.opacity = '0.5';
            });

            dragNode.addEventListener('dragend', () => {
                dragNode.style.opacity = '1.0';
            });

            pool.appendChild(dragNode);
        });

        // Set up drop zones
        const categories = ['sustantivo', 'adjetivo', 'verbo'];
        categories.forEach(cat => {
            const zone = document.getElementById(`bin-${cat}`);
            
            zone.addEventListener('dragover', (e) => {
                e.preventDefault();
                zone.classList.add('drag-over');
            });

            zone.addEventListener('dragleave', () => {
                zone.classList.remove('drag-over');
            });

            zone.addEventListener('drop', (e) => {
                e.preventDefault();
                zone.classList.remove('drag-over');
                
                try {
                    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
                    const dragNode = document.getElementById(`draggable-word-${data.index}`);
                    
                    if (data.category === cat) {
                        // Correct drop!
                        this.audio.playCorrect();
                        points += 16.66;
                        completedCount++;
                        
                        // Move element from pool to target zone list
                        const list = document.getElementById(`list-${cat}`);
                        dragNode.draggable = false;
                        dragNode.className = 'draggable-word correct-drop';
                        dragNode.style.opacity = '1.0';
                        list.appendChild(dragNode);
                        
                        this.triggerConfetti(3);

                        // Check win condition
                        if (completedCount === wordsToClassify.length) {
                            setTimeout(() => {
                                const finalScore = Math.min(100, Math.round(points));
                                this.state.games[3].completed = true;
                                this.state.games[3].score = finalScore;
                                this.state.score += finalScore;
                                
                                this.audio.playSuccess();
                                this.triggerConfetti(20);
                                this.showToast(`🌟 Misión 3 finalizada. Obtuviste ${finalScore} puntos.`, "success");
                                this.exitActiveGame();
                            }, 1200);
                        }
                    } else {
                        // Incorrect drop
                        this.audio.playIncorrect();
                        this.showToast(`"${data.word}" no pertenece a esa cesta.`, "error");
                    }
                } catch (err) {
                    console.error("Error on drop:", err);
                }
            });
        });
    },

    // ---------------- MISSION 4: DIALOGUES (QUOTES) ----------------
    renderGame4(arena) {
        const quotes = [
            { quote: "—¡Qué ojos tan grandes tienes, abuelita!", speaker: "caperucita" },
            { quote: "—¡Para verte mejor, querida!", speaker: "lobo" },
            { quote: "—Camina por el sendero principal y no hables con extraños.", speaker: "mama" },
            { quote: "—¡Detén tus trampas, lobo! He venido a salvar el día.", speaker: "lenador" }
        ];

        let index = 0;
        let points = 0;

        const layout = document.createElement('div');
        layout.className = 'game4-layout';
        layout.innerHTML = `
            <h2>Misión 4: ¿Quién lo dijo?</h2>
            <p>Lee la frase célebre de la historia e identifica quién la pronunció en el cuento original.</p>
            
            <div class="quote-bubble-card" id="active-quote-bubble">Cargando diálogo...</div>
            
            <div class="character-choices-grid">
                <div class="character-choice-card" id="choice-caperucita" data-speaker="caperucita">
                    <div class="choice-avatar-icon">
                        <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#ff4d4d" opacity="0.3"/><circle cx="50" cy="46" r="20" fill="#ffe0bd"/></svg>
                    </div>
                    <span class="choice-name">Caperucita</span>
                </div>
                <div class="character-choice-card" id="choice-lobo" data-speaker="lobo">
                    <div class="choice-avatar-icon">
                        <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#6c757d" opacity="0.3"/><polygon points="50,80 20,48 80,48" fill="#555a60"/></svg>
                    </div>
                    <span class="choice-name">Lobo Feroz</span>
                </div>
                <div class="character-choice-card" id="choice-mama" data-speaker="mama">
                    <div class="choice-avatar-icon">
                        <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#2ecc71" opacity="0.3"/><circle cx="50" cy="48" r="22" fill="#ffd5b5"/></svg>
                    </div>
                    <span class="choice-name">La Mamá</span>
                </div>
                <div class="character-choice-card" id="choice-lenador" data-speaker="lenador" style="grid-column: span 3; justify-self: center; width: 200px;">
                    <div class="choice-avatar-icon">
                        <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#1e8449" opacity="0.3"/><circle cx="50" cy="52" r="18" fill="#ffe0bd"/></svg>
                    </div>
                    <span class="choice-name">Leñador</span>
                </div>
            </div>
        `;
        arena.appendChild(layout);

        const loadQuote = () => {
            if (index >= quotes.length) {
                setTimeout(() => {
                    const finalScore = Math.round((points / quotes.length) * 100);
                    this.state.games[4].completed = true;
                    this.state.games[4].score = finalScore;
                    this.state.score += finalScore;
                    
                    this.audio.playSuccess();
                    this.triggerConfetti(20);
                    this.showToast(`🌟 Misión 4 finalizada. Obtuviste ${finalScore} puntos.`, "success");
                    this.exitActiveGame();
                }, 1000);
                return;
            }

            const active = quotes[index];
            document.getElementById('active-quote-bubble').innerText = active.quote;

            const cards = document.querySelectorAll('.character-choice-card');
            cards.forEach(card => {
                card.onclick = () => {
                    // Disable all choice cards click
                    cards.forEach(c => c.onclick = null);
                    
                    const choice = card.dataset.speaker;
                    const correct = active.speaker;

                    if (choice === correct) {
                        this.audio.playCorrect();
                        card.classList.add('correct');
                        points++;
                        this.triggerConfetti(5);
                    } else {
                        this.audio.playIncorrect();
                        card.classList.add('wrong');
                        document.getElementById(`choice-${correct}`).classList.add('correct');
                    }

                    index++;
                    setTimeout(() => {
                        // Reset class modifications
                        cards.forEach(c => {
                            c.classList.remove('correct');
                            c.classList.remove('wrong');
                        });
                        loadQuote();
                    }, 1500);
                };
            });
        };

        loadQuote();
    },

    // ---------------- MISSION 5: SEQUENCING (TIMELINE) ----------------
    renderGame5(arena) {
        const correctSequence = [
            { id: 's1', text: 'La mamá le encarga a Caperucita llevar una cesta con pasteles a la abuelita enferma.' },
            { id: 's2', text: 'Caperucita entra al bosque, olvida los consejos de su mamá y habla con el lobo.' },
            { id: 's3', text: 'El lobo engaña a Caperucita sugiriéndole el camino largo y llega primero a la casa.' },
            { id: 's4', text: 'El lobo se disfraza de abuela para sorprender a Caperucita cuando llegue.' },
            { id: 's5', text: 'El leñador interviene valientemente, rescata a la abuelita y ahuyenta al lobo.' }
        ];

        let currentSequence = [...correctSequence].sort(() => Math.random() - 0.5);

        const layout = document.createElement('div');
        layout.className = 'game5-layout';
        layout.innerHTML = `
            <h2>Misión 5: Ordena el Cuento</h2>
            <p>Ordena cronológicamente los acontecimientos del cuento. Al alinearlos bien, Caperucita llegará a la meta.</p>
            
            <div class="sequencing-cards" id="g5-sequence-box"></div>
            
            <button class="btn-primary" id="btn-check-seq" style="background:#27ae60">Verificar Historia ✨</button>
            <div class="seq-feedback" id="g5-feedback"></div>
        `;
        arena.appendChild(layout);

        const drawSequence = () => {
            const container = document.getElementById('g5-sequence-box');
            container.innerHTML = '';

            currentSequence.forEach((item, index) => {
                const card = document.createElement('div');
                card.className = 'seq-item';
                card.innerHTML = `
                    <div class="seq-number">${index + 1}</div>
                    <div class="seq-text">${item.text}</div>
                    <div class="seq-actions">
                        <button class="btn-seq-move" onclick="app.moveSeqItem(${index}, -1)" ${index === 0 ? 'disabled' : ''}>▲</button>
                        <button class="btn-seq-move" onclick="app.moveSeqItem(${index}, 1)" ${index === currentSequence.length - 1 ? 'disabled' : ''}>▼</button>
                    </div>
                `;
                container.appendChild(card);
            });
        };

        window.app.moveSeqItem = (currentIndex, direction) => {
            this.audio.playClick();
            const targetIndex = currentIndex + direction;
            if (targetIndex < 0 || targetIndex >= currentSequence.length) return;

            const temp = currentSequence[currentIndex];
            currentSequence[currentIndex] = currentSequence[targetIndex];
            currentSequence[targetIndex] = temp;

            drawSequence();
        };

        drawSequence();

        document.getElementById('btn-check-seq').onclick = () => {
            let correctCount = 0;
            
            currentSequence.forEach((item, index) => {
                if (item.id === correctSequence[index].id) {
                    correctCount++;
                }
            });

            const feedback = document.getElementById('g5-feedback');

            if (correctCount === 5) {
                this.audio.playSuccess();
                this.triggerConfetti(25);
                feedback.innerText = "¡Perfecto! Toda la historia está ordenada correctamente.";
                feedback.style.color = "var(--primary-color)";
                
                setTimeout(() => {
                    this.state.games[5].completed = true;
                    this.state.games[5].score = 100;
                    this.state.score += 100;
                    this.showToast("🌟 ¡Misión 5 completada! 100 puntos.", "success");
                    this.exitActiveGame();
                }, 1500);
            } else {
                this.audio.playIncorrect();
                feedback.innerText = `Has ordenado ${correctCount} de 5 acontecimientos correctamente. ¡Revisa tu orden!`;
                feedback.style.color = "var(--secondary-color)";
            }
        };
    },

    // ================= CELEBRATION & RESULTS =================
    showResults() {
        this.switchView('view-end');
        this.audio.playFanfare();
        this.triggerConfetti(45);

        document.getElementById('end-points-display').innerText = this.state.score;

        const starsRow = document.getElementById('end-stars-row');
        starsRow.innerHTML = '';
        
        const rating = Math.max(1, Math.ceil((this.state.score / 500) * 5));
        
        for (let i = 1; i <= 5; i++) {
            const starSpan = document.createElement('span');
            starSpan.className = 'star-ending-item';
            
            if (i <= rating) {
                starSpan.innerText = '⭐';
                starSpan.style.animation = `pulse-star 1.5s infinite ease-in-out alternate`;
                starSpan.style.animationDelay = `${i * 0.15}s`;
            } else {
                starSpan.innerText = '☆';
                starSpan.style.opacity = '0.3';
            }
            starsRow.appendChild(starSpan);
        }

        const feedbackMsg = document.getElementById('end-feedback-message');
        if (this.state.score === 500) {
            feedbackMsg.innerText = "¡Espectacular! Completaste todas las misiones sin errores. ¡Eres el guardián del bosque!";
        } else if (this.state.score >= 350) {
            feedbackMsg.innerText = "¡Excelente! Comprendes el cuento maravillosamente. ¡Buen trabajo!";
        } else {
            feedbackMsg.innerText = "¡Buen intento! Caperucita y la Abuelita te agradecen por ayudarlas. ¿Quieres volver a jugar para superarte?";
        }
    },

    showToast(message, type = 'default') {
        const toast = document.getElementById('toast-notification');
        toast.innerText = message;
        toast.className = `toast toast-${type} show`;
        
        setTimeout(() => {
            toast.className = 'toast hidden';
        }, 3000);
    },

    triggerConfetti(numItems) {
        const icons = ['⭐', '✨', '🍃', '🌸', '🐺', '🍎'];
        for (let i = 0; i < numItems; i++) {
            const item = document.createElement('div');
            item.className = 'confetti';
            item.innerText = icons[Math.floor(Math.random() * icons.length)];
            item.style.left = `${Math.random() * 100}vw`;
            item.style.fontSize = `${Math.random() * 1.5 + 1}rem`;
            item.style.animationDelay = `${Math.random() * 0.5}s`;
            
            item.style.transform = `rotate(${Math.random() * 360}deg)`;
            document.body.appendChild(item);
            
            setTimeout(() => item.remove(), 3000);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    app.init();
    window.app = app;
});
