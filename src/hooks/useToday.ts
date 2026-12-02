import { useState } from "react";
import { daysMovedIntoFuture } from "../config";

/** Today's date, shifted by `daysMovedIntoFuture` for manual testing */
export function useToday(): Date {
  const [today] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + daysMovedIntoFuture);
    return date;
  });
  return today;
}
