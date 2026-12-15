type CommandEntry = {
  command: string;
  aliases?: string[];
  title: string;
  description: string;
};

// Search can be fuzzy, but submitting a partial command must never trigger an action.
export function matchesCommand(entry: CommandEntry, input: string) {
  const query = input.trim().toLowerCase();
  return [entry.command, ...(entry.aliases ?? [])].some((name) => name.toLowerCase() === query);
}

export function searchCommand(entry: CommandEntry, input: string) {
  const query = input.trim().toLowerCase();
  return [entry.command, ...(entry.aliases ?? []), entry.title, entry.description].some((value) =>
    value.toLowerCase().includes(query),
  );
}
