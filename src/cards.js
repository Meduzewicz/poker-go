(function () {
    "use strict";

    function normalizeShapeCoords(coords) {
        const minRow = Math.min(...coords.map(([row]) => row));
        const minCol = Math.min(...coords.map(([, col]) => col));
        return coords.map(([row, col]) => [row - minRow, col - minCol]);
    }

    window.CARD_TEMPLATES = [
        {
            id: "hoshi",
            type: "shape",
            name: "Pojedynczy kamień",
            jp: "Hoshi / Punkt",
            count: 1,
            stones: [[2, 2]],
            desc: "Połóż 1 własny kamień na dowolnym wolnym przecięciu planszy."
        },
        {
            id: "nobi",
            type: "shape",
            name: "Wydłużenie",
            jp: "Nobi",
            count: 1,
            stones: [[2, 2], [2, 3]],
            desc: "Połóż 2 kamienie stykające się bezpośrednio w linii prostej."
        },
        {
            id: "three-in-line",
            type: "shape",
            name: "3 w linii",
            jp: "Dango",
            count: 1,
            stones: [[2, 1], [2, 2], [2, 3]],
            desc: "Połóż 3 kamienie w jednym zwartym rzędzie obok siebie."
        },
        {
            id: "four-in-line",
            type: "shape",
            name: "4 w linii",
            jp: "Yon-ren",
            count: 1,
            stones: [[2, 1], [2, 2], [2, 3], [2, 4]],
            desc: "Połóż 4 kamienie obok siebie w linii prostej."
        },
        {
            id: "kosumi",
            type: "shape",
            name: "Kosumi",
            jp: "Kosumi",
            count: 1,
            stones: [[3, 3], [2, 2]],
            desc: "Połóż 2 kamienie po przekątnej."
        },
        {
            id: "diagonal_3",
            type: "shape",
            name: "3 po skosie",
            jp: "Diagonal 3",
            count: 1,
            stones: [[1, 1], [2, 2], [3, 3]],
            desc: "Połóż 3 kamienie po przekątnej."
        },
        {
            id: "ikken",
            type: "shape",
            name: "Skok o 1",
            jp: "Ikken tobi",
            count: 1,
            stones: [[2, 1], [2, 3]],
            desc: "Połóż 2 kamienie w jednej linii z 1 wolnym polem przerwy."
        },
        {
            id: "niken",
            type: "shape",
            name: "Skok o 2",
            jp: "Niken tobi",
            count: 1,
            stones: [[2, 1], [2, 4]],
            desc: "Połóż 2 kamienie w jednej linii z 2 wolnymi polami przerwy."
        },
        {
            id: "keima",
            type: "shape",
            name: "Skok konia (Keima)",
            jp: "Keima",
            count: 1,
            stones: [[2, 1], [3, 3]],
            desc: "Połóż 2 kamienie w układzie skoczka szachowego (2×1)."
        },
        {
            id: "ogeima",
            type: "shape",
            name: "Długi skok konia",
            jp: "Ogeima",
            count: 1,
            stones: [[2, 1], [3, 4]],
            desc: "Połóż 2 kamienie w wydłużonym skoku konia (3×1)."
        },
        {
            id: "triangle",
            type: "shape",
            name: "Trójkąt",
            jp: "Triangle",
            count: 1,
            stones: [[2, 2], [3, 2], [3, 3]],
            desc: "Połóż trójkąt."
        },
        {
            id: "lions-mouth",
            type: "shape",
            name: "Paszcza lwa",
            jp: "Lion's mouth",
            count: 1,
            stones: [[2, 1], [2, 3], [3, 2]],
            desc: "Połóż 3 kamienie w kształcie V, pozostawiając puste przecięcie wewnątrz."
        },
        {
            id: "ponnuki",
            type: "shape",
            name: "Ponnuki",
            jp: "Pon-nuki",
            count: 1,
            stones: [[1, 2], [2, 1], [2, 3], [3, 2]],
            desc: "Połóż 4 kamienie w romb otaczający puste przecięcie."
        },
        {
            id: "bamboo",
            type: "shape",
            name: "Bambus",
            jp: "Takefu",
            count: 1,
            stones: [[1, 2], [1, 3], [3, 2], [3, 3]],
            desc: "Połóż 4 kamienie tworzące podwójne połączenie bambusowe."
        },
        {
            id: "dango",
            type: "shape",
            name: "Klucha",
            jp: "Dango",
            count: 1,
            stones: [[2, 2], [2, 3], [3, 2], [3, 3]],
            desc: "Połóż 4 kamienie w zwartym bloku 2×2."
        },
        {
            id: "big_square",
            type: "shape",
            name: "Duży kwadrat",
            jp: "Shikaku",
            count: 1,
            stones: [[1, 1], [1, 3], [3, 1], [3, 3]],
            desc: "Połóż 4 kamienie w rogach kwadratu 3x3."
        },
        {
            id: "l_shape",
            type: "shape",
            name: "Kształ L",
            jp: "L-shape",
            count: 1,
            stones: [[2, 1], [2, 2], [2, 3], [3, 1]],
            desc: "Połóż 4 kamienie w kształt L."
        },
        {
            id: "piramid",
            type: "shape",
            name: "Piramidka",
            jp: "Piramid",
            count: 1,
            stones: [[2, 3], [1, 3], [3, 3], [2, 2]],
            desc: "Połóż 4 kamienie w kształ piramidy."
        },
        {
            id: "j_shape",
            type: "shape",
            name: "Kształt J",
            jp: "J-shape",
            count: 1,
            stones: [[1, 1], [1, 2], [2, 3], [3, 2]],
            desc: "Połóż 4 kamienie w kształ J."
        },
        {
            id: "small_j_shape",
            type: "shape",
            name: "Kształt małe J",
            jp: "Small J-shape",
            count: 1,
            stones: [[2, 1], [2, 2], [3, 3]],
            desc: "Połóż 4 kamienie w kształ małe J."
        },
        {
            id: "s_shape",
            type: "shape",
            name: "Kształt S",
            jp: "S-shape",
            count: 1,
            stones: [[2, 1], [2, 2], [3, 2], [3, 3]],
            desc: "Połóż 4 kamienie w kształ S."
        },
        {
            id: "dog_head",
            type: "shape",
            name: "Głowa psa",
            jp: "Dog head",
            count: 1,
            stones: [[1, 1], [3, 1], [2, 3]],
            desc: "Połóż głowę psa."
        },
        {
            id: "horse_head",
            type: "shape",
            name: "Głowa konia",
            jp: "Horse head",
            count: 1,
            stones: [[1, 1], [3, 1], [2, 4]],
            desc: "Połóż głowę konia."
        },
        {
            id: "big_triangle",
            type: "shape",
            name: "Duży trójkąt",
            jp: "Big triangle",
            count: 1,
            stones: [[2, 2], [2, 4], [4, 2]],
            desc: "Połóż duży trójkąt."
        },
		

        // 11 kart specjalnych
        {
            id: "joker-swap",
            type: "joker",
            icon: "🎭",
            name: "Zamiana koloru",
            jp: "Joker • Zmiana",
            count: 1,
            desc: "Wybierz 1 kamień przeciwnika na planszy i zamień go na swój kamień."
        },
        {
            id: "joker-remove",
            type: "joker",
            icon: "💥",
            name: "Usunięcie kamienia",
            jp: "Joker • Zbicie",
            count: 1,
            desc: "Zdejmij z planszy 1 dowolny kamień (przeciwnika lub własny)."
        },
        {
            id: "joker-shift",
            type: "joker",
            icon: "🧭",
            name: "Przesunięcie",
            jp: "Joker • Manewr",
            count: 1,
            desc: "Przesuń 1 swój istniejący kamień o 1 wolne pole w linii prostej."
        },
        {
            id: "joker-remove-own-three",
            type: "joker",
            icon: "💥",
            name: "Usuń 3 swoje kamienie",
            jp: "Joker • Zbicie",
            count: 1,
            desc: "Zdejmij z planszy 3 własne kamienie."
        },
        {
            id: "joker-remove-opponent-three",
            type: "joker",
            icon: "💥",
            name: "Usuń 3 kamienie przeciwnika",
            jp: "Joker • Zbicie",
            count: 1,
            desc: "Zdejmij z planszy 3 kamienie przeciwnika."
        },
        {
            id: "joker-play-own-one",
            type: "joker",
            icon: "⚫",
            name: "Zagraj 1 kamień w swoim kolorze",
            jp: "Joker • Własny kolor",
            count: 1,
            desc: "Połóż 1 kamień w swoim kolorze na dowolnym wolnym przecięciu."
        },
        {
            id: "joker-play-own-two",
            type: "joker",
            icon: "⚫",
            name: "Zagraj 2 kamienie w swoim kolorze",
            jp: "Joker • Własny kolor",
            count: 1,
            desc: "Połóż 2 kamienie w swoim kolorze na wolnych przecięciach."
        },
        {
            id: "joker-play-own-three",
            type: "joker",
            icon: "⚫",
            name: "Zagraj 3 kamienie w swoim kolorze",
            jp: "Joker • Własny kolor",
            count: 1,
            desc: "Połóż 3 kamienie w swoim kolorze na wolnych przecięciach."
        },
        {
            id: "joker-play-opponent-one",
            type: "joker",
            icon: "⚪",
            name: "Zagraj 1 kamień w kolorze przeciwnika",
            jp: "Joker • Kolor przeciwnika",
            count: 1,
            desc: "Połóż 1 kamień w kolorze przeciwnika na dowolnym wolnym przecięciu."
        },
        {
            id: "joker-play-opponent-two",
            type: "joker",
            icon: "⚪",
            name: "Zagraj 2 kamienie w kolorze przeciwnika",
            jp: "Joker • Kolor przeciwnika",
            count: 1,
            desc: "Połóż 2 kamienie w kolorze przeciwnika na wolnych przecięciach."
        },
        {
            id: "joker-play-opponent-three",
            type: "joker",
            icon: "⚪",
            name: "Zagraj 3 kamienie w kolorze przeciwnika",
            jp: "Joker • Kolor przeciwnika",
            count: 1,
            desc: "Połóż 3 kamienie w kolorze przeciwnika na wolnych przecięciach."
        }
    ].map((card) => card.type === "shape"
        ? { ...card, stones: normalizeShapeCoords(card.stones) }
        : card);
	window.DECK_SIZE = CARD_TEMPLATES.length;
})();