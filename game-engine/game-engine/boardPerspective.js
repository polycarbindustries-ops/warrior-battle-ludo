/**
 * boardPerspective.js
 * Aligns corner player cards with the exact 4 board corners:
 * Top-Left: Green | Top-Right: Yellow | Bottom-Left: Red | Bottom-Right: Blue
 */
(function () {
  function alignPlayerCardsToBoard() {
    const rows = document.querySelectorAll('#gameShell .corner-players-row');
    if (rows.length < 2) return;

    const topRow = rows[0];
    const bottomRow = rows[1];

    const cardGreen = document.getElementById('card-green');
    const cardYellow = document.getElementById('card-yellow');
    const cardRed = document.getElementById('card-red');
    const cardBlue = document.getElementById('card-blue');

    if (cardGreen && cardYellow) {
      topRow.appendChild(cardGreen);
      topRow.appendChild(cardYellow);
    }
    if (cardRed && cardBlue) {
      bottomRow.appendChild(cardRed);
      bottomRow.appendChild(cardBlue);
    }
  }

  // Run on load and whenever a match starts
  window.addEventListener('DOMContentLoaded', alignPlayerCardsToBoard);
  setTimeout(alignPlayerCardsToBoard, 300);

  // Hook into startMatch / updatePlayerCornerCards safely if present
  window.alignPlayerCardsToBoard = alignPlayerCardsToBoard;
  const _origStart = window.startMatch;
  if (typeof _origStart === 'function') {
    window.startMatch = function () {
      const res = _origStart.apply(this, arguments);
      setTimeout(alignPlayerCardsToBoard, 50);
      return res;
    };
  }
})();
