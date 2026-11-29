export function initializeSeatingMatrix(): number[][] {
  return Array.from({ length: 8 }, () => Array<number>(10).fill(0));
}

export function initializeRandomSeatingMatrix(): number[][] {
  return Array.from({ length: 8 }, () =>
    Array.from({ length: 10 }, () => (Math.random() < 0.35 ? 1 : 0)),
  );
}

export function displaySeatingMatrix(matrix: number[][]): void {
  const columnHeaders = matrix[0]
    ?.map((_, index) => String(index + 1).padStart(2, " "))
    .join(" ");
  const rows = matrix.map((row, index) => {
    const seats = row.map((seat) => (seat === 1 ? "X" : "L")).join("  ");
    return `${String(index + 1).padStart(2, " ")} | ${seats}`;
  });

  console.log([`    ${columnHeaders ?? ""}`, ...rows].join("\n"));
}

export function reserveSeat(
  matrix: number[][],
  rowNumber: number,
  columnNumber: number,
): string {
  const row = matrix[rowNumber - 1];
  const columnIndex = columnNumber - 1;

  if (!row || row[columnIndex] !== 0) {
    return `Reservation failed: row ${rowNumber}, column ${columnNumber} is occupied or invalid.`;
  }

  row[columnIndex] = 1;
  return `Reservation successful: row ${rowNumber}, column ${columnNumber} is now occupied.`;
}

export function countSeats(matrix: number[][]): {
  occupied: number;
  available: number;
} {
  let occupied = 0;
  let available = 0;

  for (const row of matrix) {
    for (const seat of row) {
      if (seat === 1) {
        occupied += 1;
      } else if (seat === 0) {
        available += 1;
      }
    }
  }

  return { occupied, available };
}

export function findAdjacentAvailableSeats(matrix: number[][]): {
  found: true;
  row: number;
  firstColumn: number;
  secondColumn: number;
} | { found: false; message: string } {
  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex];

    for (let columnIndex = 0; columnIndex < row.length - 1; columnIndex += 1) {
      if (row[columnIndex] === 0 && row[columnIndex + 1] === 0) {
        return {
          found: true,
          row: rowIndex + 1,
          firstColumn: columnIndex + 1,
          secondColumn: columnIndex + 2,
        };
      }
    }
  }

  return { found: false, message: "No adjacent available seats found." };
}

const seatingMatrix = initializeRandomSeatingMatrix();
const userReservedSeats = new Set<string>();
console.log("Estado inicial de la sala:");
displaySeatingMatrix(seatingMatrix);
const seatCounts = countSeats(seatingMatrix);
console.log(`Occupied seats: ${seatCounts.occupied}`);
console.log(`Available seats: ${seatCounts.available}`);
console.log("Adjacent available seats:", findAdjacentAvailableSeats(seatingMatrix));

if (typeof document !== "undefined") {
  import("./style.css").then(() => {
    const seatMap = document.querySelector<HTMLDivElement>("#seat-map");
    const seatCountsElement = document.querySelector<HTMLParagraphElement>("#seat-counts");
    const searchButton = document.querySelector<HTMLButtonElement>("#find-adjacent-seats");
    const messageDialog = document.querySelector<HTMLDialogElement>("#message-dialog");
    const searchResultElement = document.querySelector<HTMLParagraphElement>("#seat-search-result");
    const closeMessageButton = document.querySelector<HTMLButtonElement>("#close-message");

    if (
      !seatMap ||
      !seatCountsElement ||
      !searchButton ||
      !messageDialog ||
      !searchResultElement ||
      !closeMessageButton
    ) {
      return;
    }

    const seatMapElement = seatMap;
    const seatCountsOutput = seatCountsElement;
    const messageDialogElement = messageDialog;
    const searchResultOutput = searchResultElement;

    function showMessage(message: string): void {
      searchResultOutput.textContent = message;
      messageDialogElement.showModal();
    }

    closeMessageButton.addEventListener("click", () => messageDialogElement.close());

    function updateSeatCounts(): void {
      const counts = countSeats(seatingMatrix);
      seatCountsOutput.textContent = `${counts.available} available / ${counts.occupied} occupied`;
    }

    function renderSeatMap(highlightedPair?: {
      row: number;
      firstColumn: number;
      secondColumn: number;
    }): void {
      const cells: HTMLElement[] = [];
      const corner = document.createElement("span");
      corner.className = "seat-axis";
      corner.textContent = "Row";
      cells.push(corner);

      for (let columnIndex = 0; columnIndex < seatingMatrix[0].length; columnIndex += 1) {
        const columnLabel = document.createElement("span");
        columnLabel.className = "seat-axis";
        columnLabel.textContent = String(columnIndex + 1);
        cells.push(columnLabel);
      }

      seatingMatrix.forEach((row, rowIndex) => {
        const rowLabel = document.createElement("span");
        rowLabel.className = "seat-axis";
        rowLabel.textContent = String(rowIndex + 1);
        cells.push(rowLabel);

        row.forEach((seat, columnIndex) => {
          const seatButton = document.createElement("button");
          const seatKey = `${rowIndex}-${columnIndex}`;
          const isOccupied = seat === 1;
          const isReservedByUser = userReservedSeats.has(seatKey);
          const isHighlighted =
            highlightedPair?.row === rowIndex + 1 &&
            (highlightedPair.firstColumn === columnIndex + 1 ||
              highlightedPair.secondColumn === columnIndex + 1);

          seatButton.type = "button";
          const seatStatusClass = isReservedByUser
            ? "seat-reserved-by-user"
            : isOccupied
              ? "seat-occupied"
              : "seat-available";
          seatButton.className = `seat-cell ${seatStatusClass}${isHighlighted ? " seat-highlighted" : ""}`;
          seatButton.textContent = isOccupied ? "X" : "L";
          seatButton.setAttribute(
            "aria-label",
            `Row ${rowIndex + 1}, seat ${columnIndex + 1}: ${isOccupied ? (isReservedByUser ? "reserved, click to cancel" : "occupied, click to see error") : "available, click to reserve"}`,
          );
          seatButton.addEventListener("click", () => {
            if (seatingMatrix[rowIndex][columnIndex] === 1) {
              if (userReservedSeats.has(seatKey)) {
                seatingMatrix[rowIndex][columnIndex] = 0;
                userReservedSeats.delete(seatKey);
                showMessage(`Reservation cancelled: row ${rowIndex + 1}, column ${columnIndex + 1} is available.`);
              } else {
                showMessage(reserveSeat(
                  seatingMatrix,
                  rowIndex + 1,
                  columnIndex + 1,
                ));
              }
            } else {
              showMessage(reserveSeat(
                seatingMatrix,
                rowIndex + 1,
                columnIndex + 1,
              ));
              userReservedSeats.add(seatKey);
            }
            renderSeatMap();
            updateSeatCounts();
          });
          cells.push(seatButton);
        });
      });

      seatMapElement.replaceChildren(...cells);
    }

    renderSeatMap();
    updateSeatCounts();

    searchButton.addEventListener("click", () => {
      const result = findAdjacentAvailableSeats(seatingMatrix);

      if (result.found) {
        renderSeatMap(result);
        showMessage(`First pair: row ${result.row}, seats ${result.firstColumn} and ${result.secondColumn}.`);
      } else {
        renderSeatMap();
        showMessage(result.message);
      }
    });
  });
}

console.log("Hello from src/main.ts");

export {};
