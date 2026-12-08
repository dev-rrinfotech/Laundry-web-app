// src/utils/dateFilter.ts


type DateFilterType = "TODAY" | "WEEK" | "MONTH" | "YEAR";

export function getPrismaDateFilter(
  filter: "TODAY" | "WEEK" | "MONTH" | "YEAR"
) {
  const now = new Date();

  let start: Date;
  let end: Date;

  switch (filter) {
    case "TODAY":
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      end   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
      break;

    case "WEEK":
      const day = now.getDay();
      start = new Date(now);
      start.setDate(now.getDate() - day);
      start.setHours(0, 0, 0, 0);

      end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59);
      break;

    case "MONTH":
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
      end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      break;

    case "YEAR":
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
      end   = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
      break;

    default:
      return undefined;
  }

  return { gte: start, lte: end };
}


// src/utils/dateFilterRaw.ts

export function getSqlDateCondition(filter?: string) {
  switch (filter) {
    case "MONTH":
      return `MONTH(createdAt) = MONTH(CURDATE()) AND YEAR(createdAt) = YEAR(CURDATE())`;

    case "YEAR":
      return `YEAR(createdAt) = YEAR(CURDATE())`;

    case "TOTAL":
    default:
      return `1=1`;
  }
}


export function parseDateFilter(value: any): DateFilterType {
  if (value === "TODAY") return "TODAY";
  if (value === "WEEK") return "WEEK";
  if (value === "YEAR") return "YEAR";
  return "MONTH"; // default
}

