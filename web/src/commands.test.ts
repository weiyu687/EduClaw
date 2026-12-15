import { expect, it } from 'vitest';
import { matchesCommand, searchCommand } from './commands';

const entry = {
  command: '/取消任务',
  aliases: ['/cancel-task'],
  title: '取消任务',
  description: '确认后取消当前任务',
};

it('finds partial matches without executing them', () => {
  expect(searchCommand(entry, '/CAN')).toBe(true);
  expect(matchesCommand(entry, '/can')).toBe(false);
  expect(matchesCommand(entry, '/取消')).toBe(false);
  expect(matchesCommand(entry, '/cancel-task 2')).toBe(false);
});

it('accepts either spelling and handles older catalogs', () => {
  expect(matchesCommand(entry, ' /Cancel-Task ')).toBe(true);
  expect(matchesCommand({ ...entry, aliases: undefined }, '/取消任务')).toBe(true);
});
