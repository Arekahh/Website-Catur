"use strict";

/* ===== Data Puzzle Skakmat 1 Langkah ===== */
const GLYPH = {
  w: { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙" },
  b: { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" },
};

const puzzleDefs = [
  {
    id: 1,
    theme: "Back-Rank Mate",
    title: "Skakmat Baris Belakang",
    desc: "Raja Hitam terjebak di balik barisan pionnya sendiri. Temukan langkah Benteng Putih untuk langsung menutup permainan!",
    solution: { from: [7, 4], to: [0, 4] },
    setup: [
      { r: 0, c: 6, type: "K", color: "b" },
      { r: 1, c: 5, type: "P", color: "b" },
      { r: 1, c: 6, type: "P", color: "b" },
      { r: 1, c: 7, type: "P", color: "b" },
      { r: 7, c: 4, type: "R", color: "w" },
      { r: 7, c: 1, type: "K", color: "w" },
    ],
  },
  {
    id: 2,
    theme: "Queen & Bishop",
    title: "Duo Ratu dan Uskup",
    desc: "Sinergi Ratu dan Uskup Putih siap menghukum Raja Hitam. Cari kotak skakmat yang dilindungi bidak lain.",
    solution: { from: [2, 7], to: [1, 6] },
    setup: [
      { r: 0, c: 6, type: "K", color: "b" },
      { r: 0, c: 5, type: "R", color: "b" },
      { r: 1, c: 5, type: "P", color: "b" },
      { r: 1, c: 7, type: "P", color: "b" },
      { r: 2, c: 7, type: "Q", color: "w" },
      { r: 6, c: 1, type: "B", color: "w" },
      { r: 7, c: 0, type: "K", color: "w" },
    ],
  },
  {
    id: 3,
    theme: "Smothered Mate",
    title: "Kuda Penjepit Sudut",
    desc: "Raja Hitam sesak oleh bidaknya sendiri di sudut papan. Satu lompatan Kuda Putih bisa mengakhiri semuanya.",
    solution: { from: [3, 6], to: [1, 5] },
    setup: [
      { r: 0, c: 7, type: "K", color: "b" },
      { r: 0, c: 6, type: "R", color: "b" },
      { r: 1, c: 6, type: "P", color: "b" },
      { r: 1, c: 7, type: "P", color: "b" },
      { r: 3, c: 6, type: "N", color: "w" },
      { r: 7, c: 4, type: "K", color: "w" },
    ],
  },
];

/* ===== State ===== */
const boardEl = document.getElementById("chessBoard");
const statusEl = document.getElementById("puzzleStatus");
const numberEl = document.getElementById("puzzleNumber");
const themeEl = document.getElementById("puzzleTheme");
const titleEl = document.getElementById("puzzleTitle");
const descEl = document.getElementById("puzzleDesc");
const solvedEl = document.getElementById("solvedCount");

let currentPuzzle = 0;
let board = [];
let selected = null;
let legalTargets = [];
let hintOn = false;
let checkSquare = null;
const solvedIds = new Set();

/* ===== Helper ===== */
function cloneBoardFromSetup(setup) {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  setup.forEach(({ r, c, type, color }) => {
    b[r][c] = { type, color };
  });
  return b;
}

function pseudoMoves(b, r, c) {
  const piece = b[r][c];
  if (!piece || piece.color !== "w") return [];
  const moves = [];
  const orth = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  const add = (rr, cc) => {
    if (rr < 0 || rr > 7 || cc < 0 || cc > 7) return false;
    const target = b[rr][cc];
    if (target && target.color === "w") return false;
    moves.push({ r: rr, c: cc });
    return !target;
  };

  const slide = (dirs) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        const target = b[rr][cc];
        if (target) {
          if (target.color !== "w") moves.push({ r: rr, c: cc });
          break;
        }
        moves.push({ r: rr, c: cc });
        rr += dr;
        cc += dc;
      }
    }
  };

  switch (piece.type) {
    case "R":
      slide(orth);
      break;
    case "B":
      slide(diag);
      break;
    case "Q":
      slide(orth.concat(diag));
      break;
    case "N":
      [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]].forEach(
        ([dr, dc]) => add(r + dr, c + dc)
      );
      break;
    case "K":
      orth.concat(diag).forEach(([dr, dc]) => add(r + dr, c + dc));
      break;
    case "P":
      if (r - 1 >= 0 && !b[r - 1][c]) {
        moves.push({ r: r - 1, c });
        if (r === 6 && !b[r - 2][c]) moves.push({ r: r - 2, c });
      }
      [[-1, -1], [-1, 1]].forEach(([dr, dc]) => {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr][cc] && b[rr][cc].color === "b") {
          moves.push({ r: rr, c: cc });
        }
      });
      break;
    default:
      break;
  }
  return moves;
}

