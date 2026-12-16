// Calendar dates stay on the same day when a reader changes time zones.
export type Loan = { borrower: string; lentOn: string; dueOn?: string };

export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function calendarDate(day: string) {
  return new Date(day + "T12:00:00");
}

function validDay(day: string) {
  return /^\d{4}-\d\d-\d\d$/.test(day) && localDay(calendarDate(day)) === day;
}

export function loanError(loan: Loan, today = localDay()) {
  if (!loan.borrower.trim()) return "Enter the borrower’s name.";
  if (!validDay(loan.lentOn) || loan.lentOn > today)
    return "Choose today or an earlier lending date.";
  if (loan.dueOn && (!validDay(loan.dueOn) || loan.dueOn < loan.lentOn))
    return "Choose a due date on or after the lending date.";
}

export function displayDay(day: string) {
  return calendarDate(day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function dueLabel(loan: Loan, today = localDay()) {
  if (!loan.dueOn) return "";
  if (loan.dueOn === today) return "Due today";
  return (loan.dueOn < today ? "Overdue · " : "Due ") + displayDay(loan.dueOn);
}

export function activeLoans<T extends { loan?: Loan }>(books: T[]) {
  return books
    .filter((book): book is T & { loan: Loan } => !!book.loan)
    .sort(
      (a, b) =>
        (a.loan.dueOn ?? "9999-12-31").localeCompare(
          b.loan.dueOn ?? "9999-12-31",
        ) || a.loan.lentOn.localeCompare(b.loan.lentOn),
    );
}
