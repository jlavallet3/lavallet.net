import type { ProjectStatus } from "../data/projects";

export type StatusChipStatus = ProjectStatus | "In progress";

export function statusChipClass(status: StatusChipStatus): string {
  switch (status) {
    case "Live":
      return "chip chip-live";
    case "Preview":
      return "chip chip-preview";
    case "In Progress":
    case "In progress":
      return "chip chip-progress";
    case "Planned":
      return "chip";
  }
}

export function StatusChip({
  status,
  inline = false,
}: {
  status: StatusChipStatus;
  inline?: boolean;
}) {
  return (
    <span className={`${statusChipClass(status)}${inline ? " chip-inline" : ""} shrink-0 whitespace-nowrap`}>
      {status}
    </span>
  );
}