function findKing(color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.type === "K" && cell.color === color) return { r, c };
    }
  }
  return null;
}

function setStatus(text, type) {
  statusEl.textContent = text;
  statusEl.className = "puzzle-status" + (type ? " " + type : "");
}

function updateSolvedCount() {
  solvedEl.textContent = solvedIds.size + " / " + puzzleDefs.length;
}

/* ===== Render papan ===== */
function renderBoard() {
  const def = puzzleDefs[currentPuzzle];
  boardEl.innerHTML = "";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = document.createElement("div");
      sq.className = "sq " + ((r + c) % 2 === 0 ? "light" : "dark");
      sq.setAttribute("role", "gridcell");

      if (selected && selected.r === r && selected.c === c) sq.classList.add("selected");

      if (legalTargets.some((t) => t.r === r && t.c === c)) {
        sq.classList.add("legal-move");
        if (board[r][c]) sq.classList.add("has-piece");
      }

      if (hintOn) {
        const sol = def.solution;
        if ((sol.from[0] === r && sol.from[1] === c) || (sol.to[0] === r && sol.to[1] === c)) {
          sq.classList.add("hint");
        }
      }

      if (checkSquare && checkSquare.r === r && checkSquare.c === c) sq.classList.add("check");

      const cell = board[r][c];
      if (cell) {
        const span = document.createElement("span");
        span.className = "piece " + (cell.color === "w" ? "piece-white" : "piece-black");
        span.textContent = GLYPH[cell.color][cell.type];
        sq.appendChild(span);
      }

      sq.addEventListener("click", () => onSquareClick(r, c));
      boardEl.appendChild(sq);
    }
  }
}

/* ===== Memuat puzzle ===== */
function loadPuzzle(index) {
  currentPuzzle = (index + puzzleDefs.length) % puzzleDefs.length;
  const def = puzzleDefs[currentPuzzle];
  board = cloneBoardFromSetup(def.setup);
  selected = null;
  legalTargets = [];
  hintOn = false;
  checkSquare = null;

  numberEl.textContent = "Soal " + (currentPuzzle + 1) + " / " + puzzleDefs.length;
  themeEl.textContent = def.theme;
  titleEl.textContent = def.title;
  descEl.textContent = def.desc;

  renderBoard();
  setStatus("Pilih bidak Putih di papan untuk memulai langkah.", "");
}

/* ===== Interaksi kotak ===== */
function selectPiece(r, c) {
  selected = { r, c };
  legalTargets = pseudoMoves(board, r, c);
  hintOn = false;
  renderBoard();
  setStatus("Bidak dipilih. Klik kotak tujuan yang ditandai.", "");
}

function onSquareClick(r, c) {
  if (checkSquare) return;

  const cell = board[r][c];

  if (selected) {
    if (cell && cell.color === "w") {
      selectPiece(r, c);
      return;
    }
    if (legalTargets.some((t) => t.r === r && t.c === c)) {
      attemptMove(selected, { r, c });
      return;
    }
    selected = null;
    legalTargets = [];
    renderBoard();
    setStatus("Gerakan itu tidak valid untuk bidak tersebut. Pilih bidak Putih lagi.", "error");
    return;
  }

  if (cell && cell.color === "w") {
    selectPiece(r, c);
  } else {
    setStatus("Pilih bidak Putih dulu, ya. Klik salah satu bidak terang.", "");
  }
}

