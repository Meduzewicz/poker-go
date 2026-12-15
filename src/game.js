(function () {
    "use strict";

    const CARD_TEMPLATES = window.CARD_TEMPLATES || [];

    /* Stan aplikacji */
    const state = {
        initialized: false,
        handLimit: 5,
        pendingHandLimit: 5,
        activePlayer: "black",
        hideCards: false,
        handoffPending: false,
        lastActionSummary: "",
        rotationSteps: 0, // 0, 1, 2, 3 (co 90 stopni)
        mirrored: false,
        players: {
            black: { deck: [], hand: [], discard: [], reshuffles: 0, lastPlayed: null },
            white: { deck: [], hand: [], discard: [], reshuffles: 0, lastPlayed: null }
        }
    };

    let toastTimer = null;

    function createDeck() {
        const cards = [];
        let uid = 1;
        for (const tpl of CARD_TEMPLATES) {
            for (let i = 0; i < tpl.count; i++) {
                cards.push({
                    uid: `${tpl.id}-${uid++}`,
                    ...tpl
                });
            }
        }
        console.log(`createDeck(): cards.length = ${cards.length}`);
        return shuffleArray(cards);
    }

    /* Tasowanie Fishera-Yatesa */
    function shuffleArray(list) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
        }
        return arr;
    }

    function transformCoords(coords, rotationSteps, mirrored) {
        let maxRow = Math.max(...coords.map(([row]) => row));
        let maxCol = Math.max(...coords.map(([, col]) => col));
        let transformed = coords.map(([row, col]) => [row, mirrored ? maxCol - col : col]);

        for (let step = 0; step < rotationSteps; step++) {
            transformed = transformed.map(([row, col]) => [col, maxRow - row]);
            [maxRow, maxCol] = [maxCol, maxRow];
        }

        return transformed;
    }

	/* Generowanie czystego wektorowego SVG dla karty kształtu (siatka gridSize x gridSize) */
	function renderShapeSVG(stones, stoneColor, rotationSteps = 0, mirrored = false) {
		const transformed = transformCoords(stones, rotationSteps, mirrored);
		const maxRow = Math.max(...transformed.map(([row]) => row));
		const maxCol = Math.max(...transformed.map(([, col]) => col));
		const shapeHeight = maxRow + 1;
		const shapeWidth = maxCol + 1;
		const gridSize = Math.max(4, Math.max(shapeHeight, shapeWidth) + 2);
		const rowOffset = Math.floor((gridSize - shapeHeight) / 2);
		const colOffset = Math.floor((gridSize - shapeWidth) / 2);
		const padding = 14;
		const step = 22;
		const svgSize = padding * 2 + step * (gridSize - 1);
		const endPos = svgSize - padding;

		const lines = [];

		for (let i = 0; i < gridSize; i++) {
			const pos = padding + i * step;
			lines.push(`<line x1="${padding}" y1="${pos}" x2="${endPos}" y2="${pos}" stroke="#4a3316" stroke-width="1.3" />`);
			lines.push(`<line x1="${pos}" y1="${padding}" x2="${pos}" y2="${endPos}" stroke="#4a3316" stroke-width="1.3" />`);
		}

		const stoneRadius = Math.min(7.2, step * 0.4);
		const circles = transformed.map(([r, c]) => {
			const cx = padding + (c + colOffset) * step;
			const cy = padding + (r + rowOffset) * step;
			if (stoneColor === "white") {
				return `<circle cx="${cx}" cy="${cy}" r="${stoneRadius}" fill="#f9f7f2" stroke="#3b332b" stroke-width="1.4" />`;
			}
			return `<circle cx="${cx}" cy="${cy}" r="${stoneRadius}" fill="#171513" stroke="#57514b" stroke-width="1" />`;
		}).join("");

		return `
			<svg viewBox="0 0 ${svgSize} ${svgSize}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
				<rect width="${svgSize}" height="${svgSize}" fill="#dca85e" />
				${lines.join("")}
				${circles}
			</svg>
		`;
	}

    /* Wyświetlanie komunikatu toast */
    function showToast(message) {
        const el = document.getElementById("toast-bar");
        el.textContent = message;
        el.classList.add("visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.classList.remove("visible");
        }, 3200);
    }

    function playerLabel(color) {
        return color === "black" ? "Czarny" : "Biały";
    }

    /* Automatyczne przetasowanie stosu odrzuconych wyłącznie po wyczerpaniu talii */
    function refillDeckIfEmpty(color) {
        const p = state.players[color];
        if (p.deck.length === 0 && p.discard.length > 0) {
            p.deck = shuffleArray(p.discard);
            p.discard = [];
            p.reshuffles += 1;
            showToast(`♻️ Talia gracza ${playerLabel(color)} wyczerpała się — automatycznie przetasowano (${p.reshuffles}×).`);
            return true;
        }
        return false;
    }

    /* Automatyczne dobranie kart do ustalonego limitu ręki */
    function topUpHand(color) {
        const p = state.players[color];
        let reshuffled = refillDeckIfEmpty(color);
        while (p.hand.length < state.handLimit && p.deck.length > 0) {
            p.hand.push(p.deck.pop());
            if (refillDeckIfEmpty(color)) {
                reshuffled = true;
            }
        }
        return reshuffled;
    }

    /* Rozpoczęcie nowej partii */
    function startNewGame(limit) {
        state.handLimit = limit;
        state.pendingHandLimit = limit;
        state.initialized = true;
        state.activePlayer = "black";
        state.hideCards = false;
        state.handoffPending = false;
        state.lastActionSummary = "";
        state.rotationSteps = 0;
        state.mirrored = false;

        for (const color of ["black", "white"]) {
            const deck = createDeck();
            const hand = deck.splice(0, limit);
            state.players[color] = {
                deck,
                hand,
                discard: [],
                reshuffles: 0,
                lastPlayed: null
            };
        }

        closeSetupModal();
        renderAll();
        showToast(`Rozpoczęto nową grę! Rozmiar ręki: ${limit} ${limit === 1 ? "karta" : limit < 5 ? "karty" : "kart"}.`);
    }

    /* Zagranie karty z ręki */
    function playCard(cardIndex) {
        const color = state.activePlayer;
        const p = state.players[color];
        if (cardIndex < 0 || cardIndex >= p.hand.length) return;

        const [played] = p.hand.splice(cardIndex, 1);
        p.discard.push(played);
        p.lastPlayed = played;

        const reshuffled = topUpHand(color);
        const nextPlayer = color === "black" ? "white" : "black";

        state.activePlayer = nextPlayer;
        state.hideCards = true;
        state.handoffPending = true;
        state.lastActionSummary = `${playerLabel(color)} zagrał kartę: „${played.name}”`;
        state.rotationSteps = 0;
        state.mirrored = false;

        renderAll();

        if (!reshuffled) {
            showToast(`${playerLabel(color)} zagrał: „${played.name}”. Przekaż urządzenie graczowi: ${playerLabel(nextPlayer)}.`);
        }
    }

    /* Odrzucenie karty z ręki */
    function discardCard(cardIndex) {
        const color = state.activePlayer;
        const p = state.players[color];
        if (cardIndex < 0 || cardIndex >= p.hand.length) return;

        const [discarded] = p.hand.splice(cardIndex, 1);
        p.discard.push(discarded);

        const reshuffled = topUpHand(color);
        const nextPlayer = color === "black" ? "white" : "black";

        state.activePlayer = nextPlayer;
        state.hideCards = true;
        state.handoffPending = true;
        state.lastActionSummary = `${playerLabel(color)} odrzucił kartę: „${discarded.name}”`;
        state.rotationSteps = 0;
        state.mirrored = false;

        renderAll();

        if (!reshuffled) {
            showToast(`${playerLabel(color)} odrzucił: „${discarded.name}”. Przekaż urządzenie graczowi: ${playerLabel(nextPlayer)}.`);
        }
    }

    /* Renderowanie sekcji ostatnio zagranych kart na stole */
    function renderLastPlayedSlot(color) {
        const card = state.players[color].lastPlayed;
        const previewEl = document.getElementById(`last-preview-${color}`);
        const nameEl = document.getElementById(`last-name-${color}`);
        const descEl = document.getElementById(`last-desc-${color}`);

        if (!card) {
            previewEl.innerHTML = `<span style="color:var(--text-muted);font-size:0.85rem;">—</span>`;
            nameEl.textContent = "Brak zagrania";
            descEl.textContent = "Zagraj kartę z ręki, aby pojawiła się na stole.";
            return;
        }

        if (card.type === "shape") {
            previewEl.innerHTML = renderShapeSVG(card.stones, color, 0, false);
        } else {
            previewEl.innerHTML = `<span style="font-size:1.65rem;">${card.icon}</span>`;
        }
        nameEl.textContent = card.name;
        descEl.textContent = card.desc;
    }

    /* Podgląd pełnego składu talii, niezależny od aktualnej ręki gracza */
    function renderDeckPreview() {
        const container = document.getElementById("deck-preview-grid");
        const cardsHtml = CARD_TEMPLATES.map((card) => {
            const visualHtml = card.type === "shape"
                ? `<div class="card-diagram">${renderShapeSVG(card.stones, "black", 0, false)}</div>`
                : `<div class="joker-emblem">${card.icon}<span>Karta specjalna</span></div>`;

            return `
                <article class="go-card ${card.type === "joker" ? "joker" : ""}">
                    <div>
                        <div class="card-top">
                            <span class="card-badge">${card.type === "shape" ? "Kształt" : "Joker"}</span>
                            <span class="card-jp">${card.jp}</span>
                        </div>
                        <h3 class="card-name">${card.name}</h3>
                    </div>
                    ${visualHtml}
                    <p class="card-desc">${card.desc}</p>
                </article>
            `;
        }).join("");

        container.innerHTML = cardsHtml;
    }

    /* Renderowanie kart na ręce aktywnego gracza */
    function renderHand() {
        const color = state.activePlayer;
        const p = state.players[color];
        const container = document.getElementById("hand-container");
        const handLabel = color === "black" ? "Czarne" : "Białe";

        if (state.hideCards) {
            const titleText = state.handoffPending
                ? `Przekaż urządzenie — tura gracza: ${playerLabel(color)} (${handLabel})`
                : `Karty gracza ${playerLabel(color)} są ukryte`;
            const descText = state.handoffPending
                ? `${state.lastActionSummary}. Gdy ${playerLabel(color)} przejmie urządzenie, kliknij poniższy przycisk, aby odsłonić swoją rękę.`
                : `Możesz teraz bezpiecznie przekazać urządzenie drugiemu graczowi lub kliknąć przycisk poniżej, aby odsłonić swoją rękę.`;

            container.innerHTML = `
                <div class="hidden-hand-banner">
                    <div style="font-size:2.4rem;">🔄</div>
                    <h3>${titleText}</h3>
                    <p>${descText}</p>
                    <button type="button" class="btn btn-gold handoff-btn" id="btn-reveal-inline">
                        <span class="stone-dot ${color}"></span>
                        <span>👁️ Pokaż rękę: ${handLabel}</span>
                    </button>
                </div>
            `;
            document.getElementById("btn-reveal-inline").addEventListener("click", () => {
                state.hideCards = false;
                state.handoffPending = false;
                renderAll();
            });
            return;
        }

        if (p.hand.length === 0) {
            container.innerHTML = `<div class="hidden-hand-banner"><p>Brak kart na ręce.</p></div>`;
            return;
        }

        const grid = document.createElement("div");
        grid.className = "cards-grid";

        p.hand.forEach((card, idx) => {
            const cardEl = document.createElement("article");
            cardEl.className = `go-card ${card.type === "joker" ? "joker" : ""}`;

            const visualHtml = card.type === "shape"
                ? `<div class="card-diagram">${renderShapeSVG(card.stones, color, state.rotationSteps, state.mirrored)}</div>`
                : `<div class="joker-emblem">${card.icon}<span>Karta specjalna</span></div>`;

            cardEl.innerHTML = `
                <div>
                    <div class="card-top">
                        <span class="card-badge">${card.type === "shape" ? "Kształt" : "Joker"}</span>
                        <span class="card-jp">${card.jp}</span>
                    </div>
                    <h3 class="card-name">${card.name}</h3>
                </div>
                ${visualHtml}
                <p class="card-desc">${card.desc}</p>
                <div class="card-actions">
                    <button type="button" class="btn btn-green" data-action="play" data-index="${idx}">Zagraj kartę</button>
                    <button type="button" class="btn btn-red" data-action="discard" data-index="${idx}" title="Odrzuć i dobierz nową">Odrzuć</button>
                </div>
            `;

            grid.appendChild(cardEl);
        });

        container.innerHTML = "";
        container.appendChild(grid);
    }

    /* Główna funkcja aktualizująca cały interfejs */
    function renderAll() {
        const active = state.activePlayer;
        const p = state.players[active];

        // Zakładki graczy
        document.getElementById("tab-black").classList.toggle("active", active === "black");
        document.getElementById("tab-white").classList.toggle("active", active === "white");

        for (const c of ["black", "white"]) {
            const pl = state.players[c];
            document.getElementById(`tab-${c}-hand`).textContent = `${pl.hand.length}/${state.handLimit}`;
            document.getElementById(`tab-${c}-deck`).textContent = pl.deck.length;
            document.getElementById(`tab-${c}-reshuffle`).textContent = pl.reshuffles;
        }

        // Statystyki talii aktywnego gracza
        document.getElementById("deck-panel-title").textContent = `Talia gracza: ${playerLabel(active)}`;
        document.getElementById("hand-limit-label").textContent = `Limit ręki: ${state.handLimit}`;
        document.getElementById("stat-deck").textContent = p.deck.length;
        document.getElementById("stat-discard").textContent = p.discard.length;
        document.getElementById("stat-reshuffles").textContent = p.reshuffles;

        // Nagłówek ręki i przyciski pomocnicze
        const dot = document.getElementById("hand-player-dot");
        dot.className = `stone-dot ${active}`;
        document.getElementById("hand-heading").textContent = `Karty na ręce: ${playerLabel(active)} (${p.hand.length}/${state.handLimit})`;

        document.getElementById("btn-rotate").textContent = `↻ Obróć układy (${state.rotationSteps * 90}°)`;
        document.getElementById("btn-mirror").textContent = state.mirrored ? "⇄ Odbicie: WŁ." : "⇄ Odbicie lustrzane";

        // Deck preview
        document.getElementById("rules-title").textContent = `Podgląd całej talii — ${DECK_SIZE} kart`

        renderLastPlayedSlot("black");
        renderLastPlayedSlot("white");
        renderHand();
    }

    /* Obsługa modali */
    function openSetupModal() {
        state.pendingHandLimit = state.handLimit;
        updateSizeButtons();
        document.getElementById("btn-cancel-setup").style.display = state.initialized ? "inline-flex" : "none";
        document.getElementById("setup-modal").classList.add("open");
    }

    function closeSetupModal() {
        document.getElementById("setup-modal").classList.remove("open");
    }

    function updateSizeButtons() {
        const n = state.pendingHandLimit;
        document.getElementById("setup-selected-label").textContent =
            `${n} ${n === 1 ? "karta" : n < 5 ? "karty" : "kart"}`;
        document.querySelectorAll("#size-grid .size-btn").forEach(btn => {
            btn.classList.toggle("selected", Number(btn.dataset.size) === n);
        });
    }

    /* Podpięcie zdarzeń po załadowaniu DOM */
    document.addEventListener("DOMContentLoaded", () => {
        renderDeckPreview();

        // Przełączanie graczy
        document.getElementById("tab-black").addEventListener("click", () => {
            state.activePlayer = "black";
            renderAll();
        });
        document.getElementById("tab-white").addEventListener("click", () => {
            state.activePlayer = "white";
            renderAll();
        });

        // Kontrolki widoku kart
        document.getElementById("btn-rotate").addEventListener("click", () => {
            state.rotationSteps = (state.rotationSteps + 1) % 4;
            renderAll();
        });
        document.getElementById("btn-mirror").addEventListener("click", () => {
            state.mirrored = !state.mirrored;
            renderAll();
        });

        // Delegacja kliknięć Zagraj / Odrzuć na kartach
        document.getElementById("hand-container").addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-action]");
            if (!btn) return;
            const idx = Number(btn.dataset.index);
            if (btn.dataset.action === "play") {
                playCard(idx);
            } else if (btn.dataset.action === "discard") {
                discardCard(idx);
            }
        });

        // Wybór rozmiaru ręki 1-7
        document.getElementById("size-grid").addEventListener("click", (e) => {
            const btn = e.target.closest(".size-btn");
            if (!btn) return;
            state.pendingHandLimit = Number(btn.dataset.size);
            updateSizeButtons();
        });

        document.getElementById("btn-start-game").addEventListener("click", () => {
            startNewGame(state.pendingHandLimit);
        });

        document.getElementById("btn-cancel-setup").addEventListener("click", closeSetupModal);
        document.getElementById("btn-new-game").addEventListener("click", openSetupModal);

        // Modal zasad
        const rulesModal = document.getElementById("rules-modal");
        document.getElementById("btn-rules").addEventListener("click", () => rulesModal.classList.add("open"));
        document.getElementById("btn-close-rules").addEventListener("click", () => rulesModal.classList.remove("open"));
        rulesModal.addEventListener("click", (e) => {
            if (e.target === rulesModal) rulesModal.classList.remove("open");
        });
    });
})();