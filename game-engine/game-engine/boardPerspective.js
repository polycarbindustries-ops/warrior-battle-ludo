/**
 * Warrior Battle Ludo — Module 5A: Board Perspective & Player Card Sync
 * Fixes Bug #1: Ensures player cards always match the visual board corners.
 */
(function (global) {
  function syncPlayerCardsToBoard() {
    const rows = document.querySelectorAll('.corner-players-row');
    if (rows.length < 2) return;

    const topRow = rows[0];
    const bottomRow = rows[1];

    const cardRed = document.getElementById('card-red');
    const cardGreen = document.getElementById('card-green');
    const cardBlue = document.getElementById('card-blue');
    const cardYellow = document.getElementById('card-yellow');

    if (!cardRed || !cardGreen || !cardBlue || !cardYellow) return;

    // Standard board layout: Top (Red Left, Green Right), Bottom (Blue Left, Yellow Right)
    // If rotated so Red is bottom-left: Top (Green Left, Yellow Right), Bottom (Red Left, Blue Right)
    const board = document.getElementById('board');
    const isRotated = board && board.dataset.rotated === 'true';

    if (isRotated) {
      topRow.appendChild(cardGreen);
      topRow.appendChild(cardYellow);
      bottomRow.appendChild(cardRed);
      bottomRow.appendChild(cardBlue);
    } else {
      topRow.appendChild(cardRed);
      topRow.appendChild(cardGreen);
      bottomRow.appendChild(cardBlue);
      bottomRow.appendChild(cardYellow);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncPlayerCardsToBoard);
  } else {
    syncPlayerCardsToBoard();
  }

  global.BoardPerspective = { syncPlayerCardsToBoard };
})(typeof window !== 'undefined' ? window : globalThis);