function attemptMove(from, to) {
  const def = puzzleDefs[currentPuzzle];
  const correct =
    from.r === def.solution.from[0] &&
    from.c === def.solution.from[1] &&
    to.r === def.solution.to[0] &&
    to.c === def.solution.to[1];

  if (!correct) {
    selected = null;
    legalTargets = [];
    hintOn = false;
    renderBoard();
    setStatus("Belum skakmat! Coba pikirkan langkah lain yang lebih memaksa.", "error");
    return;
  }

  board[to.r][to.c] = board[from.r][from.c];
  board[from.r][from.c] = null;
  selected = null;
  legalTargets = [];
  hintOn = false;
  checkSquare = findKing("b");
  solvedIds.add(def.id);
  renderBoard();
  updateSolvedCount();
  setStatus("Skakmat! Taktikmu tajam. Lanjut ke soal berikutnya?", "success");
}

/* ===== Tombol puzzle ===== */
document.getElementById("hintBtn").addEventListener("click", () => {
  if (checkSquare) return;
  hintOn = true;
  selected = null;
  legalTargets = [];
  renderBoard();
  setStatus("Petunjuk: bidak asal dan kotak tujuan disorot hijau. Pindahkan bidak asal ke kotak tujuan itu.", "");
});

document.getElementById("resetPuzzleBtn").addEventListener("click", () => {
  loadPuzzle(currentPuzzle);
});

document.getElementById("nextPuzzleBtn").addEventListener("click", () => {
  loadPuzzle(currentPuzzle + 1);
});

/* ===== Filter Event ===== */
const filterBtns = document.querySelectorAll(".filter-btn");
const eventCards = document.querySelectorAll(".event-card");

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const filter = btn.dataset.filter;

    eventCards.forEach((card) => {
      const cats = (card.dataset.category || "").split(/\s+/);
      const show = filter === "all" || cats.indexOf(filter) !== -1;
      card.classList.toggle("hidden", !show);
    });
  });
});

/* ===== Tombol daftar event ===== */
const interestInput = document.getElementById("memberInterest");
document.querySelectorAll(".join-event-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (interestInput) interestInput.value = btn.dataset.event || "";
    document.getElementById("gabung").scrollIntoView({ behavior: "smooth" });
    const nameInput = document.getElementById("memberName");
    if (nameInput) setTimeout(() => nameInput.focus(), 420);
  });
});

/* ===== Form Komunitas ===== */
const joinForm = document.getElementById("joinForm");
const formError = document.getElementById("formError");
const formSuccess = document.getElementById("formSuccess");
const successDetail = document.getElementById("successDetail");

joinForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const nameInput = document.getElementById("memberName");
  const levelInput = document.getElementById("memberLevel");
  const interestField = document.getElementById("memberInterest");
  const contactInput = document.getElementById("memberContact");

  const name = nameInput.value.trim();
  const level = levelInput.value;
  const interest = interestField.value.trim();
  const contact = contactInput.value.trim();

  [nameInput, levelInput, interestField, contactInput].forEach((el) =>
    el.classList.remove("invalid")
  );

  const errors = [];

  if (name.length < 2) {
    errors.push("Nama minimal 2 karakter.");
    nameInput.classList.add("invalid");
  }
  if (!level) {
    errors.push("Pilih level bermain kamu dulu.");
    levelInput.classList.add("invalid");
  }
  if (interest.length < 3) {
    errors.push("Isi kegiatan yang kamu minati.");
    interestField.classList.add("invalid");
  }
  if (contact.length < 8) {
    errors.push("Isi Instagram atau WhatsApp yang valid (min. 8 karakter).");
    contactInput.classList.add("invalid");
  }

  if (errors.length) {
    formError.hidden = false;
    formError.textContent = errors.join(" ");
    return;
  }

  formError.hidden = true;
  successDetail.textContent =
    "Halo " + name + "! Level \"" + level + "\" sudah tercatat. Info soal \"" +
    interest + "\" dan grup komunitas akan dikirim ke " + contact +
    ". Sampai jumpa di papan catur!";
  joinForm.hidden = true;
  formSuccess.hidden = false;
});

document.getElementById("resetFormBtn").addEventListener("click", () => {
  joinForm.reset();
  joinForm.hidden = false;
  formSuccess.hidden = true;
  formError.hidden = true;
  [document.getElementById("memberName"), document.getElementById("memberLevel"),
   document.getElementById("memberInterest"), document.getElementById("memberContact")]
    .forEach((el) => el.classList.remove("invalid"));
});

/* ===== Navbar mobile ===== */
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

/* ===== Inisialisasi ===== */
updateSolvedCount();
loadPuzzle(0);
